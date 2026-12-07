"use client";

import React, { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Loader2, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface GoogleLoginButtonProps {
  mode: "login" | "link";
  nextPath?: string | null;
  onSuccess?: () => void;
}

export default function GoogleLoginButton({ mode, nextPath }: GoogleLoginButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : null;
      const redirectTo =
        mode === "link"
          ? `${window.location.origin}/auth/callback?next=/classroom`
          : safeNext
          ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
          : `${window.location.origin}/auth/callback`;

      if (mode === "login") {
        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            queryParams: {
              access_type: "offline",
              prompt: "consent",
            },
          },
        });
        if (oauthError) throw oauthError;
      } else {
        const { error: linkError } = await supabase.auth.linkIdentity({
          provider: "google",
          options: {
            redirectTo,
          },
        });
        if (linkError) throw linkError;
      }
    } catch (err: any) {
      console.error("Supabase Google Auth Error:", err);
      setError(
        err?.message || "เกิดข้อผิดพลาดในการเชื่อมต่อกับ Google (โปรดตรวจสอบการตั้งค่า Google Provider ใน Supabase)"
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full space-y-3">
      {error && (
        <div className="w-full p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="w-full p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleAuth}
        disabled={loading}
        className="w-full h-11 rounded-xl border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-800 dark:text-zinc-100 font-semibold text-sm flex items-center justify-center gap-2.5 cursor-pointer transition-all"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            <span>กำลังเชื่อมต่อกับ Google...</span>
          </>
        ) : (
          <>
            <svg className="size-4.5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            <span>
              {mode === "login"
                ? "ดำเนินการต่อด้วย Google"
                : "เชื่อมต่อบัญชี Google"}
            </span>
          </>
        )}
      </Button>
    </div>
  );
}
