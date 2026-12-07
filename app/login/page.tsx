"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginAction, resendVerificationAction } from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Key,
  Loader2,
  Mail,
  ShieldAlert,
} from "lucide-react";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import AuthShell from "@/components/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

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
    <AuthShell
      mode="login"
      title="เข้าสู่ระบบ"
      subtitle="ใช้อีเมลหรือบัญชี Google ที่ลงทะเบียนไว้เพื่อเข้าสู่ห้องเรียน"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs sm:text-sm flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="size-4 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
            {unverifiedEmail && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResend}
                disabled={isResending}
                className="w-full bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-400 hover:bg-red-500/20 h-9 text-xs cursor-pointer"
              >
                {isResending ? (
                  <Loader2 className="size-3.5 animate-spin mr-2" />
                ) : null}
                ส่งอีเมลยืนยันตัวตนอีกครั้ง
              </Button>
            )}
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* Quick Google Sign-in */}
        <GoogleLoginButton mode="login" nextPath={nextPath} />

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase font-mono">
            <span className="bg-white dark:bg-zinc-900 px-2.5 text-zinc-400">
              หรือเข้าสู่ระบบด้วยอีเมล
            </span>
          </div>
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <Label
            htmlFor="email"
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
          >
            อีเมล
          </Label>
          <div className="relative group">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400 group-focus-within:text-amber-500 transition-colors" />
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="name@school.ac.th"
              className="pl-10 h-11 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-sm focus:border-amber-500/50 focus:ring-amber-500/20"
              required
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <Label
              htmlFor="password"
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
            >
              รหัสผ่าน
            </Label>
          </div>
          <div className="relative group">
            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400 group-focus-within:text-amber-500 transition-colors" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              className="pl-10 pr-10 h-11 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-sm focus:border-amber-500/50 focus:ring-amber-500/20"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1 cursor-pointer"
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full h-11 bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-sm rounded-xl gap-2 cursor-pointer transition-colors"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>กำลังเข้าสู่ระบบ...</span>
            </>
          ) : (
            <>
              <span>เข้าสู่ระบบ</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>

        <div className="text-center pt-1 text-xs text-zinc-500">
          ยังไม่มีบัญชีสมาชิก?{" "}
          <Link
            href="/register"
            className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
          >
            สมัครสมาชิกฟรีที่นี่
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
