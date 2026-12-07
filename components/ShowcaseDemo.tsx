"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import ResistorPreview from "@/components/ResistorPreview";
import {
  Activity,
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  Radio,
  Users,
} from "lucide-react";

type ShowcaseTab = "teacher" | "student";

interface CursorCoords {
  x: number;
  y: number;
  visible: boolean;
}

export default function ShowcaseDemo() {
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>("teacher");
  const [warningSent, setWarningSent] = useState(false);
  const [inspectedStudent, setInspectedStudent] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [submittedCount, setSubmittedCount] = useState(24);
  const [userInteractedUntil, setUserInteractedUntil] = useState(0);

  // Animated cursor state
  const [cursor, setCursor] = useState<CursorCoords>({
    x: 120,
    y: 120,
    visible: false,
  });
  const [isClicking, setIsClicking] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [activeHint, setActiveHint] = useState<string>("กำลังติดตามการสอบแบบ Real-time");

  // Element refs for responsive coordinate targeting
  const containerRef = useRef<HTMLDivElement>(null);
  const tabTeacherRef = useRef<HTMLButtonElement>(null);
  const tabStudentRef = useRef<HTMLButtonElement>(null);
  const warnBtnRef = useRef<HTMLButtonElement>(null);
  const submissionRowRef = useRef<HTMLButtonElement>(null);
  const choiceBtnRef = useRef<HTMLButtonElement>(null);

  const moveCursorTo = useCallback(
    (el: HTMLElement | null, offsetX = 0.65, offsetY = 0.6) => {
      const container = containerRef.current;
      if (!container || !el) return;
      const cRect = container.getBoundingClientRect();
      const tRect = el.getBoundingClientRect();
      if (tRect.width === 0 || tRect.height === 0) return;

      setCursor({
        x: tRect.left - cRect.left + tRect.width * offsetX,
        y: tRect.top - cRect.top + tRect.height * offsetY,
        visible: true,
      });
    },
    []
  );

  const triggerClickFx = useCallback(() => {
    setIsClicking(true);
    setRippleKey((k) => k + 1);
    setTimeout(() => setIsClicking(false), 260);
  }, []);

  // Automated feature tour sequence
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const t = setTimeout(resolve, ms);
        timers.push(t);
      });

    async function runTour() {
      // Initial slight pause so layout settles
      await wait(700);

      while (!cancelled) {
        if (Date.now() < userInteractedUntil) {
          setCursor((prev) => ({ ...prev, visible: false }));
          await wait(1000);
          continue;
        }

        // Step 1: Ensure teacher tab & reset demo state
        setShowcaseTab("teacher");
        setWarningSent(false);
        setInspectedStudent(false);
        setSelectedChoice(null);
        setSubmittedCount(24);
        setActiveHint("ส่งคำเตือนเมื่อผู้สอบสลับหน้าจอ");
        await wait(450);
        if (cancelled) break;

        // Glide to "ส่งคำเตือนทันที" button and click
        moveCursorTo(warnBtnRef.current, 0.55, 0.55);
        await wait(850);
        if (cancelled || Date.now() < userInteractedUntil) continue;
        triggerClickFx();
        setWarningSent(true);
        await wait(1200);
        if (cancelled || Date.now() < userInteractedUntil) continue;

        // Step 2: Glide to latest Auto-Graded submission row
        setActiveHint("ตรวจคะแนนอัตโนมัติทันทีที่ส่ง");
        moveCursorTo(submissionRowRef.current, 0.72, 0.55);
        await wait(850);
        if (cancelled || Date.now() < userInteractedUntil) continue;
        triggerClickFx();
        setInspectedStudent(true);
        setSubmittedCount(25);
        await wait(1300);
        if (cancelled || Date.now() < userInteractedUntil) continue;

        // Step 3: Switch to Student Classroom view
        setActiveHint("สลับดูมุมมองผู้เรียนในห้องเรียน");
        moveCursorTo(tabStudentRef.current, 0.5, 0.6);
        await wait(850);
        if (cancelled || Date.now() < userInteractedUntil) continue;
        triggerClickFx();
        setShowcaseTab("student");
        await wait(650);
        if (cancelled || Date.now() < userInteractedUntil) continue;

        // Step 4: Answer resistor quiz choice
        setActiveHint("เลือกคำตอบอ่านค่ารหัสสีตัวต้านทาน");
        moveCursorTo(choiceBtnRef.current, 0.6, 0.55);
        await wait(850);
        if (cancelled || Date.now() < userInteractedUntil) continue;
        triggerClickFx();
        setSelectedChoice(1);
        await wait(1600);
        if (cancelled || Date.now() < userInteractedUntil) continue;

        // Step 5: Return to Teacher Monitor tab
        setActiveHint("กลับสู่มุมมอง Live Exam Monitor");
        moveCursorTo(tabTeacherRef.current, 0.5, 0.6);
        await wait(850);
        if (cancelled || Date.now() < userInteractedUntil) continue;
        triggerClickFx();
        setShowcaseTab("teacher");
        await wait(900);
      }
    }

    runTour();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [moveCursorTo, triggerClickFx, userInteractedUntil]);

  const pauseAutoTourBriefly = () => {
    setUserInteractedUntil(Date.now() + 7000);
    setCursor((prev) => ({ ...prev, visible: false }));
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={pauseAutoTourBriefly}
      className="relative rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden select-none"
    >
      {/* Browser / App Window Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950/70">
        <div className="hidden sm:flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-500 truncate">
            <Lock className="size-2.5 text-emerald-500 shrink-0" />
            <span className="truncate">
              {showcaseTab === "teacher"
                ? "classroom/exam/monitor"
                : "classroom/assignment/quiz"}
            </span>
          </div>
        </div>

        {/* Role View Switcher */}
        <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex rounded-lg bg-zinc-200/80 dark:bg-zinc-900 p-0.5 border border-zinc-300/60 dark:border-zinc-800">
          <button
            ref={tabTeacherRef}
            type="button"
            onClick={() => {
              pauseAutoTourBriefly();
              setShowcaseTab("teacher");
            }}
            className={`px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              showcaseTab === "teacher"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            Live Exam Monitor
          </button>
          <button
            ref={tabStudentRef}
            type="button"
            onClick={() => {
              pauseAutoTourBriefly();
              setShowcaseTab("student");
            }}
            className={`px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              showcaseTab === "student"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            มุมมองห้องเรียน
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1">
        {/* Tab 1: Teacher Live Exam Monitor */}
        <div
          aria-hidden={showcaseTab !== "teacher"}
          className={`col-start-1 row-start-1 p-3.5 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4 transition-opacity duration-200 ${
            showcaseTab === "teacher"
              ? "opacity-100 pointer-events-auto z-10"
              : "opacity-0 pointer-events-none invisible z-0"
          }`}
        >
          {/* Monitor Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-3.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                <Activity className="size-4 text-red-500" />
                <span>สอบย่อย: การอ่านค่าแถบสี 4 แถบ</span>
              </div>
              <div className="text-[11px] text-zinc-500 flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3" /> ห้อง ELEC-101
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" /> เหลือเวลา 18:40 น.
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Radio className="size-3 animate-pulse" />
              Realtime Active
            </span>
          </div>

          {/* KPI Mini Row */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <div
              className={`rounded-xl border p-2.5 sm:p-3 transition-colors duration-300 ${
                inspectedStudent
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/40"
              }`}
            >
              <div className="text-[10px] text-zinc-500 font-semibold leading-tight">
                ส่งคำตอบแล้ว
              </div>
              <div className="text-base sm:text-lg font-black font-mono text-zinc-900 dark:text-zinc-100 mt-1 transition-all">
                {submittedCount}{" "}
                <span className="text-[11px] sm:text-xs font-normal text-zinc-500">
                  / 28
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5 sm:p-3 bg-zinc-50/40 dark:bg-zinc-950/40">
              <div className="text-[10px] text-zinc-500 font-semibold leading-tight">
                คะแนนเฉลี่ย
              </div>
              <div className="text-base sm:text-lg font-black font-mono text-emerald-500 mt-1">
                8.6{" "}
                <span className="text-[11px] sm:text-xs font-normal text-zinc-500">
                  / 10
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5 sm:p-3 bg-zinc-50/40 dark:bg-zinc-950/40">
              <div className="text-[10px] text-zinc-500 font-semibold leading-tight">
                แจ้งเตือนสลับจอ
              </div>
              <div className="text-base sm:text-lg font-black font-mono text-amber-500 mt-1">
                1
              </div>
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2.5">
              <div className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>บันทึกพฤติกรรมการสอบ</span>
                <span className="text-[10px] font-mono text-zinc-400">LIVE</span>
              </div>
              <div
                className={`rounded-lg border p-2.5 space-y-1.5 transition-colors duration-300 ${
                  warningSent
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-red-500/20 bg-red-500/5"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <AlertTriangle
                      className={`size-3.5 ${
                        warningSent ? "text-amber-500" : "text-red-500"
                      }`}
                    />
                    นร. กฤติน ว.
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">
                    14:08:12
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  ตรวจพบการสลับแท็บ (TAB_SWITCH)
                </div>
                <div className="pt-0.5">
                  <button
                    ref={warnBtnRef}
                    type="button"
                    onClick={() => {
                      pauseAutoTourBriefly();
                      setWarningSent((w) => !w);
                    }}
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded border transition-all duration-200 cursor-pointer ${
                      warningSent
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/25"
                    }`}
                  >
                    {warningSent && <Check className="size-2.5" />}
                    <span>
                      {warningSent ? "ส่งคำเตือนแล้ว" : "ส่งคำเตือนทันที"}
                    </span>
                  </button>
                </div>
              </div>
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-2.5 flex items-center justify-between text-[11px] text-zinc-500">
                <span>ผู้เข้าสอบคนอื่น</span>
                <span className="text-emerald-500 font-semibold">ปกติ</span>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2.5">
              <div className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>การส่งล่าสุด (Auto-Graded)</span>
                <CheckCircle2 className="size-3.5 text-emerald-500" />
              </div>
              {[
                { name: "ธนากร พ.", score: "10/10", time: "14:08:25" },
                { name: "พิมพ์ชนก ส.", score: "9/10", time: "14:07:54" },
                { name: "วรภพ จ.", score: "8/10", time: "14:07:10" },
              ].map((s, idx) => (
                <button
                  key={s.name}
                  ref={idx === 0 ? submissionRowRef : undefined}
                  type="button"
                  onClick={() => {
                    pauseAutoTourBriefly();
                    setInspectedStudent((v) => !v);
                  }}
                  className={`w-full text-left flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition-all duration-200 cursor-pointer ${
                    idx === 0 && inspectedStudent
                      ? "border-emerald-500/50 bg-emerald-500/10 ring-1 ring-emerald-500/20"
                      : "border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div>
                    <div className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                      <span>{s.name}</span>
                      {idx === 0 && inspectedStudent && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                          ดูผลตรวจ
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      {s.time}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    {s.score}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tab 2: Student Classroom View */}
        <div
          aria-hidden={showcaseTab !== "student"}
          className={`col-start-1 row-start-1 p-3.5 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4 transition-opacity duration-200 ${
            showcaseTab === "student"
              ? "opacity-100 pointer-events-auto z-10"
              : "opacity-0 pointer-events-none invisible z-0"
          }`}
        >
          {/* Student Classroom Header */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-3 sm:p-3.5">
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Classroom · รหัส K9M4PX
              </div>
              <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                งานที่ 3: อ่านค่าความต้านทาน 4 แถบสี (ข้อ 4 / 10)
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 transition-all duration-300 ${
                selectedChoice === 1
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 scale-105"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              }`}
            >
              <Award className="size-3.5" />
              {selectedChoice === 1 ? "+100 EXP ✓" : "+100 EXP"}
            </span>
          </div>

          {/* Real Resistor Question Preview */}
          <div className="flex-1 flex flex-col justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 sm:p-4 space-y-3 bg-zinc-50/40 dark:bg-zinc-950/40">
            <ResistorPreview colors={["red", "purple", "orange", "gold"]} />
            <div className="grid grid-cols-2 gap-2 pt-1">
              {["2.7 kΩ ±5%", "27 kΩ ±5%", "270 kΩ ±5%", "27 kΩ ±10%"].map(
                (choice, idx) => {
                  const isCorrectSelected = selectedChoice === idx && idx === 1;
                  return (
                    <button
                      key={choice}
                      ref={idx === 1 ? choiceBtnRef : undefined}
                      type="button"
                      onClick={() => {
                        pauseAutoTourBriefly();
                        setSelectedChoice(idx);
                      }}
                      className={`px-2.5 sm:px-3 py-2 rounded-lg border text-[11px] sm:text-xs font-mono font-semibold flex items-center justify-between transition-all duration-200 cursor-pointer ${
                        isCorrectSelected
                          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/25"
                          : selectedChoice === idx
                          ? "border-red-500/40 bg-red-500/10 text-red-500"
                          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <span>{choice}</span>
                      {isCorrectSelected && (
                        <CheckCircle2 className="size-3.5 shrink-0" />
                      )}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Classroom Progress Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 bg-zinc-50/50 dark:bg-zinc-950/50">
            <span className="text-zinc-500">
              สุ่มโจทย์เฉพาะบุคคล · ตรวจให้คะแนนอัตโนมัติ
            </span>
            <span className="font-mono font-bold text-emerald-500 shrink-0">
              Verified
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Status Strip */}
      <div className="px-3.5 sm:px-4 py-2 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/60 flex items-center justify-between text-[10px] font-mono text-zinc-500">
        <span className="flex items-center gap-1.5 truncate">
          <span className="size-1.5 rounded-full bg-indigo-500 animate-pulse shrink-0" />
          <span className="truncate">{activeHint}</span>
        </span>
        <span className="hidden sm:inline text-zinc-400 shrink-0">
          Interactive Preview
        </span>
      </div>

      {/* Animated Ghost Mouse Cursor */}
      {cursor.visible && (
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
          }}
          className="pointer-events-none absolute top-0 left-0 z-30 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          {/* Click Ripple Ring */}
          {rippleKey > 0 && isClicking && (
            <span
              key={rippleKey}
              className="absolute -top-3 -left-3 size-6 rounded-full border-2 border-indigo-400/80 bg-indigo-400/20 animate-ping"
            />
          )}

          {/* Crisp Pointer Arrow */}
          <svg
            viewBox="0 0 24 24"
            className={`size-5 drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)] transition-transform duration-150 ${
              isClicking ? "scale-[0.82]" : "scale-100"
            }`}
          >
            <path
              d="M4 3l14.5 10.5-6.2 1.1-2.9 5.7L4 3z"
              className="fill-zinc-950 dark:fill-white stroke-white dark:stroke-zinc-950"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
