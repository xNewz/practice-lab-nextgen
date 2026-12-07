"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginAction, resendVerificationAction } from "@/app/actions/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Key, Mail, ShieldAlert, Loader2, Zap } from "lucide-react";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import { CookieSettingsTrigger } from "@/components/CookieConsent";

export default function LoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextParam = params.get("next");
    if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
      setNextPath(nextParam);
    }
    const errParam = params.get("error");
    if (errParam) {
      setError(errParam);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await loginAction(null, formData);
      if (result.success) {
        if (nextPath) {
          router.push(nextPath);
        } else if (result.role === "ADMIN") {
          router.push("/admin");
        } else {
          router.push("/classroom");
        }
        router.refresh();
      } else {
        if (result.error) {
          setError(result.error);
        }
        if (result.fieldErrors?.email === "NOT_VERIFIED") {
          setUnverifiedEmail(formData.get("email") as string);
        } else {
          setUnverifiedEmail(null);
        }
      }
    });
  };

  const handleResend = async () => {
    if (!unverifiedEmail) return;
    setIsResending(true);
    setError(null);
    setSuccessMsg(null);
    
    try {
      const res = await resendVerificationAction(unverifiedEmail);
      if (res.success) {
        setSuccessMsg("ส่งอีเมลยืนยันตัวตนใหม่แล้ว กรุณาตรวจสอบกล่องข้อความของคุณ");
        setUnverifiedEmail(null);
      } else {
        setError(res.error || "ไม่สามารถส่งอีเมลได้");
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4 overflow-hidden">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      
      {/* Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-[128px] pointer-events-none"></div>

      <div className="relative w-full max-w-md z-10 animate-fade-in-up">
        <div className="flex justify-center mb-6">
          <div className="size-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shadow-lg shadow-indigo-900/20">
            <Zap className="size-7 text-indigo-400" />
          </div>
        </div>

        <Card className="bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border-zinc-200/80 dark:border-zinc-800/80 shadow-2xl rounded-2xl overflow-hidden">
          <CardHeader className="space-y-2 pb-6 text-center">
            <CardTitle className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              ยินดีต้อนรับกลับมา
            </CardTitle>
            <CardDescription className="text-sm text-zinc-500 dark:text-zinc-400">
              กรอกอีเมลและรหัสผ่านเพื่อเข้าสู่ระบบ Practice Lab
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="size-4 shrink-0" />
                    <span className="font-medium">{error}</span>
                  </div>
                  {unverifiedEmail && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResend}
                      disabled={isResending}
                      className="w-full bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 h-9"
                    >
                      {isResending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                      ส่งอีเมลยืนยันตัวตนอีกครั้ง
                    </Button>
                  )}
                </div>
              )}
              {successMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2">
                  <span className="font-medium">{successMsg}</span>
                </div>
              )}

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider ml-1">
                  อีเมล
                </Label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4.5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="example@domain.com"
                    className="pl-11 h-12 rounded-xl bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20 hover:bg-white dark:hover:bg-zinc-900 transition-all duration-200 shadow-inner"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <Label htmlFor="password" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    รหัสผ่าน
                  </Label>
                  <Link href="#" className="text-xs text-zinc-500 hover:text-indigo-400 transition-colors">
                    ลืมรหัสผ่าน?
                  </Link>
                </div>
                <div className="relative group">
                  <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4.5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-11 h-12 rounded-xl bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20 hover:bg-white dark:hover:bg-zinc-900 transition-all duration-200 shadow-inner tracking-widest"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="w-full h-12 mt-2 bg-indigo-600 text-zinc-900 dark:text-white hover:bg-indigo-700 font-bold transition-all duration-200 shadow-[0_0_20px_rgba(79,70,229,0.2)] hover:shadow-[0_0_25px_rgba(79,70,229,0.3)] rounded-xl text-base"
              >
                {isPending ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="size-5 animate-spin" />
                    กำลังเข้าสู่ระบบ...
                  </span>
                ) : (
                  "เข้าสู่ระบบ"
                )}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white/80 dark:bg-zinc-900/80 px-2 text-zinc-500 font-medium">หรือเข้าสู่ระบบด้วย</span>
                </div>
              </div>

              <GoogleLoginButton mode="login" nextPath={nextPath} />

              <div className="text-center pt-4 text-sm text-zinc-500 border-t border-zinc-200/80 dark:border-zinc-800/80 mt-2">
                ยังไม่มีบัญชีสมาชิก?{" "}
                <Link href="/register" className="text-indigo-400 hover:text-indigo-300 font-medium hover:underline transition-all">
                  สร้างบัญชีใหม่
                </Link>
              </div>
              <div className="text-center text-[11px] text-zinc-500 flex flex-wrap items-center justify-center gap-2">
                <Link href="/privacy" className="hover:text-indigo-400 hover:underline">
                  นโยบายความเป็นส่วนตัว
                </Link>
                <span>•</span>
                <Link href="/terms" className="hover:text-indigo-400 hover:underline">
                  ข้อกำหนดการใช้งาน
                </Link>
                <span>•</span>
                <CookieSettingsTrigger className="hover:text-indigo-400 hover:underline cursor-pointer" />
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

