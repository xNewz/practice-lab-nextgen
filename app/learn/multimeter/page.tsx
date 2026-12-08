"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Gauge,
  Layers,
  ShieldCheck,
  Shuffle,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import LearnShell, { LessonItem } from "@/components/LearnShell";
import MultimeterPreview from "@/components/MultimeterPreview";
import {
  MultimeterRange,
  formatMultimeterValue,
  multimeterRanges,
} from "@/lib/multimeter";
import { cn } from "@/lib/utils";

const LESSONS: LessonItem[] = [
  { id: "intro", label: "บทนำ & อุปกรณ์" },
  { id: "scale", label: "วิธีอ่านสเกลหน้าปัด" },
  { id: "ohm", label: "ย่านวัดโอห์ม (Ω)" },
  { id: "voltage", label: "ย่านวัดแรงดัน (V)" },
  { id: "current", label: "ย่านวัดกระแส (DCmA)" },
  { id: "safety", label: "ความปลอดภัย & เช็กอุปกรณ์" },
  { id: "simulator", label: "ฝึกอ่านหน้าปัดจริง" },
  { id: "quiz", label: "แบบทดสอบ" },
];

const SCALE_DEMOS = [
  {
    id: "ohm",
    label: "สเกลโอห์ม (Ω x10 → ชี้ 20)",
    range: { type: "OHM" as const, name: "Ω x10", maxScale: 10 },
    pointerValue: 20,
    note: "อ่านแถวบนสุดจาก ขวา → ซ้าย (20 × 10 = 200 Ω)",
  },
  {
    id: "dcv",
    label: "สเกลแรงดัน (DCV 50 → ชี้ 34)",
    range: { type: "DCV" as const, name: "DCV 50", maxScale: 50 },
    pointerValue: 34,
    note: "อ่านแถวสเกล 0–50 จาก ซ้าย → ขวา (ได้ 34 V ตรงๆ)",
  },
  {
    id: "acv",
    label: "สเกลไฟบ้าน (ACV 250 → ชี้ 220)",
    range: { type: "ACV" as const, name: "ACV 250", maxScale: 250 },
    pointerValue: 220,
    note: "อ่านแถวสเกล 0–250 จาก ซ้าย → ขวา (ได้ 220 V)",
  },
];

const QUIZ = [
  {
    range: { type: "OHM" as const, name: "Ω x10", maxScale: 10 },
    pointerValue: 15,
    options: ["15 Ω", "150 Ω", "1.5 kΩ", "150 kΩ"],
    correct: 1,
    explain: "ย่านวัด Ω x10 และเข็มชี้ที่ 15: นำ 15 × 10 = 150 Ω",
  },
  {
    range: { type: "DCV" as const, name: "DCV 10", maxScale: 10 },
    pointerValue: 4.6,
    options: ["0.46 V", "4.6 V", "46 V", "460 V"],
    correct: 1,
    explain: "ย่านวัด DCV 10 และเข็มชี้ที่ 4.6 (บนสเกล 0–10): อ่านได้ 4.6 V ตรงๆ",
  },
  {
    range: { type: "OHM" as const, name: "Ω x1k", maxScale: 1000 },
    pointerValue: 30,
    options: ["30 Ω", "300 Ω", "3 kΩ", "30 kΩ"],
    correct: 3,
    explain: "ย่านวัด Ω x1k และเข็มชี้ที่ 30: นำ 30 × 1,000 = 30,000 Ω = 30 kΩ",
  },
  {
    range: { type: "ACV" as const, name: "ACV 250", maxScale: 250 },
    pointerValue: 150,
    options: ["15 V", "150 V", "1.5 V", "250 V"],
    correct: 1,
    explain: "ย่านวัด ACV 250 และเข็มชี้ที่ 150 (บนสเกล 0–250): อ่านได้ 150 V ตรงๆ",
  },
  {
    range: { type: "DCmA" as const, name: "DCmA 25", maxScale: 25 },
    pointerValue: 15,
    options: ["1.5 mA", "15 mA", "150 mA", "25 mA"],
    correct: 1,
    explain: "ย่านวัด DCmA 25 ให้อ่านสเกล 0–250 แล้วหาร 10: เข็มชี้ 150 ÷ 10 = 15 mA",
  },
  {
    range: { type: "DCmA" as const, name: "DCmA 250", maxScale: 250 },
    pointerValue: 120,
    options: ["12 mA", "24 mA", "120 mA", "240 mA"],
    correct: 2,
    explain: "ย่านวัด DCmA 250 อ่านบนสเกล 0–250 ตรงๆ: เข็มชี้ 120 = 120 mA",
  },
];

