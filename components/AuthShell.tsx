"use client";

import React from "react";
import Link from "next/link";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";
import ResistorPreview from "@/components/ResistorPreview";
import { CookieSettingsTrigger } from "@/components/CookieConsent";
import { TeacherRequestTrigger } from "@/components/TeacherRequestModal";
import {
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Zap,
} from "lucide-react";

interface AuthShellProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export default function AuthShell({
  mode,
  title,
  subtitle,
  children,
}: AuthShellProps) {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8 overflow-hidden">
      <ElectronicsBackdrop variant="auth" />

      <div className="relative z-10 w-full max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Lab Column (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between space-y-8 pr-2">
            <div className="space-y-5">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 group w-fit"
              >
                <span className="size-9 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Zap className="size-4.5" />
                </span>
                <span className="font-black text-lg tracking-tight text-zinc-950 dark:text-zinc-50 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  Practice-Lab
                </span>
              </Link>

              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  <span>ELECTRONICS &amp; INSTRUMENTATION LAB</span>
                </div>

                <h1 className="text-3xl font-black tracking-tight leading-snug text-zinc-950 dark:text-zinc-50">
                  {mode === "login" ? (
                    <>
                      เข้าสู่ห้องปฏิบัติการ
                      <span className="block text-amber-600 dark:text-amber-400">
                        และห้องเรียนของคุณ
                      </span>
                    </>
                  ) : (
                    <>
                      เริ่มต้นฝึกอ่านค่า
                      <span className="block text-amber-600 dark:text-amber-400">
                        ฟรีสำหรับนักเรียนและผู้สอน
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {mode === "login"
                    ? "ติดตามคะแนนแบบฝึกหัด เข้าร่วมห้องเรียนด้วยรหัส 6 หลัก และเข้าสอบในโหมดคุมสอบ Real-time ได้ทันที"
                    : "ลงทะเบียนครั้งเดียว ใช้งานได้ครบทั้งบทเรียนตัวต้านทาน มัลติมิเตอร์แบบเข็ม แบบทดสอบจับเวลา และระบบห้องเรียน"}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                {[
                  "รองรับการเข้าสู่ระบบด้วยอีเมลและบัญชี Google",
                  "บันทึกความคืบหน้า EXP, Badges และประวัติคำตอบอัตโนมัติ",
                  "คุ้มครองข้อมูลส่วนบุคคลตามมาตรฐาน PDPA",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Signature Lab Spec Mini Card */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                <span>CALIBRATION SPEC · IEC 60062</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  1.0 kΩ ±5%
                </span>
              </div>
              <ResistorPreview colors={["brown", "black", "red", "gold"]} />
              <div className="flex items-center justify-between pt-1 border-t border-zinc-200/80 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-emerald-500" />
                  บัญชีใหม่เริ่มต้นเป็น「นักเรียน」
                </span>
                <TeacherRequestTrigger
                  variant="link"
                  className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold hover:underline cursor-pointer"
                >
                  <GraduationCap className="size-3.5" />
                  <span>ขอสิทธิ์ผู้สอน</span>
                </TeacherRequestTrigger>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7 w-full max-w-md mx-auto">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/90 backdrop-blur-xl shadow-xl dark:shadow-2xl overflow-hidden">
              {/* Tactile 5-Band Resistor Color Trim */}
              <div className="grid grid-cols-5 h-1.5 w-full">
                <div className="bg-[#7B3F00]" />
                <div className="bg-[#D32F2F]" />
                <div className="bg-[#EF6C00]" />
                <div className="bg-[#2E7D32]" />
                <div className="bg-[#D4AF37]" />
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                {/* Segmented Mode Switcher */}
                <div className="grid grid-cols-2 rounded-xl bg-zinc-100 dark:bg-zinc-950/80 p-1 border border-zinc-200 dark:border-zinc-800">
                  <Link
                    href="/login"
                    className={`py-2 text-center rounded-lg text-xs font-bold transition-all ${
                      mode === "login"
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                    }`}
                  >
                    เข้าสู่ระบบ
                  </Link>
                  <Link
                    href="/register"
                    className={`py-2 text-center rounded-lg text-xs font-bold transition-all ${
                      mode === "register"
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                    }`}
                  >
                    สมัครสมาชิกใหม่
                  </Link>
                </div>

                {/* Title */}
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                    {title}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                    {subtitle}
                  </p>
                </div>

                {children}

                {/* PDPA Legal Footer */}
                <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80 text-center text-[11px] text-zinc-500 flex flex-wrap items-center justify-center gap-2">
                  <Link
                    href="/privacy"
                    className="hover:text-zinc-900 dark:hover:text-zinc-200 hover:underline"
                  >
                    นโยบายความเป็นส่วนตัว
                  </Link>
                  <span>•</span>
                  <Link
                    href="/terms"
                    className="hover:text-zinc-900 dark:hover:text-zinc-200 hover:underline"
                  >
                    ข้อกำหนดการใช้งาน
                  </Link>
                  <span>•</span>
                  <CookieSettingsTrigger className="hover:text-zinc-900 dark:hover:text-zinc-200 hover:underline cursor-pointer" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
