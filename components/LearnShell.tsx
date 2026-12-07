"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gauge,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";
import { cn } from "@/lib/utils";

export interface LessonItem {
  id: string;
  label: string;
  subtitle?: string;
}

interface LearnShellProps {
  track: "resistor" | "multimeter";
  lessons: LessonItem[];
  activeLesson: string;
  onSelectLesson: (id: string) => void;
  visitedLessons?: string[];
  children: React.ReactNode;
}

export default function LearnShell({
  track,
  lessons,
  activeLesson,
  onSelectLesson,
  visitedLessons = [],
  children,
}: LearnShellProps) {
  const activeIdx = Math.max(
    0,
    lessons.findIndex((l) => l.id === activeLesson)
  );
  const progressPct = Math.round(((activeIdx + 1) / lessons.length) * 100);
  const prevLesson = activeIdx > 0 ? lessons[activeIdx - 1] : null;
  const nextLesson =
    activeIdx < lessons.length - 1 ? lessons[activeIdx + 1] : null;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Top Hero Banner */}
      <section className="relative overflow-hidden border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/40">
        <ElectronicsBackdrop variant="card" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                {track === "resistor"
                  ? "บทเรียนการอ่านค่ารหัสสีตัวต้านทาน"
                  : "บทเรียนการใช้งานมัลติมิเตอร์แบบเข็ม"}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                {track === "resistor"
                  ? "เรียนรู้มาตรฐาน IEC 60062 ตั้งแต่ตารางสี 4–5 แถบ ลองประกอบแถบสีจริง และทดสอบความเข้าใจ"
                  : "เข้าใจโครงสร้างหน้าปัด สเกลโอห์มและแรงดัน ลองสุ่มเข็มฝึกอ่านค่าจริงพร้อมแบบทดสอบท้ายบท"}
              </p>
            </div>

            {/* Track Switcher */}
            <div className="grid grid-cols-2 sm:inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200 dark:border-zinc-800 shrink-0 w-full md:w-auto">
              <Link
                href="/learn"
                className={cn(
                  "flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all",
                  track === "resistor"
                    ? "bg-zinc-950 text-white dark:bg-amber-500 dark:text-zinc-950 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                )}
              >
                <Cpu className="size-3.5" />
                <span>ตัวต้านทาน</span>
              </Link>
              <Link
                href="/learn/multimeter"
                className={cn(
                  "flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all",
                  track === "multimeter"
                    ? "bg-zinc-950 text-white dark:bg-emerald-500 dark:text-zinc-950 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                )}
              >
                <Gauge className="size-3.5" />
                <span>มัลติมิเตอร์</span>
              </Link>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5 max-w-md">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              <span>
                บทที่ {activeIdx + 1} / {lessons.length} ·{" "}
                <strong className="text-zinc-900 dark:text-zinc-100 font-sans">
                  {lessons[activeIdx]?.label}
                </strong>
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {progressPct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  track === "resistor" ? "bg-amber-500" : "bg-emerald-500"
                )}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        <div className="grid lg:grid-cols-[240px_1fr] gap-6 lg:gap-8 items-start">
          {/* Desktop Sidebar Navigation */}
          <aside className="hidden lg:flex flex-col gap-4 sticky top-20">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-2.5 space-y-1 shadow-xs">
              <div className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
                เนื้อหาบทเรียน
              </div>
              {lessons.map((l, idx) => {
                const isActive = activeLesson === l.id;
                const isDone =
                  visitedLessons.includes(l.id) && !isActive && idx < activeIdx;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onSelectLesson(l.id)}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left",
                      isActive
                        ? track === "resistor"
                          ? "bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                        : "border border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60"
                    )}
                  >
                    <span
                      className={cn(
                        "size-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0",
                        isActive
                          ? track === "resistor"
                            ? "bg-amber-500 text-zinc-950"
                            : "bg-emerald-500 text-zinc-950"
                          : isDone
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                      )}
                    >
                      {isDone ? <Check className="size-3" /> : idx + 1}
                    </span>
                    <span className="truncate">{l.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Practice Quiz CTA Card */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                <Trophy className="size-4 text-amber-500" />
                <span>พร้อมฝึกจับเวลาจริง?</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                ท้าทายตัวเองด้วยโหมด Quiz สุ่มโจทย์ไม่ซ้ำกัน
              </p>
              <Link href="/quiz" className="block">
                <Button
                  size="sm"
                  className="w-full h-9 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <span>ไปหน้าแบบทดสอบ</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            </div>
          </aside>

          {/* Mobile Horizontal Stepper */}
          <div className="lg:hidden flex overflow-x-auto gap-1.5 pb-1 -mx-1 px-1">
            {lessons.map((l, idx) => {
              const isActive = activeLesson === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onSelectLesson(l.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all border",
                    isActive
                      ? "bg-zinc-950 text-white border-zinc-950 dark:bg-amber-500 dark:text-zinc-950 dark:border-amber-500"
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                  )}
                >
                  <span className="font-mono text-[10px] opacity-75">
                    0{idx + 1}
                  </span>
                  <span>{l.label}</span>
                </button>
              );
            })}
          </div>

          {/* Main Content Area */}
          <div className="min-w-0 space-y-6">
            {children}

            {/* Unified Bottom Prev / Next Bar */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2">
              {prevLesson ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onSelectLesson(prevLesson.id)}
                  className="h-11 px-4 rounded-xl border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold gap-2 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                  <span>ก่อนหน้า: {prevLesson.label}</span>
                </Button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextLesson ? (
                <Button
                  type="button"
                  onClick={() => onSelectLesson(nextLesson.id)}
                  className="h-11 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-xs font-bold gap-2 cursor-pointer sm:ml-auto"
                >
                  <span>บทถัดไป: {nextLesson.label}</span>
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Link href="/quiz" className="w-full sm:w-auto sm:ml-auto">
                  <Button
                    type="button"
                    className="w-full sm:w-auto h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-2 cursor-pointer"
                  >
                    <Trophy className="size-4" />
                    <span>ไปลุยโหมด Quiz จริงเลย</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
