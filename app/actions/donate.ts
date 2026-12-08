"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logSystemEvent } from "@/lib/logger";

const MAX_ATTEMPTS_PER_WINDOW = 6;
const WINDOW_MS = 10 * 60 * 1000;
const recentAttempts = new Map<string, number[]>();

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MIN_DONATION_AMOUNT = 1;
const PATRON_TIER_AMOUNT = 199;

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const timestamps = (recentAttempts.get(userId) || []).filter(
    (ts) => now - ts < WINDOW_MS
  );
  if (timestamps.length >= MAX_ATTEMPTS_PER_WINDOW) {
    recentAttempts.set(userId, timestamps);
    return true;
  }
  timestamps.push(now);
  recentAttempts.set(userId, timestamps);
  return false;
}

const SLIPOK_ERROR_MESSAGES: Record<number, string> = {
  1000: "ไม่พบข้อมูลสลิป กรุณาอัปโหลดรูปสลิปโอนเงินที่มี QR Code ชัดเจน",
  1001: "ระบบตรวจสอบสลิปยังไม่พร้อมใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ",
  1002: "ระบบตรวจสอบสลิปยังไม่พร้อมใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ",
  1003: "ระบบตรวจสอบสลิปปิดปรับปรุงชั่วคราว กรุณาติดต่อผู้ดูแลระบบ",
  1004: "ระบบตรวจสอบสลิปมีผู้ใช้งานจำนวนมากชั่วคราว กรุณาลองใหม่ภายหลังหรือติดต่อผู้ดูแลระบบ",
  1005: "ไฟล์ที่อัปโหลดไม่ใช่รูปภาพที่รองรับ (รองรับ JPG, PNG, WEBP)",
  1006: "รูปภาพไม่ถูกต้องหรือไม่พบ QR Code บนสลิป กรุณาใช้สลิปต้นฉบับจากแอปธนาคาร",
  1007: "รูปภาพไม่มี QR Code หรือความละเอียดต่ำเกินไป กรุณาอัปโหลดสลิปที่ชัดเจนกว่านี้",
  1008: "QR Code บนรูปนี้ไม่ใช่สลิปโอนเงินที่ตรวจสอบได้",
  1009: "ระบบธนาคารต้นทางขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้งในอีก 1-2 นาที",
  1010: "ธนาคารต้นทางกำลังประมวลผลสลิป (ดีเลย์) กรุณารอสักครู่แล้วส่งสลิปใหม่อีกครั้ง",
  1011: "ไม่พบข้อมูลธุรกรรมนี้ในระบบธนาคาร หรือ QR Code หมดอายุ",
  1012: "สลิปนี้เคยถูกตรวจสอบและรับเหรียญไปแล้ว ไม่สามารถใช้ซ้ำได้",
  1013: "ยอดเงินบนสลิปไม่ตรงกับยอดที่ระบุ",
  1014: "บัญชีผู้รับเงินบนสลิปไม่ตรงกับบัญชีผู้พัฒนา Practice-Lab",
};

export interface VerifyDonationResult {
  success: boolean;
  error?: string;
  amount?: number;
  transRef?: string;
  senderName?: string;
  awardedBadges?: string[];
  alreadyHadAllBadges?: boolean;
}

