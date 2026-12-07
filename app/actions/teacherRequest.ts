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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitTeacherRequestAction(formData: FormData) {
  const session = await getSession();

  const name = (
    (formData.get("name") as string) ||
    session?.name ||
    ""
  ).trim();
  const email = (
    (formData.get("email") as string) ||
    session?.email ||
    ""
  )
    .trim()
    .toLowerCase();
  const institution = ((formData.get("institution") as string) || "").trim();
  const contactChannel = (
    (formData.get("contactChannel") as string) || ""
  ).trim();
  const details = ((formData.get("details") as string) || "").trim();

  if (!name || name.length < 2 || name.length > 120) {
    return { success: false, error: "กรุณากรอกชื่อ-นามสกุล (2–120 ตัวอักษร)" };
  }
  if (!email || !EMAIL_REGEX.test(email) || email.length > 150) {
    return { success: false, error: "กรุณากรอกอีเมลให้ถูกต้อง" };
  }
  if (!institution || institution.length < 2 || institution.length > 150) {
    return {
      success: false,
      error: "กรุณาระบุชื่อสถานศึกษา วิทยาลัย หรือหน่วยงาน",
    };
  }
  if (contactChannel.length > 120) {
    return { success: false, error: "ข้อมูลช่องทางติดต่อกลับยาวเกินกำหนด" };
  }
  if (details.length > 600) {
    return { success: false, error: "รายละเอียดเพิ่มเติมต้องไม่เกิน 600 ตัวอักษร" };
  }

  const reqHeaders = await headers();
  const ip =
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "unknown-ip";

  if (isRateLimited(`ip:${ip}`) || isRateLimited(`email:${email}`)) {
    return {
      success: false,
      error: "คุณส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง (หรือส่งอีเมลไปที่ contact@pargorn.com)",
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
      error: "ระบบยังไม่ได้ตั้งค่าอีเมลผู้รับคำขอ กรุณาติดต่อ contact@pargorn.com โดยตรง",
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

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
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

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
        <div style="max-width:600px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#4f46e5 0%,#4338ca 100%);padding:24px 32px;color:#ffffff;">
            <div style="font-size:12px;opacity:0.85;letter-spacing:0.6px;text-transform:uppercase;">Practice-Lab · Teacher Access Request</div>
            <h1 style="margin:6px 0 0 0;font-size:20px;font-weight:700;">มีคำขอเปิดสิทธิ์ผู้สอน (TEACHER)</h1>
          </div>
          <div style="padding:28px 32px;color:#1f2937;font-size:14px;line-height:1.6;">
            <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
              <tr>
                <td style="padding:8px 0;color:#6b7280;width:140px;vertical-align:top;">ชื่อ-นามสกุล:</td>
                <td style="padding:8px 0;font-weight:700;">${escapeHtml(name)}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;color:#6b7280;vertical-align:top;">อีเมลบัญชี:</td>
                <td style="padding:8px 0;"><strong>${escapeHtml(email)}</strong></td>
              </tr>
              <tr>
                <td style="padding:8px 0;color:#6b7280;vertical-align:top;">สถานะบัญชี:</td>
                <td style="padding:8px 0;">${accountBadgeHtml}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;color:#6b7280;vertical-align:top;">สถานศึกษา/หน่วยงาน:</td>
                <td style="padding:8px 0;">${escapeHtml(institution)}</td>
              </tr>
              ${
                contactChannel
                  ? `<tr>
                      <td style="padding:8px 0;color:#6b7280;vertical-align:top;">ช่องทางติดต่อกลับ:</td>
                      <td style="padding:8px 0;">${escapeHtml(contactChannel)}</td>
                    </tr>`
                  : ""
              }
              ${
                details
                  ? `<tr>
                      <td style="padding:8px 0;color:#6b7280;vertical-align:top;">รายละเอียดเพิ่มเติม:</td>
                      <td style="padding:8px 0;white-space:pre-line;">${escapeHtml(details)}</td>
                    </tr>`
                  : ""
              }
              <tr>
                <td style="padding:8px 0;color:#6b7280;vertical-align:top;">เวลาที่ส่งคำขอ:</td>
                <td style="padding:8px 0;color:#6b7280;">${escapeHtml(submittedAt)} น.</td>
              </tr>
            </table>

            <div style="text-align:center;margin:28px 0 12px 0;">
              <a href="${adminUsersLink}" style="display:inline-block;background:#4f46e5;color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">
                ไปหน้าจัดการผู้ใช้เพื่อเปลี่ยนสิทธิ์เป็น "ผู้สอน" →
              </a>
            </div>
            <p style="margin:12px 0 0 0;font-size:12px;color:#6b7280;text-align:center;">
              คุณสามารถกด Reply เพื่อตอบกลับอีเมลไปยัง <strong>${escapeHtml(email)}</strong> ได้โดยตรง
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    const sent = await sendEmail({
      to: ownerEmail,
      replyTo: email,
      subject: `[Practice-Lab] คำขอเปิดสิทธิ์ผู้สอน: ${name} (${institution})`,
      html,
    });

    if (!sent) {
      return {
        success: false,
        error: "ไม่สามารถส่งอีเมลได้ในขณะนี้ กรุณาติดต่อโดยตรงที่ contact@pargorn.com",
      };
    }

    await logSystemEvent(
      "TEACHER_ACCESS_REQUEST",
      "SUCCESS",
      `คำขอสิทธิ์ผู้สอนจาก ${name} (${email}) สถาบัน: ${institution}${
        contactChannel ? ` | ติดต่อ: ${contactChannel}` : ""
      } | IP: ${ip}`,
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
      error: "เกิดข้อผิดพลาดในการส่งคำขอ กรุณาลองใหม่อีกครั้งหรือติดต่อ contact@pargorn.com",
    };
  }
}
