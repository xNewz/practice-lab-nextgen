"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";
import { CookieSettingsTrigger } from "@/components/CookieConsent";
import { TeacherRequestTrigger } from "@/components/TeacherRequestModal";
import {
  Gauge,
  GraduationCap,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { formatMultimeterValue, type MultimeterRange } from "@/lib/multimeter";

const METER_DEMOS: {
  id: string;
  range: MultimeterRange;
  pointerValue: number;
  accentClass: string;
}[] = [
  {
    id: "DCV",
    range: { type: "DCV", name: "DCV 50", maxScale: 50 },
    pointerValue: 24,
    accentClass: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "ACV",
    range: { type: "ACV", name: "ACV 250", maxScale: 250 },
    pointerValue: 220,
    accentClass: "text-red-500 dark:text-red-400",
  },
  {
    id: "DCmA",
    range: { type: "DCmA", name: "DCmA 25", maxScale: 25 },
    pointerValue: 15,
    accentClass: "text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "OHM",
    range: { type: "OHM", name: "Ω x10", maxScale: 10 },
    pointerValue: 10,
    accentClass: "text-emerald-600 dark:text-emerald-400",
  },
];

function computeRealNeedleAngle(range: MultimeterRange, pointerValue: number) {
  const minA = -53;
  const maxA = 53;
  const cOhm = 20;
  const rawPct =
    range.type === "OHM"
      ? 1 - pointerValue / (pointerValue + cOhm)
      : pointerValue / range.maxScale;
  const pct = Math.max(0, Math.min(1, rawPct));
  return Number((minA + pct * (maxA - minA)).toFixed(2));
}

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
  const [pausedUntil, setPausedUntil] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = setInterval(() => {
      if (Date.now() < pausedUntil) return;
      setMeterIdx((prev) => (prev + 1) % METER_DEMOS.length);
    }, 2600);

    return () => clearInterval(timer);
  }, [pausedUntil]);

  const activeMeter = METER_DEMOS[meterIdx];
  const readingValue =
    activeMeter.range.type === "OHM"
      ? activeMeter.pointerValue * activeMeter.range.maxScale
      : activeMeter.pointerValue;
  const readingText = formatMultimeterValue(
    readingValue,
    activeMeter.range.type
  );
  const needleAngle = computeRealNeedleAngle(
    activeMeter.range,
    activeMeter.pointerValue
  );

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 pt-6 sm:pt-10 lg:pt-14 pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <ElectronicsBackdrop variant="auth" />

      <div className="relative z-10 w-full max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Editorial Lab Column (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between space-y-8 pr-2 pt-2">
            <div className="space-y-5">

              <div className="space-y-3">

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

              {/* <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                {[
                  "รองรับการเข้าสู่ระบบด้วยอีเมลและบัญชี Google",
                  "บันทึกความคืบหน้า EXP, Badges และประวัติคำตอบอัตโนมัติ",
                  "คุ้มครองข้อมูลส่วนบุคคลตามกฎหมาย PDPA",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul> */}
            </div>

            {/* Interactive Real Analog Multimeter Dial Card */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/75 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-zinc-500">
                  <Gauge className="size-3.5 text-amber-500" />
                  <span>ย่านวัด {activeMeter.range.name}</span>
                </span>
                <span
                  className={`font-bold transition-colors ${activeMeter.accentClass}`}
                >
                  {readingText}
                </span>
              </div>

              {/* Real Analog Multimeter Face & Needle */}
              <div className="space-y-2">
                <div className="relative w-full aspect-[1.8] bg-white rounded-t-2xl rounded-b-xl border border-zinc-200 dark:border-zinc-700 shadow-inner overflow-hidden flex justify-center">
                  <img
                    src="/multimeter_bg.jpg"
                    alt="หน้าปัดมัลติมิเตอร์จริง Practice-Lab"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />

                  {/* Needle pivot */}
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-8 h-8 bg-white dark:bg-zinc-900 rounded-full shadow-md z-10 flex items-center justify-center border border-zinc-200 dark:border-zinc-700">
                    <div className="w-2 h-2 bg-zinc-400 rounded-full" />
                  </div>

                  {/* Needle */}
                  <div
                    className="absolute bottom-1 left-1/2 w-[2px] h-[105%] bg-red-500 origin-bottom z-0 transition-transform duration-1000 ease-out shadow-[0_0_2px_rgba(0,0,0,0.5)]"
                    style={{
                      transform: `translateX(-50%) rotate(${needleAngle}deg)`,
                    }}
                  >
                    <div
                      className="absolute -top-1 -left-[1px] w-[4px] h-3.5 bg-red-600"
                      style={{
                        clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
                      }}
                    />
                  </div>
                </div>

                {/* Clickable Range Pills */}
                <div className="grid grid-cols-4 gap-1.5">
                  {METER_DEMOS.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPausedUntil(Date.now() + 8000);
                        setMeterIdx(idx);
                      }}
                      className={`py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer border ${
                        meterIdx === idx
                          ? "bg-zinc-950 dark:bg-zinc-100 border-zinc-950 dark:border-zinc-100 text-white dark:text-zinc-950 shadow-xs"
                          : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      {m.id === "OHM" ? "Ω" : m.id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-zinc-200/80 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-emerald-500" />
                  บัญชีใหม่เริ่มต้นเป็น นักเรียน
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
