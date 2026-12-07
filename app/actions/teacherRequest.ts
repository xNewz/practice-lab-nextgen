"use server";

import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { logSystemEvent } from "@/lib/logger";

const MAX_REQUESTS_PER_WINDOW = 3;
const WINDOW_MS = 15 * 60 * 1000;
const recentSubmissions = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (recentSubmissions.get(key) || []).filter(
    (ts) => now - ts < WINDOW_MS
  );
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    recentSubmissions.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  recentSubmissions.set(key, timestamps);
  return false;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHttpUrl(raw: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitTeacherRequestAction(formData: FormData) {
  const session = await getSession();

  const name = (
    (formData.get("name") as string) ||
    session?.name ||
    ""
  ).trim();
  const position = ((formData.get("position") as string) || "").trim();
  const email = (
    (formData.get("email") as string) ||
    session?.email ||
    ""
  )
    .trim()
    .toLowerCase();
  const phone = ((formData.get("phone") as string) || "").trim();
  const lineId = ((formData.get("lineId") as string) || "").trim();
  const institution = ((formData.get("institution") as string) || "").trim();
  const department = ((formData.get("department") as string) || "").trim();
  const educationLevel = (
    (formData.get("educationLevel") as string) || ""
  ).trim();
  const subjectName = ((formData.get("subjectName") as string) || "").trim();
  const studentCount = ((formData.get("studentCount") as string) || "").trim();
  const startTimeline = (
    (formData.get("startTimeline") as string) || ""
  ).trim();
  const features = formData
    .getAll("features")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const rawVerificationUrl = (
    (formData.get("verificationUrl") as string) || ""
  ).trim();
  const details = ((formData.get("details") as string) || "").trim();
  const acceptConsent = formData.get("acceptConsent") === "true";

  if (!name || name.length < 2 || name.length > 120) {
    return { success: false, error: "กรุณากรอกชื่อ-นามสกุล (2–120 ตัวอักษร)" };
  }
  if (!position) {
    return { success: false, error: "กรุณาเลือกตำแหน่ง / บทบาททางการสอน" };
  }
  if (!email || !EMAIL_REGEX.test(email) || email.length > 150) {
    return { success: false, error: "กรุณากรอกอีเมลให้ถูกต้อง" };
  }
  if (!phone || phone.length < 8 || phone.length > 30) {
    return { success: false, error: "กรุณากรอกเบอร์โทรศัพท์ติดต่อกลับให้ถูกต้อง" };
  }
  if (lineId.length > 80) {
    return { success: false, error: "LINE ID ยาวเกินกำหนด" };
  }
  if (!institution || institution.length < 2 || institution.length > 150) {
    return {
      success: false,
      error: "กรุณาระบุชื่อสถานศึกษา วิทยาลัย หรือหน่วยงาน",
    };
  }
  if (!department || department.length < 2 || department.length > 150) {
    return {
      success: false,
      error: "กรุณาระบุแผนกวิชา คณะ หรือกลุ่มสาระการเรียนรู้",
    };
  }
  if (!educationLevel) {
    return { success: false, error: "กรุณาเลือกระดับชั้นที่สอน" };
  }
  if (!subjectName || subjectName.length < 2 || subjectName.length > 200) {
    return {
      success: false,
      error: "กรุณาระบุรายวิชาที่จะนำระบบไปใช้สอน",
    };
  }
  if (!studentCount || !startTimeline) {
    return {
      success: false,
      error: "กรุณาเลือกจำนวนผู้เรียนโดยประมาณและช่วงเวลาที่เริ่มใช้งาน",
    };
  }

  let verifiedUrl: string | null = null;
  if (rawVerificationUrl) {
    verifiedUrl = sanitizeHttpUrl(rawVerificationUrl);
    if (!verifiedUrl || verifiedUrl.length > 300) {
      return {
        success: false,
        error: "ลิงก์ยืนยันตัวตนต้องขึ้นต้นด้วย http:// หรือ https://",
      };
    }
  }

  if (details.length > 800) {
    return { success: false, error: "รายละเอียดเพิ่มเติมต้องไม่เกิน 800 ตัวอักษร" };
  }
  if (!acceptConsent) {
    return {
      success: false,
      error: "กรุณายืนยันข้อมูลและยอมรับการติดต่อกลับตามนโยบายความเป็นส่วนตัว",
    };
  }

  const reqHeaders = await headers();
  const ip =
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "unknown-ip";

  if (isRateLimited(`ip:${ip}`) || isRateLimited(`email:${email}`)) {
    return {
      success: false,
      error:
        "คุณส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง (หรือส่งอีเมลไปที่ contact@pargorn.com)",
    };
  }

  const ownerEmail =
    process.env.OWNER_EMAIL ||
    process.env.SMTP_FROM_EMAIL ||
    process.env.SMTP_USER ||
    process.env.EMAIL_USER;

  if (!ownerEmail) {
    return {
      success: false,
      error:
        "ระบบยังไม่ได้ตั้งค่าอีเมลผู้รับคำขอ กรุณาติดต่อ contact@pargorn.com โดยตรง",
    };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("id, name, role")
      .eq("email", email)
      .maybeSingle();

    if (existingUser?.role === "TEACHER" || existingUser?.role === "ADMIN") {
      return {
        success: false,
        error: `บัญชี ${email} มีสิทธิ์ผู้สอน/ผู้ดูแลระบบอยู่แล้ว สามารถเข้าสู่ระบบและสร้างห้องเรียนได้เลย`,
      };
    }

    const forwardedHost =
      reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "";
    const isLocalHost =
      !forwardedHost ||
      forwardedHost.includes("localhost") ||
      forwardedHost.includes("127.0.0.1");
    const envUrl = process.env.NEXT_PUBLIC_APP_URL || "";
    const baseUrl = !isLocalHost
      ? `https://${forwardedHost}`
      : envUrl && !envUrl.includes("localhost")
      ? envUrl
      : "https://ptl.pargorn.com";
    const adminUsersLink = `${baseUrl}/admin/users?search=${encodeURIComponent(
      email
    )}`;

    const accountBadgeHtml = existingUser
      ? `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#dcfce7;color:#166534;font-size:12px;font-weight:700;">พบในระบบแล้ว (ปัจจุบัน: นักเรียน)</span>`
      : `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;">ยังไม่มีบัญชี (ต้องสมัครก่อนอัปเกรด)</span>`;

    const submittedAt = new Date().toLocaleString("th-TH", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const featuresHtml =
      features.length > 0
        ? features
            .map(
              (f) =>
                `<span style="display:inline-block;margin:2px 4px 2px 0;padding:3px 9px;border-radius:6px;background:#eef2ff;color:#4338ca;font-size:12px;font-weight:600;">${escapeHtml(
                  f
                )}</span>`
            )
            .join("")
        : `<span style="color:#9ca3af;">ไม่ได้ระบุ</span>`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
        <div style="max-width:640px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#4f46e5 0%,#4338ca 100%);padding:24px 32px;color:#ffffff;">
            <div style="font-size:12px;opacity:0.85;letter-spacing:0.6px;text-transform:uppercase;">Practice-Lab · Teacher Access Request</div>
            <h1 style="margin:6px 0 0 0;font-size:20px;font-weight:700;">มีคำขอเปิดสิทธิ์ผู้สอน (TEACHER)</h1>
          </div>
          <div style="padding:28px 32px;color:#1f2937;font-size:14px;line-height:1.6;">
            <div style="font-size:12px;font-weight:700;color:#4f46e5;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">1. ข้อมูลผู้ขอสิทธิ์</div>
            <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#f9fafb;border-radius:10px;">
              <tr>
                <td style="padding:8px 12px;color:#6b7280;width:160px;vertical-align:top;">ชื่อ-นามสกุล:</td>
                <td style="padding:8px 12px;font-weight:700;">${escapeHtml(name)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">ตำแหน่ง / บทบาท:</td>
                <td style="padding:8px 12px;">${escapeHtml(position)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">อีเมลบัญชี:</td>
                <td style="padding:8px 12px;"><strong>${escapeHtml(email)}</strong></td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">สถานะบัญชี:</td>
                <td style="padding:8px 12px;">${accountBadgeHtml}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">เบอร์โทรศัพท์:</td>
                <td style="padding:8px 12px;">${escapeHtml(phone)}</td>
              </tr>
              ${
                lineId
                  ? `<tr>
                      <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">LINE ID:</td>
                      <td style="padding:8px 12px;">${escapeHtml(lineId)}</td>
                    </tr>`
                  : ""
              }
              ${
                verifiedUrl
                  ? `<tr>
                      <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">ลิงก์ยืนยันตัวตน:</td>
                      <td style="padding:8px 12px;"><a href="${escapeHtml(verifiedUrl)}" style="color:#4f46e5;word-break:break-all;">${escapeHtml(verifiedUrl)}</a></td>
                    </tr>`
                  : ""
              }
            </table>

            <div style="font-size:12px;font-weight:700;color:#4f46e5;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">2. ข้อมูลสถานศึกษาและการสอน</div>
            <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#f9fafb;border-radius:10px;">
              <tr>
                <td style="padding:8px 12px;color:#6b7280;width:160px;vertical-align:top;">สถานศึกษา/หน่วยงาน:</td>
                <td style="padding:8px 12px;font-weight:600;">${escapeHtml(institution)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">แผนก / คณะ / กลุ่มสาระ:</td>
                <td style="padding:8px 12px;">${escapeHtml(department)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">ระดับชั้นที่สอน:</td>
                <td style="padding:8px 12px;">${escapeHtml(educationLevel)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">รายวิชาที่ใช้สอน:</td>
                <td style="padding:8px 12px;">${escapeHtml(subjectName)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">จำนวนผู้เรียน:</td>
                <td style="padding:8px 12px;">${escapeHtml(studentCount)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">ช่วงเวลาที่เริ่มใช้:</td>
                <td style="padding:8px 12px;">${escapeHtml(startTimeline)}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">ฟีเจอร์ที่สนใจ:</td>
                <td style="padding:8px 12px;">${featuresHtml}</td>
              </tr>
              ${
                details
                  ? `<tr>
                      <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">รายละเอียดเพิ่มเติม:</td>
                      <td style="padding:8px 12px;white-space:pre-line;">${escapeHtml(details)}</td>
                    </tr>`
                  : ""
              }
              <tr>
                <td style="padding:8px 12px;color:#6b7280;vertical-align:top;">เวลาที่ส่งคำขอ:</td>
                <td style="padding:8px 12px;color:#6b7280;">${escapeHtml(submittedAt)} น.</td>
              </tr>
            </table>

            <div style="text-align:center;margin:28px 0 12px 0;">
              <a href="${adminUsersLink}" style="display:inline-block;background:#4f46e5;color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">
                ไปหน้าจัดการผู้ใช้เพื่อเปลี่ยนสิทธิ์เป็น "ผู้สอน" →
              </a>
            </div>
            <p style="margin:12px 0 0 0;font-size:12px;color:#6b7280;text-align:center;">
              ตอบกลับผู้ขอสิทธิ์ได้ที่อีเมล{" "}
              <a href="mailto:${escapeHtml(email)}" style="color:#4f46e5;font-weight:600;text-decoration:none;">
                ${escapeHtml(email)}
              </a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    const plainText = [
      `คำขอเปิดสิทธิ์ผู้สอน Practice-Lab`,
      ``,
      `1. ข้อมูลผู้ขอสิทธิ์`,
      `- ชื่อ-นามสกุล: ${name}`,
      `- ตำแหน่ง / บทบาท: ${position}`,
      `- อีเมลบัญชี: ${email}`,
      `- สถานะบัญชี: ${existingUser ? "พบในระบบแล้ว (ปัจจุบัน: นักเรียน)" : "ยังไม่มีบัญชี (ต้องสมัครก่อนอัปเกรด)"}`,
      `- เบอร์โทรศัพท์: ${phone}`,
      lineId ? `- LINE ID: ${lineId}` : null,
      verifiedUrl ? `- ลิงก์ยืนยันตัวตน: ${verifiedUrl}` : null,
      ``,
      `2. ข้อมูลสถานศึกษาและการสอน`,
      `- สถานศึกษา/หน่วยงาน: ${institution}`,
      `- แผนก/คณะ/กลุ่มสาระ: ${department}`,
      `- ระดับชั้นที่สอน: ${educationLevel}`,
      `- รายวิชาที่ใช้สอน: ${subjectName}`,
      `- จำนวนผู้เรียน: ${studentCount}`,
      `- ช่วงเวลาที่เริ่มใช้: ${startTimeline}`,
      `- ฟีเจอร์ที่สนใจ: ${features.length > 0 ? features.join(", ") : "ไม่ได้ระบุ"}`,
      details ? `- รายละเอียดเพิ่มเติม: ${details}` : null,
      `- เวลาที่ส่งคำขอ: ${submittedAt} น.`,
      ``,
      `จัดการสิทธิ์ผู้ใช้: ${adminUsersLink}`,
    ]
      .filter(Boolean)
      .join("\n");

    const sent = await sendEmail({
      to: ownerEmail,
      subject: `คำขอเปิดสิทธิ์ผู้สอน Practice-Lab: ${name} (${institution})`,
      text: plainText,
      html,
    });

    if (!sent) {
      return {
        success: false,
        error:
          "ไม่สามารถส่งอีเมลได้ในขณะนี้ กรุณาติดต่อโดยตรงที่ contact@pargorn.com",
      };
    }

    await logSystemEvent(
      "TEACHER_ACCESS_REQUEST",
      "SUCCESS",
      `คำขอสิทธิ์ผู้สอนจาก ${name} [${position}] (${email}, โทร: ${phone}${
        lineId ? `, LINE: ${lineId}` : ""
      }) | สถาบัน: ${institution} (${department}) | ระดับ: ${educationLevel} | วิชา: ${subjectName} (${studentCount}) | เริ่มใช้: ${startTimeline} | IP: ${ip}`,
      session?.userId || existingUser?.id
    );

    return {
      success: true,
      hasExistingAccount: Boolean(existingUser),
    };
  } catch (error) {
    console.error("submitTeacherRequestAction error:", error);
    return {
      success: false,
      error:
        "เกิดข้อผิดพลาดในการส่งคำขอ กรุณาลองใหม่อีกครั้งหรือติดต่อ contact@pargorn.com",
    };
  }
}