export default function MultimeterLearnPage() {
  const [activeLesson, setActiveLesson] = useState("intro");
  const [visitedLessons, setVisitedLessons] = useState<string[]>(["intro"]);

  // Scale demo toggle in lesson 2
  const [scaleDemoIdx, setScaleDemoIdx] = useState(0);

  // Simulator state in lesson 5
  const [selectedRange, setSelectedRange] = useState<MultimeterRange>(
    multimeterRanges[1] // DCV 50 default
  );
  const [pointerValue, setPointerValue] = useState<number>(24);
  const [hideAnswer, setHideAnswer] = useState<boolean>(false);

  // Quiz state in lesson 6
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const handleSelectLesson = (id: string) => {
    setActiveLesson(id);
    setQuizSubmitted(false);
    setVisitedLessons((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const randomizeReading = (targetRange: MultimeterRange = selectedRange) => {
    if (targetRange.type === "OHM") {
      const ohmTicks = [1, 2, 3, 4, 5, 10, 15, 20, 30, 50, 100, 200, 500];
      setPointerValue(ohmTicks[Math.floor(Math.random() * ohmTicks.length)]);
    } else if (targetRange.maxScale === 2.5) {
      setPointerValue(Math.round(Math.floor(Math.random() * 51) * 0.05 * 100) / 100);
    } else if (targetRange.maxScale === 10) {
      setPointerValue(Math.round(Math.floor(Math.random() * 51) * 0.2 * 10) / 10);
    } else if (targetRange.maxScale === 25) {
      setPointerValue(Math.round(Math.floor(Math.random() * 51) * 0.5 * 10) / 10);
    } else if (targetRange.maxScale === 50) {
      setPointerValue(Math.floor(Math.random() * 51));
    } else {
      setPointerValue(Math.floor(Math.random() * 51) * 5);
    }
  };

  const actualValue =
    selectedRange.type === "OHM"
      ? pointerValue * selectedRange.maxScale
      : pointerValue;
  const formattedValue = formatMultimeterValue(actualValue, selectedRange.type);
  const score = QUIZ.filter((q, i) => quizAnswers[i] === q.correct).length;
  const currentScaleDemo = SCALE_DEMOS[scaleDemoIdx];

  return (
    <LearnShell
      track="multimeter"
      lessons={LESSONS}
      activeLesson={activeLesson}
      onSelectLesson={handleSelectLesson}
      visitedLessons={visitedLessons}
    >
      {/* ── INTRO ── */}
      {activeLesson === "intro" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
              มัลติมิเตอร์แบบเข็ม (Analog Multimeter)
            </h2>

            <div className="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                <strong className="text-zinc-950 dark:text-white">
                  มัลติมิเตอร์ (Multimeter)
                </strong>{" "}
                เป็นเครื่องมือวัดทางไฟฟ้าอเนกประสงค์ที่ใช้วัดทั้ง{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  แรงดันไฟฟ้า (V)
                </strong>
                ,{" "}
                <strong className="text-indigo-600 dark:text-indigo-400">
                  กระแสไฟฟ้า (mA)
                </strong>{" "}
                และ{" "}
                <strong className="text-amber-600 dark:text-amber-400">
                  ความต้านทาน (Ω)
                </strong>
              </p>
              <p className="text-zinc-500 dark:text-zinc-400">
                รุ่นแบบเข็มชี้จำเป็นต้องอ่านตำแหน่งของ{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  เข็มบนหน้าปัด
                </strong>{" "}
                ให้สัมพันธ์กับ{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  สวิตช์เลือกย่านวัด (Selector)
                </strong>{" "}
                จึงจะคำนวณค่าจริงได้ถูกต้อง
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 pt-1">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-1.5">
                <h3 className="font-bold text-xs font-mono uppercase tracking-wider text-red-600 dark:text-red-400">
                  ขั้วและสายวัด (Probes)
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  สายวัดมี 2 สีหลัก:{" "}
                  <strong className="text-red-600 dark:text-red-400">
                    สีแดง (+)
                  </strong>{" "}
                  สำหรับขั้วบวก และ{" "}
                  <strong className="text-zinc-900 dark:text-zinc-200">
                    สีดำ (−)
                  </strong>{" "}
                  สำหรับขั้วคอมมอน (COM)
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-1.5">
                <h3 className="font-bold text-xs font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  สวิตช์เลือกย่านวัด (Selector Dial)
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  ใช้บิดเลือกชนิดการวัด (DCV, ACV, DCmA, Ω) และเลือกพิกัดสูงสุดของย่านนั้นๆ
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-6 space-y-3">
            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Layers className="size-4 text-emerald-500" />
              <span>ส่วนประกอบสำคัญบนหน้าปัด</span>
            </h3>
            <div className="space-y-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              <p>
                •{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  แถบสเกล (Scale):
                </strong>{" "}
                เส้นโค้งและตัวเลขแบ่งช่องสำหรับอ่านค่าตามย่านวัด
              </p>
              <p>
                •{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  เข็มชี้ (Needle):
                </strong>{" "}
                เบี่ยงตัวตามปริมาณไฟฟ้าจริงที่วัดได้
              </p>
              <p>
                •{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  ปุ่มปรับศูนย์โอห์ม (0Ω ADJ):
                </strong>{" "}
                ปรับให้เข็มชี้ตรงเลข 0 ฝั่งขวาสุดเมื่อชอร์ตปลายสายแดง–ดำเข้าด้วยกันก่อนวัดโอห์มทุกครั้ง
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── SCALE ── */}
      {activeLesson === "scale" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
                การแบ่งสเกลบนหน้าปัดมัลติมิเตอร์
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                สังเกตความแตกต่างของทิศทางการอ่านระหว่างสเกลโอห์มและสเกลแรงดัน/กระแส
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="size-6 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-black">
                    Ω
                  </span>
                  <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                    สเกลโอห์ม (ขวา → ซ้าย)
                  </h3>
                </div>
                <ul className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5 leading-relaxed">
                  <li>
                    • อยู่{" "}
                    <strong className="text-blue-600 dark:text-blue-400">
                      แถวบนสุด
                    </strong>{" "}
                    ของหน้าปัด
                  </li>
                  <li>
                    • ช่วงขีด{" "}
                    <strong>ไม่เท่ากัน (Non-linear)</strong>: ฝั่งขวาห่าง ฝั่งซ้ายถี่
                  </li>
                  <li>
                    • เลข <strong className="text-emerald-600 dark:text-emerald-400">0 อยู่ขวาสุด</strong> และ{" "}
                    <strong className="text-red-500">∞ อยู่ซ้ายสุด</strong>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="size-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">
                    V
                  </span>
                  <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                    สเกล DCV / ACV / mA (ซ้าย → ขวา)
                  </h3>
                </div>
                <ul className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5 leading-relaxed">
                  <li>
                    • อยู่{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      แถวถัดลงมา
                    </strong>{" "}
                    มีเลขหลัก 0–10, 0–50, 0–250
                  </li>
                  <li>
                    • ช่วงขีด <strong>สม่ำเสมอ (Linear)</strong> แบ่งช่องเท่ากัน
                  </li>
                  <li>
                    • เลข <strong className="text-emerald-600 dark:text-emerald-400">0 อยู่ซ้ายสุด</strong> และค่าเต็มสเกลอยู่ขวาสุด
                  </li>
                </ul>
              </div>
            </div>

            {/* Interactive Real Scale Demo */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {SCALE_DEMOS.map((demo, idx) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => setScaleDemoIdx(idx)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer",
                      scaleDemoIdx === idx
                        ? "bg-zinc-950 text-white border-zinc-950 dark:bg-emerald-500 dark:text-zinc-950 dark:border-emerald-500 font-bold"
                        : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                    )}
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
              <MultimeterPreview
                range={currentScaleDemo.range}
                pointerValue={currentScaleDemo.pointerValue}
              />
              <p className="text-center text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {currentScaleDemo.note}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── OHM RANGE ── */}
      {activeLesson === "ohm" && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
          <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
            การอ่านและคำนวณย่านวัดโอห์ม (Ω)
          </h2>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/70 p-4 text-center space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              สูตรคำนวณค่าความต้านทาน
            </div>
            <div className="font-mono text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-50">
              R ={" "}
              <span className="text-blue-600 dark:text-blue-400">
                ตัวเลขบนสเกลบนสุด
              </span>{" "}
              ×{" "}
              <span className="text-amber-600 dark:text-amber-400">
                ตัวคูณย่านวัด
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
              ย่านวัดโอห์มที่พบบ่อย
            </h3>
            <div className="grid gap-2.5">
              {[
                {
                  range: "Ω ×1",
                  desc: "คูณ 1 — อ่านได้เท่าไรตอบค่านั้นเลย เหมาะกับความต้านทานต่ำ (0 – 100 Ω)",
                },
                {
                  range: "Ω ×10",
                  desc: "คูณ 10 — นำค่าจากสเกลคูณด้วย 10 เหมาะกับช่วงกลาง (100 – 1 kΩ)",
                },
                {
                  range: "Ω ×1k",
                  desc: "คูณ 1,000 — นำค่าจากสเกลคูณด้วย 1,000 เหมาะกับความต้านทานสูง (1 k – 100 kΩ)",
                },
              ].map((item) => (
                <div
                  key={item.range}
                  className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60"
                >
                  <span className="w-fit sm:w-20 text-center font-mono font-bold text-xs px-2.5 py-1 rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                    {item.range}
                  </span>
                  <span className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              ขั้นตอนการวัดอย่างถูกวิธี
            </p>
            {[
              { step: "1", text: "บิดสวิตช์เลือกย่านวัดโอห์ม เช่น Ω ×10" },
              {
                step: "2",
                text: "แตะสายวัดแดง–ดำเข้าด้วยกัน แล้วหมุนปุ่ม 0Ω ADJ ให้เข็มชี้ที่เลข 0 ฝั่งขวาสุด",
              },
              {
                step: "3",
                text: "ปลดวงจร/ปิดแหล่งจ่ายไฟก่อนทุกครั้ง แล้วนำสายวัดแตะคร่อมตัวต้านทาน",
              },
              {
                step: "4",
                text: "อ่านตัวเลขจากสเกลแถวบนสุด เช่น ชี้เลข 20",
              },
              {
                step: "✓",
                text: "คำนวณ: 20 × 10 = 200 Ω",
              },
            ].map((s) => (
              <div key={s.step} className="flex items-start gap-3 text-xs sm:text-sm">
                <span className="size-6 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                  {s.step}
                </span>
                <span className="text-zinc-700 dark:text-zinc-300 pt-0.5">
                  {s.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── VOLTAGE RANGE ── */}
      {activeLesson === "voltage" && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
          <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
            การอ่านค่าสเกลแรงดันไฟฟ้า (DCV / ACV)
          </h2>

          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            การวัดแรงดันกระแสตรง (<strong>DCV</strong>) และกระแสสลับ (
            <strong>ACV</strong>) ใช้หลักการอ่านแถวตัวเลขหลัก 3 แถวคือ{" "}
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              0–10, 0–50, 0–250
            </span>{" "}
            ให้ตรงกับย่านที่เลือกไว้บนปุ่มหมุน
          </p>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
            {[
              {
                range: "ตั้งย่าน 10V",
                detail: "อ่านแถว 0–10 (1 ช่องเล็ก = 0.2 V)",
              },
              {
                range: "ตั้งย่าน 50V",
                detail: "อ่านแถว 0–50 (1 ช่องเล็ก = 1.0 V)",
              },
              {
                range: "ตั้งย่าน 250V",
                detail: "อ่านแถว 0–250 (1 ช่องเล็ก = 5.0 V)",
              },
            ].map((row) => (
              <div
                key={row.range}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              >
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  {row.range}
                </span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  {row.detail}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            <p className="font-bold text-zinc-900 dark:text-zinc-100">
              ตัวอย่างการอ่านแรงดัน DC:
            </p>
            <p>
              • บิดย่านไปที่{" "}
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                DCV 50
              </strong>{" "}
              (ใช้สเกลแถว 0–50)
            </p>
            <p>• แตะสายแดงที่ขั้วบวก และสายดำที่ขั้วลบ / กราวด์ (GND)</p>
            <p>
              • หากเข็มชี้เลยเลข 30 ไป 4 ขีดเล็ก →{" "}
              <strong className="text-zinc-950 dark:text-white font-mono">
                30 + 4 = 34 V
              </strong>
            </p>
          </div>
        </div>
      )}

      {/* ── CURRENT (DCmA) ── */}
      {activeLesson === "current" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Zap className="size-5 text-amber-500" />
                <span>ย่านวัดกระแสไฟตรง (DCmA)</span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                การวัดกระแสต้อง<strong>ต่ออนุกรม (แทรกเข้าไปในวงจร)</strong> เพื่อให้กระแสไหลผ่านตัวมิเตอร์
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-2">
              <MultimeterPreview
                range={{ type: "DCmA", name: "DCmA 25", maxScale: 25 }}
                pointerValue={17.5}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400 pt-1">
                <span>ตัวอย่าง: ย่าน DCmA 25 (ใช้สเกล 0–250 แล้วหาร 10)</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  175 ÷ 10 = 17.5 mA
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {[
                { range: "DCmA 2.5", detail: "ใช้สเกล 0–250 แล้วหาร 100 (1 ขีดใหญ่ = 0.5 mA)" },
                { range: "DCmA 25", detail: "ใช้สเกล 0–250 แล้วหาร 10 (1 ขีดใหญ่ = 5 mA)" },
                { range: "DCmA 250", detail: "อ่านสเกล 0–250 ตรงๆ (สูงสุด 250 mA)" },
              ].map((row) => (
                <div
                  key={row.range}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-4 py-3 text-xs"
                >
                  <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                    {row.range}
                  </span>
                  <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold">
                    {row.detail}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-4 space-y-1.5 text-xs">
              <div className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="size-4 shrink-0" />
                <span>ข้อห้ามสำคัญในการวัดกระแส (DCmA)</span>
              </div>
              <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <strong>ห้ามนำสายวัดไปแตะคร่อมแหล่งจ่าย (ต่อขนาน) เด็ดขาด!</strong> เพราะย่านวัดกระแสมีความต้านทานภายในต่ำมาก จะเกิดการลัดวงจรทำให้<strong>ฟิวส์ภายในมิเตอร์ขาดทันที</strong> ต้องปลดสายวงจรออก 1 จุดแล้วนำสายแดง-ดำต่ออนุกรมเข้าไปแทน และเริ่มตั้งย่านสูงสุด (250mA) ก่อนเสมอ
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── SAFETY & COMPONENT TESTING ── */}
      {activeLesson === "safety" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <ShieldCheck className="size-5 text-emerald-500" />
                <span>กฎความปลอดภัยและการตรวจเช็กอุปกรณ์ในห้องแลป</span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                หลักปฏิบัติที่ช่วยป้องกันมิเตอร์เสียหายและอ่านค่าได้อย่างแม่นยำระดับมืออาชีพ
              </p>
            </div>

            {/* 6 Golden Rules */}
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {[
                {
                  t: "1. ห้ามตั้งย่าน Ω ไปวัดวงจรที่มีไฟเลี้ยง",
                  d: "แรงดันไฟภายนอกจะไหลย้อนเข้าวงจรโอห์มมิเตอร์ทำให้เข็มตีกลับแรงและขดลวดไหม้ได้",
                },
                {
                  t: "2. เลือกย่านวัดให้สูงกว่าค่าที่คาดไว้เสมอ",
                  d: "หากไม่รู้ค่าแรงดันหรือกระแส ให้เริ่มที่ย่านสูงสุด (เช่น ACV 250 / DCV 250) แล้วค่อยลดลง",
                },
                {
                  t: "3. มองหน้าปัดให้ตรงเพื่อกัน Parallax Error",
                  d: "มองให้เข็มชี้ซ้อนทับกับเงาของตัวเองในแถบกระจกเงาบนหน้าปัดพอดีก่อนอ่านตัวเลข",
                },
                {
                  t: "4. ปรับ 0Ω ADJ ทุกครั้งเมื่อเปลี่ยนย่านโอห์ม",
                  d: "แตะปลายสายแดง–ดำเข้าด้วยกันแล้วหมุนปุ่ม 0Ω ADJ ให้เข็มตรงเลข 0 ด้านขวาพอดี",
                },
                {
                  t: "5. ระวังการจับปลายโลหะขณะวัดไฟ ACV สูง",
                  d: "จับเฉพาะด้ามฉนวนของโพรบ และห้ามสัมผัสด้านปลายโลหะเมื่อวัดไฟบ้าน 220V",
                },
                {
                  t: "6. บิดสวิตช์ไปที่ OFF หลังเลิกใช้งาน",
                  d: "ช่วยป้องกันแบตเตอรี่ภายในหมดและลดความเสี่ยงหากเผลอหยิบไปวัดไฟผิดย่านในครั้งต่อไป",
                },
              ].map((rule) => (
                <div
                  key={rule.t}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3.5 space-y-1"
                >
                  <div className="font-bold text-zinc-900 dark:text-zinc-100">
                    {rule.t}
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {rule.d}
                  </p>
                </div>
              ))}
            </div>

            {/* Practical component checks */}
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] p-4 sm:p-5 space-y-3">
              <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                วิธีใช้ย่าน Ω ×1 / ×10 ตรวจเช็กอุปกรณ์เสียเบื้องต้น
              </div>
              <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <p>
                  • <strong>เช็กสายไฟ / ฟิวส์ขาด (Continuity):</strong> ตั้งย่าน{" "}
                  <code className="font-mono font-bold">Ω ×1</code> แตะปลายทั้งสองข้าง หากเข็มตีขึ้นไปที่ <strong>0 Ω</strong> แปลว่าปกติ (ไม่ขาด) หากเข็มไม่กระดิก (∞) แปลว่าขาด
                </p>
                <p>
                  • <strong>เช็กสวิตช์กดติด/ปล่อยดับ:</strong> ตั้งย่าน{" "}
                  <code className="font-mono font-bold">Ω ×1</code> แตะขาทั้ง 2 ข้าง ตอนปล่อยเข็มต้องอยู่ ∞ และตอนกดเข็มต้องตีไปที่ 0 Ω
                </p>
                <p>
                  • <strong>เช็กไดโอด / LED:</strong> ตั้งย่าน{" "}
                  <code className="font-mono font-bold">Ω ×10</code> วัดสลับขั้ว 2 ครั้ง ไดโอดที่ดีจะต้อง<strong>เข็มขึ้น 1 ครั้ง และไม่ขึ้น 1 ครั้ง</strong> (ถ้าขึ้นทั้งสองข้าง = ช็อต, ไม่ขึ้นเลย = ขาด)
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SIMULATOR ── */}
      {activeLesson === "simulator" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
                  ฝึกอ่านหน้าปัดมัลติมิเตอร์จำลอง
                </h2>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                  เลือกย่านวัด แล้วกดสุ่มตำแหน่งเข็มเพื่อลองอ่านค่าด้วยตนเอง
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHideAnswer((h) => !h)}
                className="h-9 px-3 rounded-xl text-xs font-semibold gap-1.5 shrink-0 cursor-pointer"
              >
                {hideAnswer ? (
                  <>
                    <Eye className="size-3.5" />
                    <span>แสดงเฉลย</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="size-3.5" />
                    <span>ซ่อนเฉลย (ฝึกทาย)</span>
                  </>
                )}
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left: Real Multimeter Preview */}
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-4">
                <MultimeterPreview
                  range={selectedRange}
                  pointerValue={pointerValue}
                />
                <Button
                  type="button"
                  onClick={() => randomizeReading()}
                  className="w-full h-10 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-xs gap-2 cursor-pointer"
                >
                  <Shuffle className="size-3.5" />
                  <span>สุ่มตำแหน่งเข็มชี้ (Randomize)</span>
                </Button>
              </div>

              {/* Right: Range Selector + Calculation Breakdown */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                    เลือกย่านวัด (12 Ranges)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {multimeterRanges.map((range) => {
                      const active = selectedRange.name === range.name;
                      return (
                        <button
                          key={range.name}
                          type="button"
                          onClick={() => {
                            setSelectedRange(range);
                            randomizeReading(range);
                          }}
                          className={cn(
                            "h-9 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer",
                            active
                              ? range.type === "OHM"
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "bg-emerald-600 border-emerald-600 text-white"
                              : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                          )}
                        >
                          {range.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
                    <span className="text-zinc-500">ย่านวัดที่เลือก:</span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "font-mono font-bold",
                        selectedRange.type === "OHM"
                          ? "border-blue-500/40 text-blue-600 dark:text-blue-400"
                          : "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      {selectedRange.name}
                    </Badge>
                  </div>

                  {hideAnswer ? (
                    <div className="py-5 text-center space-y-2">
                      <Gauge className="size-6 text-zinc-400 mx-auto" />
                      <p className="text-zinc-500">
                        กำลังซ่อนคำตอบ — ลองอ่านค่าจากหน้าปัดซ้ายมือแล้วกด{" "}
                        <strong>แสดงเฉลย</strong>
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
                        <span className="text-zinc-500">ตัวเลขที่เข็มชี้:</span>
                        <span className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100">
                          {pointerValue}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-zinc-500">วิธีคำนวณ:</span>
                        <div className="font-mono text-zinc-800 dark:text-zinc-200">
                          {selectedRange.type === "OHM"
                            ? `${pointerValue} × ${selectedRange.maxScale} = ${actualValue} Ω`
                            : `ย่าน ${selectedRange.name} → อ่านค่าตรงจากสเกล = ${formattedValue}`}
                        </div>
                      </div>
                      <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase text-zinc-500">
                          ผลลัพธ์จริง
                        </span>
                        <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                          {formattedValue}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── QUIZ ── */}
      {activeLesson === "quiz" && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-6 shadow-xs">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
              ทดสอบความเข้าใจมัลติมิเตอร์
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              สังเกตย่านวัดและตำแหน่งเข็มชี้บนหน้าปัดจริง แล้วเลือกคำตอบที่ถูกต้อง
            </p>
          </div>

          <div className="space-y-7">
            {QUIZ.map((q, qi) => (
              <div
                key={qi}
                className="space-y-4 pb-7 border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-zinc-500 uppercase">
                    คำถามข้อที่ {qi + 1} / {QUIZ.length}
                  </span>
                  <span
                    className={cn(
                      "font-bold px-2.5 py-0.5 rounded-md border",
                      q.range.type === "OHM"
                        ? "bg-blue-500/10 border-blue-500/25 text-blue-600 dark:text-blue-400"
                        : "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    ย่านวัด {q.range.name}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3 sm:p-4">
                    <MultimeterPreview
                      range={q.range}
                      pointerValue={q.pointerValue}
                    />
                  </div>

                  <div className="lg:col-span-6 space-y-3.5">
                    <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      จากภาพหน้าปัดเมื่อตั้งย่านวัด{" "}
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">
                        {q.range.name}
                      </span>{" "}
                      ค่าที่วัดได้คือเท่าใด?
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {q.options.map((opt, oi) => {
                        const selected = quizAnswers[qi] === oi;
                        const isCorrect = oi === q.correct;
                        let cls =
                          "bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700";

                        if (quizSubmitted) {
                          if (isCorrect) {
                            cls =
                              "bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-bold";
                          } else if (selected && !isCorrect) {
                            cls =
                              "bg-red-500/15 border-red-500/50 text-red-700 dark:text-red-300";
                          } else {
                            cls =
                              "bg-zinc-50/50 dark:bg-zinc-950/30 border-zinc-200/70 dark:border-zinc-800/60 text-zinc-400";
                          }
                        } else if (selected) {
                          cls =
                            "bg-emerald-500/15 border-emerald-500/50 text-emerald-800 dark:text-emerald-300 font-bold ring-1 ring-emerald-500/20";
                        }

                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() =>
                              !quizSubmitted &&
                              setQuizAnswers({ ...quizAnswers, [qi]: oi })
                            }
                            className={cn(
                              "border rounded-xl p-3.5 text-sm font-mono text-left transition-all cursor-pointer",
                              cls
                            )}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div
                        className={cn(
                          "flex items-start gap-2.5 text-xs p-3.5 rounded-xl border",
                          quizAnswers[qi] === q.correct
                            ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                            : "bg-red-500/10 border-red-500/25 text-red-700 dark:text-red-300"
                        )}
                      >
                        <CheckCircle2 className="size-4 mt-0.5 shrink-0" />
                        <span>{q.explain}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!quizSubmitted ? (
            <Button
              type="button"
              onClick={() => setQuizSubmitted(true)}
              disabled={Object.keys(quizAnswers).length < QUIZ.length}
              className="w-full h-11 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 font-bold text-sm cursor-pointer"
            >
              ตรวจคำตอบ ({Object.keys(quizAnswers).length}/{QUIZ.length} ข้อ)
            </Button>
          ) : (
            <div
              className={cn(
                "rounded-2xl border p-6 text-center space-y-2",
                score === QUIZ.length
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-amber-500/10 border-amber-500/30"
              )}
            >
              <div className="text-3xl font-black font-mono text-zinc-950 dark:text-zinc-50">
                {score} / {QUIZ.length} คะแนน
              </div>
              <p className="text-zinc-600 dark:text-zinc-300 text-xs sm:text-sm">
                {score === QUIZ.length
                  ? "สุดยอด! คุณเข้าใจการอ่านสเกลมัลติมิเตอร์แบบเข็มครบทุกย่านแล้ว"
                  : score >= 3
                  ? "ทำได้ดีมาก! ลองทบทวนข้อที่พลาดและลองใหม่อีกครั้ง"
                  : "ลองกลับไปฝึกอ่านหน้าปัดในบทเรียนก่อนหน้าอีกครั้งนะครับ"}
              </p>
              <Button
                type="button"
                onClick={() => {
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                }}
                variant="outline"
                className="mt-2 h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                ทำใหม่อีกครั้ง
              </Button>
            </div>
          )}
        </div>
      )}
    </LearnShell>
  );
}
