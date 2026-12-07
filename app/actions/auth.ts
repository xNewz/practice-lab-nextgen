"use server";

import { headers } from "next/headers";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession, logout } from "@/lib/auth";
import { logSystemEvent } from "@/lib/logger";
import { checkRateLimit, recordFailedAttempt, clearAttempts } from "@/lib/rateLimit";
import { checkIPBanStatus, autoBanIP } from "./security";

export type AuthState = {
  success: boolean;
  error?: string;
  role?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
    confirmPassword?: string;
    name?: string;
    role?: string;
  };
};

export async function registerAction(
  prevState: AuthState | null,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;
  const name = (formData.get("name") as string)?.trim();
  const roleInput = formData.get("role") as string;
  const acceptLegal =
    formData.get("acceptLegal") === "on" || formData.get("acceptLegal") === "true";
  const emailConsent =
    formData.get("emailConsent") === "on" || formData.get("emailConsent") === "true";

  const reqHeaders = await headers();
  const ip = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "unknown-ip";

  const isBannedDB = await checkIPBanStatus(ip);
  if (isBannedDB) {
    return { success: false, error: "IP ของคุณถูกระงับการใช้งานชั่วคราว" };
  }

  const rateLimitKey = `register:${ip}`;
  const limit = checkRateLimit(rateLimitKey);
  if (!limit.allowed) {
    return { success: false, error: "ทำรายการบ่อยเกินไป กรุณารอสักครู่ (15 นาที) แล้วลองใหม่" };
  }

  const errors: Record<string, string> = {};
  if (!email || !email.includes("@")) {
    errors.email = "กรุณากรอกอีเมลให้ถูกต้อง";
  }
  if (!password || password.length < 6) {
    errors.password = "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร";
  }
  if (!confirmPassword || confirmPassword !== password) {
    errors.confirmPassword = "รหัสผ่านไม่ตรงกัน กรุณากรอกใหม่อีกครั้ง";
  }
  if (!name || name.length < 2) {
    errors.name = "ชื่อต้องมีความยาวอย่างน้อย 2 ตัวอักษร";
  }
  if (roleInput !== "LEARNER") {
    return {
      success: false,
      error: "ระบบไม่อนุญาตให้ผู้เรียนสมัครสมาชิกเป็นผู้สอนเองได้ กรุณาติดต่อครูแอดมินผู้ดูแลระบบ",
    };
  }
  if (!acceptLegal) {
    return {
      success: false,
      error: "กรุณายอมรับข้อกำหนดการใช้งานและรับทราบนโยบายความเป็นส่วนตัวก่อนสมัครสมาชิก",
    };
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, fieldErrors: errors };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingUser) {
      const justBlocked = recordFailedAttempt(rateLimitKey);
      if (justBlocked) {
        await autoBanIP(ip);
        await logSystemEvent("REGISTER_BRUTE_FORCE", "ERROR", `ตรวจพบสแปมการสมัครสมาชิกจาก IP: ${ip} (อีเมล: ${email})`);
      } else {
        await logSystemEvent("REGISTER_FAILED", "WARNING", `สมัครสมาชิกไม่สำเร็จ: อีเมล ${email} มีในระบบแล้ว (IP: ${ip})`);
      }
      return {
        success: false,
        error: "อีเมลนี้ถูกใช้งานแล้วในระบบ",
      };
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
        },
        emailRedirectTo: `${baseUrl}/auth/callback?type=signup`,
      },
    });

    if (error) {
      console.error("Supabase signUp error:", error);
      if (error.message.toLowerCase().includes("already registered")) {
        return { success: false, error: "อีเมลนี้ถูกใช้งานแล้วในระบบ" };
      }
      if (error.status === 429) {
        return {
          success: false,
          error: "ส่งอีเมลเกินโควตาชั่วคราว (Supabase Free Tier จำกัด 2 ฉบับ/ชม. หากยังไม่ตั้งค่า Custom SMTP) กรุณารอสักครู่",
        };
      }
      return {
        success: false,
        error: error.message || "เกิดข้อผิดพลาดของระบบ กรุณาลองใหม่อีกครั้ง",
      };
    }

    // Ensure public.users has the exact name & PDPA consent timestamps
    if (data.user) {
      const nowIso = new Date().toISOString();
      await supabaseAdmin
        .from("users")
        .upsert(
          {
            id: data.user.id,
            email,
            name,
            role: "LEARNER",
            email_verified: data.user.email_confirmed_at || null,
            terms_accepted_at: nowIso,
            privacy_accepted_at: nowIso,
            email_consent: emailConsent,
            email_consent_updated_at: nowIso,
          },
          { onConflict: "id" }
        );

      await supabaseAdmin.from("consent_logs").insert([
        {
          user_id: data.user.id,
          consent_type: "TERMS_PRIVACY",
          granted: true,
          details: { source: "register_form" },
          ip_address: ip,
        },
        {
          user_id: data.user.id,
          consent_type: "EMAIL_NOTIFICATIONS",
          granted: emailConsent,
          details: { source: "register_form" },
          ip_address: ip,
        },
      ]);
    }

    clearAttempts(rateLimitKey);
    await logSystemEvent(
      "REGISTER_SUCCESS",
      "SUCCESS",
      `สมัครสมาชิกสำเร็จ (รอการยืนยันอีเมล) สำหรับอีเมล ${email} (IP: ${ip})`,
      data.user?.id
    );

    return { success: true };
  } catch (error) {
    console.error("Registration error:", error);
    return {
      success: false,
      error: "เกิดข้อผิดพลาดของระบบ กรุณาลองใหม่อีกครั้ง",
    };
  }
}

