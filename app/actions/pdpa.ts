"use server";

import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getSession, logout } from "@/lib/auth";
import { logSystemEvent } from "@/lib/logger";
import { sendEmail } from "@/lib/email";
import { revalidatePath } from "next/cache";

export type PdpaRequestType =
  | "ACCESS_EXPORT"
  | "RECTIFICATION"
  | "ERASURE_DELETE"
  | "WITHDRAW_CONSENT"
  | "BREACH_REPORT";

export async function recordCookieConsentAction(analytics: boolean) {
  try {
    const session = await getSession();
    if (!session) return { success: true };

    const reqHeaders = await headers();
    const ip =
      reqHeaders.get("x-forwarded-for") ||
      reqHeaders.get("x-real-ip") ||
      "unknown-ip";

    const supabaseAdmin = createSupabaseAdminClient();
    await supabaseAdmin.from("consent_logs").insert({
      user_id: session.userId,
      consent_type: "COOKIE",
      granted: analytics,
      details: { necessary: true, analytics },
      ip_address: ip,
    });

    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function getMyPdpaStatusAction() {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const [{ data, error }, { data: authData }] = await Promise.all([
      supabaseAdmin
        .from("users")
        .select(
          "email_consent, email_consent_updated_at, terms_accepted_at, privacy_accepted_at"
        )
        .eq("id", session.userId)
        .maybeSingle(),
      supabaseAdmin.auth.admin.getUserById(session.userId),
    ]);

    if (error) throw error;

    const identities = authData?.user?.identities ?? [];
    const identityProviders = identities.map((id) => id.provider);
    const metaProviders = Array.isArray(authData?.user?.app_metadata?.providers)
      ? (authData.user.app_metadata.providers as string[])
      : [];
    const primaryProvider = authData?.user?.app_metadata?.provider as
      | string
      | undefined;

    const hasGoogleLinked =
      identityProviders.includes("google") ||
      metaProviders.includes("google") ||
      primaryProvider === "google";
    const hasEmailPassword =
      identityProviders.includes("email") ||
      metaProviders.includes("email") ||
      primaryProvider === "email";

    return {
      success: true,
      data: {
        emailConsent: Boolean(data?.email_consent),
        emailConsentUpdatedAt: data?.email_consent_updated_at ?? null,
        termsAcceptedAt: data?.terms_accepted_at ?? null,
        privacyAcceptedAt: data?.privacy_accepted_at ?? null,
        hasGoogleLinked,
        hasEmailPassword,
      },
    };
  } catch {
    return { success: false, error: "ไม่สามารถโหลดสถานะความยินยอมได้" };
  }
}

export async function updateEmailConsentAction(granted: boolean) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: "ยังไม่ได้เข้าสู่ระบบ" };
  }

  try {
    const reqHeaders = await headers();
    const ip =
      reqHeaders.get("x-forwarded-for") ||
      reqHeaders.get("x-real-ip") ||
      "unknown-ip";
    const nowIso = new Date().toISOString();

    const supabaseAdmin = createSupabaseAdminClient();
    const { error } = await supabaseAdmin
      .from("users")
      .update({
        email_consent: granted,
        email_consent_updated_at: nowIso,
      })
      .eq("id", session.userId);

    if (error) throw error;

    await supabaseAdmin.from("consent_logs").insert({
      user_id: session.userId,
      consent_type: "EMAIL_NOTIFICATIONS",
      granted,
      details: { source: "profile_settings" },
      ip_address: ip,
    });

    await logSystemEvent(
      "PDPA_CONSENT_UPDATED",
      "SUCCESS",
      `ผู้ใช้ปรับความยินยอมรับอีเมลแจ้งเตือน/ข่าวสารเป็น: ${granted ? "ยินยอม" : "ถอนความยินยอม"}`,
      session.userId
    );

    revalidatePath("/privacy");
    return { success: true };
  } catch (error) {
    console.error("updateEmailConsentAction error:", error);
    return { success: false, error: "ไม่สามารถบันทึกสถานะความยินยอมได้" };
  }
}

