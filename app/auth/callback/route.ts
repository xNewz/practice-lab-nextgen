import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { logSystemEvent } from "@/lib/logger";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const type = searchParams.get("type");
  const errorDesc = searchParams.get("error_description");

  if (errorDesc) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDesc)}`
    );
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const supabaseAdmin = createSupabaseAdminClient();
      const ip =
        request.headers.get("x-forwarded-for") ||
        request.headers.get("x-real-ip") ||
        "unknown-ip";

      // Update last_active & email_verified in public.users
      await supabaseAdmin
        .from("users")
        .update({
          last_active: new Date().toISOString(),
          email_verified: data.user.email_confirmed_at || new Date().toISOString(),
        })
        .eq("id", data.user.id);

      const { data: profile } = await supabaseAdmin
        .from("users")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      const provider = data.user.app_metadata?.provider;
      if (provider === "google") {
        await logSystemEvent(
          "GOOGLE_LOGIN_SUCCESS",
          "SUCCESS",
          `เข้าสู่ระบบด้วย Google สำเร็จ (IP: ${ip})`,
          data.user.id
        );
      } else if (type === "signup") {
        await logSystemEvent(
          "EMAIL_VERIFIED",
          "SUCCESS",
          `ยืนยันอีเมลสำเร็จสำหรับ ${data.user.email} (IP: ${ip})`,
          data.user.id
        );
      }

      const safeNext =
        next && next.startsWith("/") && !next.startsWith("//") ? next : null;

      if (safeNext) {
        return NextResponse.redirect(`${origin}${safeNext}`);
      }

      if (profile?.role === "ADMIN") {
        return NextResponse.redirect(`${origin}/admin`);
      }
      return NextResponse.redirect(`${origin}/classroom`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("ไม่สามารถยืนยันตัวตนได้ กรุณาลองใหม่อีกครั้ง")}`);
}