export async function loginAction(
  prevState: AuthState | null,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!email) {
    return { success: false, error: "กรุณากรอกอีเมล" };
  }
  if (!password) {
    return { success: false, error: "กรุณากรอกรหัสผ่าน" };
  }

  const reqHeaders = await headers();
  const ip = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "unknown-ip";

  const isBannedDB = await checkIPBanStatus(ip);
  if (isBannedDB) {
    return { success: false, error: "IP ของคุณถูกระงับการใช้งานชั่วคราว" };
  }

  const rateLimitKey = `login:${email}:${ip}`;
  const limit = checkRateLimit(rateLimitKey);
  if (!limit.allowed) {
    return { success: false, error: "เข้าสู่ระบบผิดพลาดหลายครั้งเกินไป บัญชีถูกระงับชั่วคราวเป็นเวลา 15 นาที" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("email not confirmed")) {
        return {
          success: false,
          error: "บัญชีของคุณยังไม่ได้ยืนยันอีเมล กรุณาตรวจสอบกล่องจดหมาย หรือขอลิงก์ยืนยันใหม่",
          fieldErrors: { email: "NOT_VERIFIED" },
        };
      }

      const justBlocked = recordFailedAttempt(rateLimitKey);
      if (justBlocked) {
        await autoBanIP(ip);
        await logSystemEvent("LOGIN_BRUTE_FORCE", "ERROR", `ตรวจพบการสุ่มรหัสผ่าน (Brute Force) สำหรับอีเมล ${email} จาก IP: ${ip}`);
      } else {
        await logSystemEvent("LOGIN_FAILED", "WARNING", `เข้าสู่ระบบไม่สำเร็จสำหรับ ${email} (IP: ${ip})`);
      }

      return { success: false, error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
    }

    if (!data.user) {
      return { success: false, error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { data: profile } = await supabaseAdmin
      .from("users")
      .select("id, role")
      .eq("id", data.user.id)
      .maybeSingle();

    const role = (profile?.role as string) || "LEARNER";

    await supabaseAdmin
      .from("users")
      .update({
        last_active: new Date().toISOString(),
        email_verified: data.user.email_confirmed_at || new Date().toISOString(),
      })
      .eq("id", data.user.id);

    clearAttempts(rateLimitKey);
    await logSystemEvent("LOGIN_SUCCESS", "SUCCESS", `เข้าสู่ระบบสำเร็จ (IP: ${ip})`, data.user.id);

    return { success: true, role };
  } catch (error) {
    console.error("Login error:", error);
    return {
      success: false,
      error: "เกิดข้อผิดพลาดของระบบ กรุณาลองใหม่อีกครั้ง",
    };
  }
}

export async function logoutAction() {
  try {
    await logout();
    return { success: true };
  } catch (error) {
    console.error("Logout action error:", error);
    return { success: false };
  }
}

export async function getSessionAction() {
  const session = await getSession();
  if (!session) return null;
  return {
    userId: session.userId,
    email: session.email,
    name: session.name,
    image: session.image,
    role: session.role,
  };
}

export async function pingAction() {
  try {
    const session = await getSession();
    if (!session) return { success: false };

    const supabaseAdmin = createSupabaseAdminClient();
    await supabaseAdmin
      .from("users")
      .update({ last_active: new Date().toISOString() })
      .eq("id", session.userId);

    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function updateProfileAction(
  prevState: AuthState | null,
  formData: FormData
): Promise<AuthState> {
  const session = await getSession();
  if (!session) {
    return { success: false, error: "ยังไม่ได้เข้าสู่ระบบ" };
  }

  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;

  const errors: Record<string, string> = {};
  if (!name || name.length < 2) {
    errors.name = "ชื่อต้องมีความยาวอย่างน้อย 2 ตัวอักษร";
  }
  if (!email || !email.includes("@")) {
    errors.email = "กรุณากรอกอีเมลให้ถูกต้อง";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, fieldErrors: errors };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, email, name")
      .eq("id", session.userId)
      .maybeSingle();

    if (!user) {
      return { success: false, error: "ไม่พบข้อมูลผู้ใช้งาน" };
    }

    if (email !== user.email) {
      const { data: emailTaken } = await supabaseAdmin
        .from("users")
        .select("id")
        .eq("email", email)
        .neq("id", session.userId)
        .maybeSingle();

      if (emailTaken) {
        return { success: false, error: "อีเมลนี้ถูกใช้งานแล้วโดยผู้ใช้อื่น" };
      }
    }

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (newPassword && newPassword.trim().length > 0) {
      if (newPassword.length < 6) {
        return { success: false, error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร" };
      }

      const hasEmailIdentity = authUser?.identities?.some(
        (idn) => idn.provider === "email"
      );

      if (hasEmailIdentity && currentPassword) {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });
        if (verifyErr) {
          return { success: false, error: "รหัสผ่านปัจจุบันไม่ถูกต้อง" };
        }
      } else if (hasEmailIdentity && !currentPassword) {
        return { success: false, error: "กรุณากรอกรหัสผ่านปัจจุบันเพื่อยืนยันการเปลี่ยนรหัสผ่าน" };
      }
    }

    // Update Supabase Auth user if email, name, or password changed
    const authUpdates: {
      email?: string;
      password?: string;
      data?: { name: string };
    } = {
      data: { name },
    };

    if (email !== user.email) {
      authUpdates.email = email;
    }
    if (newPassword && newPassword.trim().length > 0) {
      authUpdates.password = newPassword;
    }

    const { error: updateAuthError } = await supabase.auth.updateUser(authUpdates);
    if (updateAuthError) {
      return {
        success: false,
        error: updateAuthError.message || "ไม่สามารถอัปเดตข้อมูลบัญชีในระบบ Auth ได้",
      };
    }

    await supabaseAdmin
      .from("users")
      .update({
        name,
        email,
      })
      .eq("id", session.userId);

    return { success: true };
  } catch (error) {
    console.error("Update profile error:", error);
    return { success: false, error: "เกิดข้อผิดพลาดในการบันทึกข้อมูลส่วนตัว" };
  }
}

export async function resendVerificationAction(email: string): Promise<AuthState> {
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return { success: false, error: "กรุณากรอกอีเมลให้ถูกต้อง" };
  }

  const reqHeaders = await headers();
  const ip = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "unknown-ip";

  const rateLimitKey = `resend-verify:${ip}`;
  const limit = checkRateLimit(rateLimitKey);
  if (!limit.allowed) {
    return { success: false, error: "ทำรายการบ่อยเกินไป กรุณารอสักครู่ (15 นาที) แล้วลองใหม่" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, email_verified")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (!user) {
      return { success: true };
    }

    if (user.email_verified) {
      return { success: false, error: "อีเมลนี้ได้รับการยืนยันแล้ว สามารถเข้าสู่ระบบได้เลย" };
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: normalizedEmail,
      options: {
        emailRedirectTo: `${baseUrl}/auth/callback?type=signup`,
      },
    });

    if (error) {
      console.error("Resend verification error:", error);
      return { success: false, error: "ระบบขัดข้อง ไม่สามารถส่งอีเมลได้" };
    }

    return { success: true };
  } catch (error) {
    console.error("Resend verification error:", error);
    return { success: false, error: "ระบบขัดข้อง ไม่สามารถส่งอีเมลได้" };
  }
}
