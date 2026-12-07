"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";
import MultimeterPreview from "@/components/MultimeterPreview";
import { CookieSettingsTrigger } from "@/components/CookieConsent";
import { type MultimeterRange } from "@/lib/multimeter";

const METER_DEMOS: {
  id: string;
  range: MultimeterRange;
  pointerValue: number;
}[] = [
  {
    id: "DCV",
    range: { type: "DCV", name: "DCV 50", maxScale: 50 },
    pointerValue: 24,
  },
  {
    id: "ACV",
    range: { type: "ACV", name: "ACV 250", maxScale: 250 },
    pointerValue: 220,
  },
  {
    id: "DCmA",
    range: { type: "DCmA", name: "DCmA 25", maxScale: 25 },
    pointerValue: 15,
  },
  {
    id: "OHM",
    range: { type: "OHM", name: "Ω x10", maxScale: 10 },
    pointerValue: 10,
  },
];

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
  const [meterIdx, setMeterIdx] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = setInterval(() => {
      setMeterIdx((prev) => (prev + 1) % METER_DEMOS.length);
    }, 2600);

    return () => clearInterval(timer);
  }, []);

  const activeMeter = METER_DEMOS[meterIdx];

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-8 sm:py-10 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <ElectronicsBackdrop variant="auth" />

      <div className="relative z-10 w-full max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Editorial Lab Column with Centered Full-Body Background Multimeter */}
          <div className="hidden lg:flex lg:col-span-5 relative min-h-[520px] flex-col justify-center pr-2">
            {/* Full-Body Background Multimeter (Centered behind Left Column, never clipped) */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-0 flex items-center justify-center"
            >
              <div className="w-[300px] xl:w-[320px] -rotate-6 opacity-[0.22] dark:opacity-[0.28] [mask-image:radial-gradient(ellipse_92%_92%_at_50%_50%,#000_64%,transparent_100%)]">
                <MultimeterPreview
                  range={activeMeter.range}
                  pointerValue={activeMeter.pointerValue}
                  interactive={false}
                />
              </div>
            </div>

            <div className="relative z-10 space-y-3">
              <h1 className="text-3xl font-black tracking-tight leading-snug text-zinc-950 dark:text-zinc-50 drop-shadow-xs">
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

              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-sm">
                {mode === "login"
                  ? "ติดตามคะแนนแบบฝึกหัด เข้าร่วมห้องเรียนด้วยรหัส 6 หลัก และเข้าสอบในโหมดคุมสอบ Real-time ได้ทันที"
                  : "ลงทะเบียนครั้งเดียว ใช้งานได้ครบทั้งบทเรียนตัวต้านทาน มัลติมิเตอร์แบบเข็ม แบบทดสอบจับเวลา และระบบห้องเรียน"}
              </p>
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