export async function verifyDonationSlipAction(
  formData: FormData
): Promise<VerifyDonationResult> {
  const session = await getSession();
  if (!session) {
    return {
      success: false,
      error: "กรุณาเข้าสู่ระบบก่อนตรวจสอบสลิป เพื่อให้ระบบมอบเหรียญเข้าบัญชีของคุณ",
    };
  }

  if (isRateLimited(session.userId)) {
    return {
      success: false,
      error: "คุณตรวจสอบสลิปถี่เกินไป กรุณารอสัก 10 นาทีแล้วลองใหม่อีกครั้ง",
    };
  }

  const branchId = (process.env.SLIPOK_BRANCH_ID || "").trim();
  const apiKey = (process.env.SLIPOK_API_KEY || "").trim();

  if (!branchId || !apiKey) {
    return {
      success: false,
      error: "ระบบตรวจสอบสลิปอัตโนมัติยังไม่เปิดใช้งานในขณะนี้ กรุณาติดต่อผู้ดูแลระบบ",
    };
  }

  const file = formData.get("slip");
  if (!(file instanceof File) || file.size === 0) {
    return {
      success: false,
      error: "กรุณาเลือกรูปภาพสลิปโอนเงินก่อนกดตรวจสอบ",
    };
  }

  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      success: false,
      error: "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WEBP เท่านั้น",
    };
  }

  if (file.size > MAX_FILE_BYTES) {
    return {
      success: false,
      error: "ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB",
    };
  }

  const note = ((formData.get("note") as string) || "").trim().slice(0, 200);

  // Build multipart/form-data request for SlipOK API
  const slipForm = new FormData();
  slipForm.append("files", file, file.name || "slip.jpg");
  slipForm.append("log", "true");

  let slipJson: any;
  try {
    const response = await fetch(
      `https://api.slipok.com/api/line/apikey/${encodeURIComponent(branchId)}`,
      {
        method: "POST",
        headers: {
          "x-authorization": apiKey,
        },
        body: slipForm,
        cache: "no-store",
      }
    );

    slipJson = await response.json().catch(() => null);

    if (!response.ok || !slipJson?.success || !slipJson?.data?.success) {
      const code = Number(slipJson?.code || slipJson?.data?.code || 0);
      const friendlyMessage =
        SLIPOK_ERROR_MESSAGES[code] ||
        slipJson?.message ||
        slipJson?.data?.message ||
        "ไม่สามารถตรวจสอบสลิปได้ กรุณาตรวจสอบว่าสลิปมี QR Code ชัดเจน";

      await logSystemEvent(
        "DONATION_SLIP_FAILED",
        "WARNING",
        `ตรวจสอบสลิปไม่ผ่าน (code=${code || response.status}): ${friendlyMessage}`,
        session.userId
      );

      return {
        success: false,
        error: friendlyMessage,
      };
    }
  } catch (err) {
    console.error("[SlipOK] Request failed:", err);
    return {
      success: false,
      error: "ไม่สามารถเชื่อมต่อระบบตรวจสอบสลิปได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  const data = slipJson.data;
  const transRef = String(data.transRef || "").trim();
  const amount = Number(data.amount ?? data.paidLocalAmount ?? 0);
  const senderName = String(
    data.sender?.displayName || data.sender?.name || "ผู้สนับสนุน"
  ).trim();
  const receiverText = [
    data.receiver?.displayName || "",
    data.receiver?.name || "",
    data.receiver?.account?.value || "",
    data.receiver?.proxy?.value || "",
  ]
    .join(" ")
    .toLowerCase();

  if (!transRef || !Number.isFinite(amount) || amount < MIN_DONATION_AMOUNT) {
    return {
      success: false,
      error: `ยอดโอนต้องไม่น้อยกว่า ${MIN_DONATION_AMOUNT} บาท และต้องมีเลขอ้างอิงธุรกรรมถูกต้อง`,
    };
  }

  // Optional receiver name/account safeguard (in addition to SlipOK branch bank check via log=true)
  const receiverMatch = (process.env.DONATE_RECEIVER_MATCH || "")
    .trim()
    .toLowerCase();
  if (receiverMatch && !receiverText.includes(receiverMatch)) {
    await logSystemEvent(
      "DONATION_RECEIVER_MISMATCH",
      "WARNING",
      `ชื่อผู้รับบนสลิปไม่ตรงกับบัญชีผู้พัฒนา (transRef=${transRef})`,
      session.userId
    );
    return {
      success: false,
      error: "บัญชีผู้รับเงินบนสลิปไม่ตรงกับบัญชีผู้พัฒนา Practice-Lab",
    };
  }

  const supabaseAdmin = createSupabaseAdminClient();

  // Secondary duplicate check in system_logs (protects even if SlipOK dashboard log was cleared)
  const { data: existingLog } = await supabaseAdmin
    .from("system_logs")
    .select("id")
    .eq("action", "DONATION_VERIFIED")
    .ilike("message", `%[ref:${transRef}]%`)
    .limit(1)
    .maybeSingle();

  if (existingLog) {
    return {
      success: false,
      error: "สลิปนี้ถูกใช้รับเหรียญในระบบไปแล้ว ไม่สามารถใช้ซ้ำได้",
    };
  }

  // Determine badges to award
  const badgesToAward = ["SUPPORTER"];
  if (amount >= PATRON_TIER_AMOUNT) {
    badgesToAward.push("PATRON_LEGEND");
  }

  // Check existing user badges to inform UI nicely
  const { data: existingBadges } = await supabaseAdmin
    .from("user_badges")
    .select("badge_id")
    .eq("user_id", session.userId)
    .in("badge_id", badgesToAward);

  const existingSet = new Set(
    (existingBadges || []).map((b: { badge_id: string }) => b.badge_id)
  );
  const alreadyHadAllBadges = badgesToAward.every((b) => existingSet.has(b));

  const { error: badgeErr } = await supabaseAdmin.from("user_badges").upsert(
    badgesToAward.map((badgeId) => ({
      user_id: session.userId,
      badge_id: badgeId,
    })),
    { onConflict: "user_id,badge_id", ignoreDuplicates: true }
  );

  if (badgeErr) {
    console.error("[Donate] Failed to award badge:", badgeErr);
    return {
      success: false,
      error: "ตรวจสอบสลิปผ่านแล้ว แต่ไม่สามารถบันทึกเหรียญได้ กรุณาติดต่อผู้ดูแลระบบพร้อมเลขอ้างอิง " + transRef,
    };
  }

  await logSystemEvent(
    "DONATION_VERIFIED",
    "SUCCESS",
    `ได้รับโดเนท ${amount.toFixed(2)} บาท จาก ${session.name} (${senderName}) [ref:${transRef}] มอบเหรียญ: ${badgesToAward.join(", ")}${note ? ` | ข้อความ: ${note}` : ""}`,
    session.userId
  );

  revalidatePath("/donate");
  revalidatePath("/classroom");

  return {
    success: true,
    amount,
    transRef,
    senderName,
    awardedBadges: badgesToAward,
    alreadyHadAllBadges,
  };
}
