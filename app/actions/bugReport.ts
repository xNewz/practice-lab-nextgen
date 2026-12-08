"use server";

import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { logSystemEvent } from "@/lib/logger";

const MAX_REPORTS_PER_WINDOW = 5;
const WINDOW_MS = 15 * 60 * 1000;
const recentReports = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (recentReports.get(key) || []).filter(
    (ts) => now - ts < WINDOW_MS
  );
  if (timestamps.length >= MAX_REPORTS_PER_WINDOW) {
    recentReports.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  recentReports.set(key, timestamps);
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

const SEVERITY_LABELS: Record<string, string> = {
  LOW: "ต่ำ (ข้อเสนอแนะ / เล็กน้อย)",
  MEDIUM: "ปานกลาง (ใช้งานได้แต่มีปัญหา)",
  HIGH: "สูง (กระทบการใช้งานหลัก)",
  CRITICAL: "เร่งด่วน (ระบบพัง / ตรวจคะแนนผิด)",
};

export async function submitBugReportAction(formData: FormData) {
  const session = await getSession();

  const title = ((formData.get("title") as string) || "").trim();
  const category = ((formData.get("category") as string) || "อื่นๆ").trim();
  const severity = ((formData.get("severity") as string) || "MEDIUM")
    .trim()
    .toUpperCase();
  const pageUrl = ((formData.get("pageUrl") as string) || "").trim();
  const description = ((formData.get("description") as string) || "").trim();
  const expectedBehavior = (
    (formData.get("expectedBehavior") as string) || ""
  ).trim();
  const deviceInfo = ((formData.get("deviceInfo") as string) || "").trim();
  const reporterName = (
    (formData.get("reporterName") as string) ||
    session?.name ||
    "ผู้ใช้งานทั่วไป"
  ).trim();
  const reporterEmail = (
    (formData.get("reporterEmail") as string) ||
    session?.email ||
    ""
  )
    .trim()
    .toLowerCase();

  if (!title || title.length < 3 || title.length > 160) {
    return {
      success: false,
      error: "กรุณาระบุหัวข้อปัญหา (3–160 ตัวอักษร)",
    };
  }
  if (!description || description.length < 10 || description.length > 2000) {
    return {
      success: false,
      error: "กรุณาอธิบายรายละเอียดปัญหาอย่างน้อย 10 ตัวอักษร",
    };
  }
  if (reporterEmail && !EMAIL_REGEX.test(reporterEmail)) {
    return {
      success: false,
      error: "รูปแบบอีเมลติดต่อกลับไม่ถูกต้อง",
    };
  }

  const normalizedSeverity =
    severity in SEVERITY_LABELS ? severity : "MEDIUM";

  try {
    const reqHeaders = await headers();
    const ip =
      reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      reqHeaders.get("x-real-ip") ||
      "unknown";
    const rateKey = `${ip}:${session?.userId || reporterEmail || "anon"}`;

    if (isRateLimited(rateKey)) {
      return {
        success: false,
        error: "คุณส่งรายงานปัญหาบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง",
      };
    }

    const reportCode = `BUG-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    const logDetails = [
      `[${reportCode}] [${normalizedSeverity}] (${category}) ${title}`,
      pageUrl ? `หน้า: ${pageUrl}` : null,
      `รายละเอียด: ${description}`,
      expectedBehavior ? `สิ่งที่ควรจะเป็น: ${expectedBehavior}` : null,
      `ผู้แจ้ง: ${reporterName}${reporterEmail ? ` <${reporterEmail}>` : ""}`,
      deviceInfo ? `อุปกรณ์: ${deviceInfo}` : null,
    ]
      .filter(Boolean)
      .join(" | ");

    // Record immediately into system_logs so Admin sees it in /admin/logs
    await logSystemEvent(
      "BUG_REPORT",
      normalizedSeverity === "CRITICAL" || normalizedSeverity === "HIGH"
        ? "ERROR"
        : "WARNING",
      logDetails,
      session?.userId
    );

    // Notify Admins via SMTP email (best-effort — does not fail submission if SMTP is not configured)
    try {
      const supabaseAdmin = createSupabaseAdminClient();
      const { data: admins } = await supabaseAdmin
        .from("users")
        .select("email")
        .eq("role", "ADMIN");

      const recipientSet = new Set<string>();
      for (const a of admins || []) {
        if (a?.email) recipientSet.add(a.email);
      }
      if (process.env.SMTP_FROM_EMAIL) {
        recipientSet.add(process.env.SMTP_FROM_EMAIL);
      }

      if (recipientSet.size > 0) {
        const html = `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #18181b;">
            <h2 style="margin-bottom: 4px;">🐛 รายงานปัญหาใหม่ (${escapeHtml(reportCode)})</h2>
            <p style="color: #71717a; margin-top: 0;">Practice-Lab Bug Report</p>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
              <tr><td style="padding: 8px; border: 1px solid #e4e4e7; font-weight: bold; width: 140px;">หัวข้อ</td><td style="padding: 8px; border: 1px solid #e4e4e7;">${escapeHtml(title)}</td></tr>
              <tr><td style="padding: 8px; border: 1px solid #e4e4e7; font-weight: bold;">หมวดหมู่</td><td style="padding: 8px; border: 1px solid #e4e4e7;">${escapeHtml(category)}</td></tr>
              <tr><td style="padding: 8px; border: 1px solid #e4e4e7; font-weight: bold;">ความรุนแรง</td><td style="padding: 8px; border: 1px solid #e4e4e7;">${escapeHtml(SEVERITY_LABELS[normalizedSeverity])}</td></tr>
              <tr><td style="padding: 8px; border: 1px solid #e4e4e7; font-weight: bold;">หน้า/URL</td><td style="padding: 8px; border: 1px solid #e4e4e7;">${escapeHtml(pageUrl || "-")}</td></tr>
              <tr><td style="padding: 8px; border: 1px solid #e4e4e7; font-weight: bold;">ผู้แจ้ง</td><td style="padding: 8px; border: 1px solid #e4e4e7;">${escapeHtml(reporterName)}${reporterEmail ? ` (${escapeHtml(reporterEmail)})` : ""}</td></tr>
              <tr><td style="padding: 8px; border: 1px solid #e4e4e7; font-weight: bold;">อุปกรณ์</td><td style="padding: 8px; border: 1px solid #e4e4e7;">${escapeHtml(deviceInfo || "-")}</td></tr>
            </table>
            <div style="background: #f4f4f5; padding: 14px; border-radius: 10px; font-size: 14px; white-space: pre-wrap;">
              <strong>รายละเอียดปัญหา:</strong><br/>${escapeHtml(description)}
              ${expectedBehavior ? `<br/><br/><strong>สิ่งที่ควรจะเป็น:</strong><br/>${escapeHtml(expectedBehavior)}` : ""}
            </div>
          </div>
        `;

        await sendEmail({
          to: Array.from(recipientSet),
          subject: `[Practice-Lab ${reportCode}] [${normalizedSeverity}] ${title}`,
          html,
        });
      }
    } catch (mailErr) {
      console.error("Bug report email notification skipped:", mailErr);
    }

    return {
      success: true,
      reportCode,
    };
  } catch (err) {
    console.error("submitBugReportAction error:", err);
    return {
      success: false,
      error: "เกิดข้อผิดพลาดในการส่งรายงานปัญหา กรุณาลองใหม่อีกครั้ง",
    };
  }
}
