"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Key,
  Loader2,
  Mail,
  ShieldAlert,
  User,
} from "lucide-react";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import { TeacherRequestTrigger } from "@/components/TeacherRequestModal";
import AuthShell from "@/components/AuthShell";

export default function RegisterPage() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);

  // PDPA: must never be pre-checked
  const [acceptLegal, setAcceptLegal] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    formData.set("role", "LEARNER");
    if (!acceptLegal) {
      setError(
        "กรุณายอมรับข้อกำหนดการใช้งานและรับทราบนโยบายความเป็นส่วนตัวก่อนสมัครสมาชิก"
      );
      return;
    }

    startTransition(async () => {
      const result = await registerAction(null, formData);
      if (result.success) {
        setSuccessMsg(
          "สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบกล่องจดหมายในอีเมลของคุณเพื่อยืนยันบัญชี"
        );
        setAcceptLegal(false);
        setEmailConsent(false);
        (e.target as HTMLFormElement).reset();
      } else {
        if (result.error) {
          setError(result.error);
        }
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
      }
    });
  };

  return (
    <AuthShell
      mode="register"
      title="สร้างบัญชีใหม่"
      subtitle="บัญชีที่สมัครใหม่เริ่มต้นเป็น「นักเรียน」ใช้งานได้ทันทีฟรี"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Compact Teacher Info Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5 text-[11px] text-zinc-700 dark:text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap className="size-3.5 text-amber-500 shrink-0" />
            <span>เป็นอาจารย์ผู้สอน?</span>
          </span>
          <TeacherRequestTrigger
            variant="link"
            className="text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer"
          >
            ขอเปิดสิทธิ์ผู้สอน →
          </TeacherRequestTrigger>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2">
            <ShieldAlert className="size-4 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* Quick Google Sign-up */}
        <GoogleLoginButton mode="login" />

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase font-mono">
            <span className="bg-white dark:bg-zinc-900 px-2.5 text-zinc-400">
              หรือสมัครด้วยอีเมล
            </span>
          </div>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <Label
            htmlFor="name"
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
          >
            ชื่อ-นามสกุล
          </Label>
          <div className="relative group">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400 group-focus-within:text-amber-500 transition-colors" />
            <Input
              id="name"
              name="name"
              type="text"
              placeholder="เช่น นายเรียนดี ขยันยิ่ง"
              className="pl-10 h-11 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-sm focus:border-amber-500/50 focus:ring-amber-500/20"
              required
            />
          </div>
          {fieldErrors.name && (
            <span className="text-xs text-red-500 dark:text-red-400 font-medium">
              {fieldErrors.name}
            </span>
          )}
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
              placeholder="student@school.ac.th"
              className="pl-10 h-11 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-sm focus:border-amber-500/50 focus:ring-amber-500/20"
              required
            />
          </div>
          {fieldErrors.email && (
            <span className="text-xs text-red-500 dark:text-red-400 font-medium">
              {fieldErrors.email}
            </span>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <Label
            htmlFor="password"
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
          >
            รหัสผ่าน
          </Label>
          <div className="relative group">
            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400 group-focus-within:text-amber-500 transition-colors" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="อย่างน้อย 6 ตัวอักษร"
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
          {fieldErrors.password && (
            <span className="text-xs text-red-500 dark:text-red-400 font-medium">
              {fieldErrors.password}
            </span>
          )}
        </div>

        {/* PDPA Consents (must NOT be pre-checked) */}
        <div className="space-y-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3 text-[11px] text-zinc-600 dark:text-zinc-300">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              name="acceptLegal"
              checked={acceptLegal}
              onChange={(e) => setAcceptLegal(e.target.checked)}
              required
              className="mt-0.5 size-4 accent-amber-500 rounded cursor-pointer shrink-0"
            />
            <span className="leading-relaxed">
              ข้าพเจ้าได้อ่านและยอมรับ{" "}
              <Link
                href="/terms"
                target="_blank"
                className="text-amber-600 dark:text-amber-400 hover:underline font-semibold"
              >
                ข้อกำหนดการใช้งาน
              </Link>{" "}
              และรับทราบ{" "}
              <Link
                href="/privacy"
                target="_blank"
                className="text-amber-600 dark:text-amber-400 hover:underline font-semibold"
              >
                นโยบายความเป็นส่วนตัว (PDPA)
              </Link>{" "}
              <span className="text-red-500">*</span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
            <input
              type="checkbox"
              name="emailConsent"
              checked={emailConsent}
              onChange={(e) => setEmailConsent(e.target.checked)}
              className="mt-0.5 size-4 accent-amber-500 rounded cursor-pointer shrink-0"
            />
            <span className="leading-relaxed text-zinc-500 dark:text-zinc-400">
              <strong className="text-zinc-700 dark:text-zinc-300">
                (ไม่บังคับ)
              </strong>{" "}
              ยินยอมรับอีเมลแจ้งเตือนแบบฝึกหัด กำหนดส่งงาน และข่าวสารจากระบบ
            </span>
          </label>
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full h-11 bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-sm rounded-xl gap-2 cursor-pointer transition-colors"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>กำลังลงทะเบียน...</span>
            </>
          ) : (
            <>
              <span>สร้างบัญชีผู้เรียน</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>

        <div className="text-center pt-1 text-xs text-zinc-500">
          มีบัญชีอยู่แล้ว?{" "}
          <Link
            href="/login"
            className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
          >
            เข้าสู่ระบบที่นี่
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