export async function exportMyDataAction() {
  const session = await getSession();
  if (!session) {
    return { success: false, error: "กรุณาเข้าสู่ระบบก่อนส่งออกข้อมูล" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const [profileRes, enrollmentsRes, submissionsRes, badgesRes, consentsRes, requestsRes] =
      await Promise.all([
        supabaseAdmin
          .from("users")
          .select(
            "id, email, name, image, role, email_verified, terms_accepted_at, privacy_accepted_at, email_consent, email_consent_updated_at, created_at, last_active"
          )
          .eq("id", session.userId)
          .maybeSingle(),
        supabaseAdmin
          .from("enrollments")
          .select("id, classroom_id, exp, created_at")
          .eq("user_id", session.userId),
        supabaseAdmin
          .from("submissions")
          .select("id, assignment_id, score, violation_count, is_auto_submitted, created_at, completed_at")
          .eq("student_id", session.userId),
        supabaseAdmin
          .from("user_badges")
          .select("badge_id, earned_at")
          .eq("user_id", session.userId),
        supabaseAdmin
          .from("consent_logs")
          .select("consent_type, granted, details, created_at")
          .eq("user_id", session.userId)
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("pdpa_requests")
          .select("id, request_type, status, details, created_at, resolved_at")
          .eq("user_id", session.userId)
          .order("created_at", { ascending: false }),
      ]);

    await logSystemEvent(
      "PDPA_DATA_EXPORT",
      "SUCCESS",
      "ผู้ใช้งานขอรับสำเนาข้อมูลส่วนบุคคล (JSON Export)",
      session.userId
    );

    return {
      success: true,
      exportData: {
        exportedAt: new Date().toISOString(),
        platform: "Practice-Lab (ptl.pargorn.com)",
        profile: profileRes.data,
        enrollments: enrollmentsRes.data || [],
        submissions: submissionsRes.data || [],
        badges: badgesRes.data || [],
        consentLogs: consentsRes.data || [],
        pdpaRequests: requestsRes.data || [],
      },
    };
  } catch (error) {
    console.error("exportMyDataAction error:", error);
    return { success: false, error: "ไม่สามารถส่งออกข้อมูลได้" };
  }
}

export async function submitPdpaRequestAction(formData: FormData) {
  const session = await getSession();

  const requesterName = (
    (formData.get("requesterName") as string) ||
    session?.name ||
    ""
  ).trim();
  const requesterEmail = (
    (formData.get("requesterEmail") as string) ||
    session?.email ||
    ""
  )
    .trim()
    .toLowerCase();
  const requestType = formData.get("requestType") as PdpaRequestType;
  const details = ((formData.get("details") as string) || "").trim();

  const allowedTypes: PdpaRequestType[] = [
    "ACCESS_EXPORT",
    "RECTIFICATION",
    "ERASURE_DELETE",
    "WITHDRAW_CONSENT",
    "BREACH_REPORT",
  ];

  if (!requesterName || requesterName.length < 2) {
    return { success: false, error: "กรุณากรอกชื่อ-นามสกุลผู้ยื่นคำร้อง" };
  }
  if (!requesterEmail || !requesterEmail.includes("@")) {
    return { success: false, error: "กรุณากรอกอีเมลติดต่อกลับให้ถูกต้อง" };
  }
  if (!allowedTypes.includes(requestType)) {
    return { success: false, error: "ประเภทคำร้องไม่ถูกต้อง" };
  }
  if (!details || details.length < 5) {
    return { success: false, error: "กรุณาระบุรายละเอียดคำร้องหรือเหตุการณ์อย่างน้อย 5 ตัวอักษร" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data, error } = await supabaseAdmin
      .from("pdpa_requests")
      .insert({
        user_id: session?.userId || null,
        requester_name: requesterName,
        requester_email: requesterEmail,
        request_type: requestType,
        details,
        status: "PENDING",
      })
      .select("id")
      .single();

    if (error) throw error;

    const isBreach = requestType === "BREACH_REPORT";
    await logSystemEvent(
      isBreach ? "PDPA_BREACH_REPORT" : "PDPA_RIGHTS_REQUEST",
      isBreach ? "WARNING" : "SUCCESS",
      `[${requestType}] จาก ${requesterName} (${requesterEmail}): ${details.slice(0, 200)}`,
      session?.userId
    );

    const dpoEmail =
      process.env.SMTP_FROM_EMAIL ||
      process.env.SMTP_USER ||
      process.env.EMAIL_USER;
    if (dpoEmail) {
      sendEmail({
        to: dpoEmail,
        subject: isBreach
          ? `[URGENT PDPA 72h] แจ้งเหตุข้อมูลรั่วไหล (${data.id})`
          : `[PDPA Request] คำร้องใช้สิทธิ: ${requestType} (${data.id})`,
        html: `
          <div style="font-family: sans-serif; padding: 20px;">
            <h2>${isBreach ? "🚨 แจ้งเหตุสงสัยข้อมูลรั่วไหล (PDPA)" : "📋 คำร้องขอใช้สิทธิเจ้าของข้อมูล (PDPA)"}</h2>
            <p><strong>รหัสคำร้อง:</strong> ${data.id}</p>
            <p><strong>ประเภท:</strong> ${requestType}</p>
            <p><strong>ผู้ยื่น:</strong> ${requesterName} (${requesterEmail})</p>
            <p><strong>รายละเอียด:</strong><br/>${details.replace(/\n/g, "<br/>")}</p>
          </div>
        `,
      }).catch((err) => console.error("Failed to notify DPO:", err));
    }

    return { success: true, requestId: data.id };
  } catch (error) {
    console.error("submitPdpaRequestAction error:", error);
    return { success: false, error: "ไม่สามารถบันทึกคำร้องได้ กรุณาลองใหม่อีกครั้ง" };
  }
}

export async function deleteMyAccountAction(confirmText: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: "ยังไม่ได้เข้าสู่ระบบ" };
  }

  if (confirmText.trim() !== "DELETE") {
    return { success: false, error: "กรุณาพิมพ์คำว่า DELETE เพื่อยืนยันการลบบัญชีถาวร" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    if (session.role === "ADMIN") {
      const { count } = await supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "ADMIN");
      if ((count ?? 0) <= 1) {
        return {
          success: false,
          error: "ไม่สามารถลบบัญชีแอดมินคนสุดท้ายของระบบได้",
        };
      }
    }

    await supabaseAdmin.from("pdpa_requests").insert({
      user_id: null,
      requester_name: session.name,
      requester_email: session.email,
      request_type: "ERASURE_DELETE",
      details: "ผู้ใช้ดำเนินการลบบัญชีและข้อมูลส่วนบุคคลด้วยตนเอง (Self-service Erasure)",
      status: "COMPLETED",
      resolved_at: new Date().toISOString(),
    });

    await logSystemEvent(
      "PDPA_ACCOUNT_DELETED",
      "SUCCESS",
      `ผู้ใช้ลบบัญชีและข้อมูลส่วนตัวตามสิทธิ PDPA (User ID: ${session.userId})`
    );

    await logout();

    const { error } = await supabaseAdmin.auth.admin.deleteUser(session.userId);
    if (error) throw error;

    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    console.error("deleteMyAccountAction error:", error);
    return { success: false, error: "ไม่สามารถลบบัญชีได้ กรุณาติดต่อผู้ดูแลระบบ" };
  }
}
