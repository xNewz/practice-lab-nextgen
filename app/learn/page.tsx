"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Cpu,
  Layers,
  RotateCcw,
  Sliders,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import LearnShell, { LessonItem } from "@/components/LearnShell";
import ResistorPreview from "@/components/ResistorPreview";
import { cn } from "@/lib/utils";

// ─── Color data (IEC 60062) ──────────────────────────────────────────────────
const COLORS = [
  { key: "black",  hex: "#18181b", th: "ดำ",       digit: 0,    mult: "×1",     multVal: 1,        tol: null },
  { key: "brown",  hex: "#7B3F00", th: "น้ำตาล",   digit: 1,    mult: "×10",    multVal: 10,       tol: "±1%" },
  { key: "red",    hex: "#D32F2F", th: "แดง",       digit: 2,    mult: "×100",   multVal: 100,      tol: "±2%" },
  { key: "orange", hex: "#EF6C00", th: "ส้ม",       digit: 3,    mult: "×1k",    multVal: 1000,     tol: null },
  { key: "yellow", hex: "#F9A825", th: "เหลือง",    digit: 4,    mult: "×10k",   multVal: 10000,    tol: null },
  { key: "green",  hex: "#2E7D32", th: "เขียว",     digit: 5,    mult: "×100k",  multVal: 100000,   tol: "±0.5%" },
  { key: "blue",   hex: "#1565C0", th: "น้ำเงิน",  digit: 6,    mult: "×1M",    multVal: 1000000,  tol: "±0.25%" },
  { key: "purple", hex: "#6A1B9A", th: "ม่วง",      digit: 7,    mult: "×10M",   multVal: 10000000, tol: "±0.1%" },
  { key: "gray",   hex: "#9E9E9E", th: "เทา",       digit: 8,    mult: "—",      multVal: null,     tol: null },
  { key: "white",  hex: "#FFFFFF", th: "ขาว",       digit: 9,    mult: "—",      multVal: null,     tol: null },
  { key: "gold",   hex: "#D4AF37", th: "ทอง",       digit: null, mult: "×0.1",   multVal: 0.1,      tol: "±5%" },
  { key: "silver", hex: "#BDBDBD", th: "เงิน",      digit: null, mult: "×0.01",  multVal: 0.01,     tol: "±10%" },
] as const;

const DIGIT_BAND1_COLORS = COLORS.filter((c) => c.digit !== null && c.digit > 0);
const DIGIT_BAND2_COLORS = COLORS.filter((c) => c.digit !== null);
const MULT_COLORS = COLORS.filter((c) => c.multVal !== null);
const TOL_COLORS = COLORS.filter((c) => c.key === "gold" || c.key === "silver" || c.key === "brown" || c.key === "red");

function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) return `${Number((ohms / 1_000_000).toFixed(2))} MΩ`;
  if (ohms >= 1_000) return `${Number((ohms / 1_000).toFixed(2))} kΩ`;
  return `${Number(ohms.toFixed(2))} Ω`;
}

// ─── Practice examples ───────────────────────────────────────────────────────
const EXAMPLES_4 = [
  { bands: ["red", "red", "brown", "gold"],        answer: "220 Ω ±5%",    label: "แดง-แดง-น้ำตาล-ทอง",       calc: "2-2 × 10 = 220 Ω ±5%" },
  { bands: ["brown", "black", "orange", "gold"],   answer: "10 kΩ ±5%",    label: "น้ำตาล-ดำ-ส้ม-ทอง",        calc: "1-0 × 1k = 10 kΩ ±5%" },
  { bands: ["yellow", "purple", "red", "gold"],    answer: "4.7 kΩ ±5%",   label: "เหลือง-ม่วง-แดง-ทอง",     calc: "4-7 × 100 = 4,700 Ω = 4.7 kΩ ±5%" },
  { bands: ["green", "blue", "yellow", "silver"],  answer: "560 kΩ ±10%",  label: "เขียว-น้ำเงิน-เหลือง-เงิน", calc: "5-6 × 10k = 560 kΩ ±10%" },
  { bands: ["yellow", "purple", "gold", "gold"],   answer: "4.7 Ω ±5%",    label: "เหลือง-ม่วง-ทอง-ทอง",     calc: "4-7 × 0.1 = 4.7 Ω ±5% (ค่าต่ำกว่า 10Ω)" },
  { bands: ["red", "purple", "blue", "gold"],      answer: "27 MΩ ±5%",    label: "แดง-ม่วง-น้ำเงิน-ทอง",     calc: "2-7 × 1M = 27 MΩ ±5%" },
];

const EXAMPLES_5 = [
  { bands: ["brown", "black", "black", "brown", "gold"],     answer: "1 kΩ ±5%",     label: "น้ำตาล-ดำ-ดำ-น้ำตาล-ทอง",  calc: "1-0-0 × 10 = 1,000 Ω = 1 kΩ ±5%" },
  { bands: ["red", "red", "black", "black", "gold"],         answer: "220 Ω ±5%",    label: "แดง-แดง-ดำ-ดำ-ทอง",       calc: "2-2-0 × 1 = 220 Ω ±5%" },
  { bands: ["orange", "orange", "black", "brown", "silver"], answer: "3.3 kΩ ±10%",  label: "ส้ม-ส้ม-ดำ-น้ำตาล-เงิน",  calc: "3-3-0 × 10 = 3,300 Ω = 3.3 kΩ ±10%" },
  { bands: ["brown", "red", "green", "silver", "gold"],      answer: "1.25 Ω ±5%",   label: "น้ำตาล-แดง-เขียว-เงิน-ทอง", calc: "1-2-5 × 0.01 = 1.25 Ω ±5%" },
];

// ─── Mini quiz (6 comprehensive questions) ───────────────────────────────────
const QUIZ = [
  {
    bands: ["red", "black", "brown", "gold"],
    options: ["210 Ω ±5%", "200 Ω ±5%", "120 Ω ±5%", "2.1 kΩ ±5%"],
    correct: 1,
    explain: "แดง(2) - ดำ(0) × น้ำตาล(×10) = 200 Ω ±5%",
  },
  {
    bands: ["brown", "green", "red", "gold"],
    options: ["152 Ω ±5%", "1.5 kΩ ±5%", "15 Ω ±5%", "150 kΩ ±5%"],
    correct: 1,
    explain: "น้ำตาล(1) - เขียว(5) × แดง(×100) = 1,500 Ω = 1.5 kΩ ±5%",
  },
  {
    bands: ["orange", "white", "black", "gold"],
    options: ["39 kΩ ±5%", "3.9 kΩ ±5%", "39 Ω ±5%", "390 Ω ±5%"],
    correct: 2,
    explain: "ส้ม(3) - ขาว(9) × ดำ(×1) = 39 Ω ±5%",
  },
  {
    bands: ["yellow", "purple", "gold", "gold"],
    options: ["470 Ω ±5%", "47 Ω ±5%", "4.7 Ω ±5%", "0.47 Ω ±5%"],
    correct: 2,
    explain: "เหลือง(4) - ม่วง(7) × ทอง(×0.1) = 4.7 Ω ±5% (ตัวคูณสีทองคือคูณ 0.1)",
  },
  {
    bands: ["red", "purple", "blue", "gold"],
    options: ["27 kΩ ±5%", "270 kΩ ±5%", "2.7 MΩ ±5%", "27 MΩ ±5%"],
    correct: 3,
    explain: "แดง(2) - ม่วง(7) × น้ำเงิน(×1M) = 27 MΩ ±5%",
  },
  {
    bands: ["brown", "black", "green", "brown", "gold"],
    options: ["105 Ω ±5%", "1.05 kΩ ±5%", "10.5 kΩ ±5%", "150 Ω ±5%"],
    correct: 1,
    explain: "5 แถบสี: น้ำตาล(1) - ดำ(0) - เขียว(5) × น้ำตาล(×10) = 1,050 Ω = 1.05 kΩ ±5%",
  },
];

const LESSONS: LessonItem[] = [
  { id: "intro", label: "บทนำ & ชนิดตัวต้านทาน" },
  { id: "colors", label: "ตารางรหัสสี & วิธีจำ" },
  { id: "4band", label: "4 แถบสี + ทดลอง" },
  { id: "5band", label: "5 แถบสี + ทดลอง" },
  { id: "circuits", label: "อนุกรม–ขนาน & การใช้งาน" },
  { id: "standard", label: "ค่ามาตรฐาน E12 / E24" },
  { id: "examples", label: "ตัวอย่างจริง" },
  { id: "quiz", label: "ทดสอบความเข้าใจ" },
];

export default function LearnPage() {
  const [activeLesson, setActiveLesson] = useState("intro");
  const [visitedLessons, setVisitedLessons] = useState<string[]>(["intro"]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Interactive 4-Band Try-It state
  const [sandboxBands, setSandboxBands] = useState<
    [string, string, string, string]
  >(["brown", "green", "red", "gold"]);
  const [activeBandSlot, setActiveBandSlot] = useState<0 | 1 | 2 | 3>(0);

  // Interactive 5-Band Try-It state
  const [sandbox5Bands, setSandbox5Bands] = useState<
    [string, string, string, string, string]
  >(["red", "purple", "black", "brown", "gold"]);
  const [active5Slot, setActive5Slot] = useState<0 | 1 | 2 | 3 | 4>(0);

  const handleSelectLesson = (id: string) => {
    setActiveLesson(id);
    setQuizSubmitted(false);
    setVisitedLessons((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Compute live 4-band sandbox value
  const d1 = COLORS.find((c) => c.key === sandboxBands[0])?.digit ?? 1;
  const d2 = COLORS.find((c) => c.key === sandboxBands[1])?.digit ?? 0;
  const multVal = COLORS.find((c) => c.key === sandboxBands[2])?.multVal ?? 1;
  const tolStr = COLORS.find((c) => c.key === sandboxBands[3])?.tol ?? "±5%";
  const sandboxOhms = (d1 * 10 + d2) * multVal;

  // Compute live 5-band sandbox value
  const d51 = COLORS.find((c) => c.key === sandbox5Bands[0])?.digit ?? 1;
  const d52 = COLORS.find((c) => c.key === sandbox5Bands[1])?.digit ?? 0;
  const d53 = COLORS.find((c) => c.key === sandbox5Bands[2])?.digit ?? 0;
  const mult5Val = COLORS.find((c) => c.key === sandbox5Bands[3])?.multVal ?? 1;
  const tol5Str = COLORS.find((c) => c.key === sandbox5Bands[4])?.tol ?? "±5%";
  const tol5Pct = parseFloat(tol5Str.replace(/[^0-9.]/g, "")) || 5;
  const sandbox5Ohms = (d51 * 100 + d52 * 10 + d53) * mult5Val;

  const score = QUIZ.filter((q, i) => quizAnswers[i] === q.correct).length;

  const sandboxPalette =
    activeBandSlot === 0
      ? DIGIT_BAND1_COLORS
      : activeBandSlot === 1
      ? DIGIT_BAND2_COLORS
      : activeBandSlot === 2
      ? MULT_COLORS
      : TOL_COLORS;

  const sandbox5Palette =
    active5Slot === 0
      ? DIGIT_BAND1_COLORS
      : active5Slot === 1 || active5Slot === 2
      ? DIGIT_BAND2_COLORS
      : active5Slot === 3
      ? MULT_COLORS
      : TOL_COLORS;

  return (
    <LearnShell
      track="resistor"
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
              ตัวต้านทาน (Resistor) คืออะไร?
            </h2>

            <div className="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                <strong className="text-zinc-950 dark:text-white">
                  ตัวต้านทาน
                </strong>{" "}
                เป็นอุปกรณ์อิเล็กทรอนิกส์ที่ทำหน้าที่{" "}
                <strong className="text-amber-600 dark:text-amber-400">
                  จำกัดหรือต้านการไหลของกระแสไฟฟ้า
                </strong>{" "}
                มีหน่วยวัดคือ{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  โอห์ม (Ω)
                </strong>{" "}
                พบได้ในวงจรไฟฟ้าและอุปกรณ์อิเล็กทรอนิกส์ทุกชนิด
              </p>
              <p className="text-zinc-500 dark:text-zinc-400">
                เนื่องจากตัวอุปกรณ์มีขนาดเล็ก จึงนิยมพิมพ์เป็น{" "}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  แถบสีมาตรฐาน IEC 60062
                </strong>{" "}
                แทนตัวเลข เพื่อให้อ่านค่าได้จากรอบตัวถังทุกมุม
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 sm:p-5 space-y-3">
              <ResistorPreview colors={["brown", "black", "orange", "gold"]} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-500 pt-1">
                <span>ตัวอย่าง: น้ำตาล · ดำ · ส้ม · ทอง</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  = 10 kΩ ±5%
                </span>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                badge: "4-BAND",
                color: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
                t: "ระบบ 4 แถบสี (ทั่วไป)",
                d: "แถบ 1–2: ตัวเลข · แถบ 3: ตัวคูณ · แถบ 4: ค่าความคลาดเคลื่อน",
              },
              {
                badge: "5-BAND",
                color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
                t: "ระบบ 5 แถบสี (แม่นยำสูง)",
                d: "แถบ 1–3: ตัวเลข · แถบ 4: ตัวคูณ · แถบ 5: ค่าความคลาดเคลื่อน",
              },
            ].map((c) => (
              <div
                key={c.t}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    <Layers className="size-4 text-zinc-400" />
                    {c.t}
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-mono font-bold border",
                      c.color
                    )}
                  >
                    {c.badge}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {c.d}
                </p>
              </div>
            ))}
          </div>

          {/* Resistor Types, Power Ratings & Ohm's Law */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <h3 className="text-base sm:text-lg font-black text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <Zap className="size-4 text-amber-500" />
              <span>ชนิดของตัวต้านทานและขนาดกำลังวัตต์ (Wattage)</span>
            </h3>
            <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
              {[
                {
                  name: "Carbon Film (ฟิล์มคาร์บอน — บอดี้สีเบจ)",
                  desc: "นิยมใช้มากที่สุดในงานฝึกปฏิบัติ ราคาประหยัด มักมี 4 แถบสี (ความคลาดเคลื่อน ±5%)",
                },
                {
                  name: "Metal Film (ฟิล์มโลหะ — บอดี้สีฟ้า)",
                  desc: "มีความแม่นยำสูง เสียงรบกวนต่ำ มักใช้ 5 แถบสี (ความคลาดเคลื่อน ±1% หรือ ±2%)",
                },
                {
                  name: "Wirewound / Ceramic (ตัวต้านทานกระเบื้อง)",
                  desc: "ทนกำลังไฟฟ้าสูง 2W – 50W ขึ้นไป มักพิมพ์ตัวเลขค่าโอห์มและวัตต์ลงบนตัวโดยตรง",
                },
                {
                  name: "SMD Chip Resistor (แบบติดผิวหน้าบอร์ด)",
                  desc: "ขนาดจิ๋วบนแผงวงจรสมัยใหม่ อ่านจากรหัสเลข 3–4 หลัก เช่น 472 = 47 × 10² = 4.7 kΩ",
                },
              ].map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3.5 space-y-1"
                >
                  <div className="font-bold text-zinc-900 dark:text-zinc-100">
                    {item.name}
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 space-y-2 text-xs">
              <div className="font-bold text-amber-700 dark:text-amber-400">
                หลักการเลือกกำลังวัตต์ &amp; กฎของโอห์ม (Ohm&apos;s Law)
              </div>
              <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                ใช้สูตร <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">V = I × R</code> และกำลังสูญเสีย{" "}
                <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">P = V × I = I² × R</code>{" "}
                ควรเลือกตัวต้านทานที่มีอัตราทนกำลังอย่างน้อย <strong>2 เท่า</strong> ของกำลังที่คำนวณได้ เช่น คำนวณได้ 0.14W ให้ใช้ตัวต้านทานขนาด{" "}
                <strong>1/4W (0.25W)</strong> หรือ <strong>1/2W (0.5W)</strong> เพื่อไม่ให้ร้อนจัดจนไหม้
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── COLOR TABLE ── */}
      {activeLesson === "colors" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
                ตารางรหัสสีมาตรฐาน (IEC 60062)
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                จำค่าตัวเลข (0–9), ตัวคูณ และค่าความคลาดเคลื่อนของแต่ละสีให้แม่นยำ
              </p>
            </div>

            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[11px] font-mono font-bold uppercase tracking-wider">
                    <th className="pb-3 text-left pl-2">สี</th>
                    <th className="pb-3 text-center">ตัวอย่าง</th>
                    <th className="pb-3 text-center">ตัวเลข</th>
                    <th className="pb-3 text-center">ตัวคูณ</th>
                    <th className="pb-3 text-center">คลาดเคลื่อน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                  {COLORS.map((c) => (
                    <tr
                      key={c.key}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="py-2.5 pl-2">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {c.th}
                        </span>
                        <span className="text-zinc-400 text-xs font-mono ml-2">
                          {c.key}
                        </span>
                      </td>
                      <td className="py-2.5 text-center">
                        <span
                          className="inline-block w-7 h-5 rounded-md border border-zinc-300 dark:border-white/15 shadow-xs align-middle"
                          style={{ backgroundColor: c.hex }}
                        />
                      </td>
                      <td className="py-2.5 text-center font-mono font-bold text-zinc-900 dark:text-zinc-100">
                        {c.digit !== null ? (
                          c.digit
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 text-center font-mono font-semibold text-xs text-amber-600 dark:text-amber-400">
                        {c.mult}
                      </td>
                      <td className="py-2.5 text-center font-mono font-semibold text-xs text-emerald-600 dark:text-emerald-400">
                        {c.tol ?? <span className="text-zinc-400">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-4 flex gap-3">
            <AlertCircle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <strong className="text-amber-700 dark:text-amber-300">
                เทคนิคจำลำดับสี 0–9:
              </strong>{" "}
              <span className="font-mono font-semibold">
                B-B-ROY of Great Britain has a Very Good Wife
              </span>{" "}
              (Black=0, Brown=1, Red=2, Orange=3, Yellow=4, Green=5, Blue=6,
              Violet=7, Gray=8, White=9)
            </p>
          </div>
        </div>
      )}

      {/* ── 4-BAND + INTERACTIVE TRY-IT ── */}
      {activeLesson === "4band" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
              การอ่านค่าตัวต้านทาน 4 แถบสี
            </h2>

            <ResistorPreview colors={["brown", "green", "red", "gold"]} />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
              {[
                { num: "แถบ 1", role: "ตัวเลขหลักสิบ", color: "text-amber-600 dark:text-amber-400" },
                { num: "แถบ 2", role: "ตัวเลขหลักหน่วย", color: "text-amber-600 dark:text-amber-400" },
                { num: "แถบ 3", role: "ตัวคูณ (×10ⁿ)", color: "text-indigo-600 dark:text-indigo-400" },
                { num: "แถบ 4", role: "ค่าความผิดพลาด", color: "text-emerald-600 dark:text-emerald-400" },
              ].map((b) => (
                <div
                  key={b.num}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3"
                >
                  <div className={`font-black ${b.color}`}>{b.num}</div>
                  <div className="text-zinc-500 dark:text-zinc-400 mt-1 text-[11px]">
                    {b.role}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/70 p-4 text-center space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                สูตรคำนวณ 4 แถบสี
              </div>
              <div className="font-mono text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-50">
                R = (แถบ 1{" "}
                <span className="text-amber-600 dark:text-amber-400">× 10</span>{" "}
                + แถบ 2){" "}
                <span className="text-indigo-600 dark:text-indigo-400">
                  × ตัวคูณ
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                ตัวอย่าง: น้ำตาล – เขียว – แดง – ทอง
              </p>
              {[
                { step: "1", text: "น้ำตาล = 1 (หลักแรก)" },
                { step: "2", text: "เขียว = 5 (หลักสอง)" },
                { step: "3", text: "แดง = ×100 (ตัวคูณ)" },
                { step: "4", text: "(1×10 + 5) × 100 = 1,500 Ω = 1.5 kΩ" },
                { step: "✓", text: "ทอง = ±5% → ผลลัพธ์: 1.5 kΩ ±5%" },
              ].map((s) => (
                <div key={s.step} className="flex items-start gap-3 text-xs sm:text-sm">
                  <span className="size-6 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <span className="text-zinc-700 dark:text-zinc-300 pt-0.5">
                    {s.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Try-It Sandbox */}
          <div className="rounded-2xl border border-amber-500/30 bg-white dark:bg-zinc-900/60 p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sliders className="size-4 text-amber-500" />
                <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-50">
                  ลองคลิกเปลี่ยนแถบสีด้วยตัวเอง (Interactive Lab)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-base sm:text-lg text-emerald-600 dark:text-emerald-400">
                  {formatOhms(sandboxOhms)} {tolStr}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSandboxBands(["brown", "green", "red", "gold"])}
                  className="h-7 px-2 text-xs text-zinc-500 cursor-pointer"
                  title="รีเซ็ตสี"
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              </div>
            </div>

            <ResistorPreview colors={sandboxBands} />

            {/* Band Slot Selector */}
            <div className="grid grid-cols-4 gap-2">
              {(["แถบ 1", "แถบ 2", "ตัวคูณ", "ผิดพลาด"] as const).map(
                (label, idx) => {
                  const slot = idx as 0 | 1 | 2 | 3;
                  const c = COLORS.find((item) => item.key === sandboxBands[slot]);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setActiveBandSlot(slot)}
                      className={cn(
                        "rounded-xl border p-2 text-center transition-all cursor-pointer",
                        activeBandSlot === slot
                          ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/30"
                          : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 hover:border-zinc-300 dark:hover:border-zinc-700"
                      )}
                    >
                      <div className="text-[10px] font-mono text-zinc-500">
                        {label}
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-bold">
                        <span
                          className="size-3 rounded-full border border-zinc-300 dark:border-white/20 shrink-0"
                          style={{ backgroundColor: c?.hex }}
                        />
                        <span className="truncate">{c?.th}</span>
                      </div>
                    </button>
                  );
                }
              )}
            </div>

            {/* Color Swatches for Selected Slot */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {sandboxPalette.map((c) => {
                const isSelected = sandboxBands[activeBandSlot] === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => {
                      const next = [...sandboxBands] as [
                        string,
                        string,
                        string,
                        string,
                      ];
                      next[activeBandSlot] = c.key;
                      setSandboxBands(next);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all",
                      isSelected
                        ? "border-zinc-950 dark:border-zinc-100 bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 font-bold"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    )}
                  >
                    <span
                      className="size-3 rounded-sm border border-zinc-300 dark:border-white/20 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.th}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── 5-BAND ── */}
      {activeLesson === "5band" && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
          <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
            การอ่านค่าตัวต้านทาน 5 แถบสี (Precision)
          </h2>

          <ResistorPreview
            colors={["red", "purple", "black", "brown", "gold"]}
          />

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
            {[
              { num: "แถบ 1", role: "หลักร้อย", color: "text-amber-600 dark:text-amber-400" },
              { num: "แถบ 2", role: "หลักสิบ", color: "text-amber-600 dark:text-amber-400" },
              { num: "แถบ 3", role: "หลักหน่วย", color: "text-amber-600 dark:text-amber-400" },
              { num: "แถบ 4", role: "ตัวคูณ", color: "text-indigo-600 dark:text-indigo-400" },
              { num: "แถบ 5", role: "ผิดพลาด", color: "text-emerald-600 dark:text-emerald-400" },
            ].map((b) => (
              <div
                key={b.num}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-2.5"
              >
                <div className={`font-black text-[11px] ${b.color}`}>
                  {b.num}
                </div>
                <div className="text-zinc-500 dark:text-zinc-400 mt-0.5 text-[11px]">
                  {b.role}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/70 p-4 text-center space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              สูตรคำนวณ 5 แถบสี
            </div>
            <div className="font-mono text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-50">
              R = (แถบ 1{" "}
              <span className="text-amber-600 dark:text-amber-400">× 100</span>{" "}
              + แถบ 2{" "}
              <span className="text-amber-600 dark:text-amber-400">× 10</span>{" "}
              + แถบ 3){" "}
              <span className="text-indigo-600 dark:text-indigo-400">
                × ตัวคูณ
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              ข้อแตกต่างจากระบบ 4 แถบสี
            </p>
            {[
              "มีตัวเลขหลักที่ 3 เพิ่มขึ้น จึงระบุค่าความต้านทานได้ละเอียดกว่า (เช่น 2.75 kΩ)",
              "นิยมใช้ในวงจรวัดสัญญาณหรือวงจรที่ต้องการความแม่นยำสูง (Precision Resistor)",
              "แถบค่าความคลาดเคลื่อนอาจเป็น ±1% (น้ำตาล), ±2% (แดง) หรือ ±5% (ทอง)",
              "แถบสีฝั่งตัวเลข 4 แถบแรกจะเรียงชิดกัน ส่วนแถบสุดท้ายจะเว้นระยะห่างเล็กน้อย",
            ].map((t) => (
              <div
                key={t}
                className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300"
              >
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{t}</span>
              </div>
            ))}
          </div>

          {/* Interactive 5-Band Sandbox */}
          <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                  <Sliders className="size-4 text-emerald-500" />
                  <span>ทดลองผสมสี 5 แถบสีด้วยตนเอง</span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  กดเลือกตำแหน่งแถบ 1–5 แล้วจิ้มสีเพื่อดูการคำนวณแบบเรียลไทม์
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSandbox5Bands(["red", "purple", "black", "brown", "gold"]);
                  setActive5Slot(0);
                }}
                className="h-8 px-2.5 rounded-lg text-xs gap-1 cursor-pointer"
              >
                <RotateCcw className="size-3" />
                <span>รีเซ็ต</span>
              </Button>
            </div>

            <ResistorPreview colors={sandbox5Bands} showBandLabels />

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="font-mono text-xs text-zinc-600 dark:text-zinc-300">
                ({d51}
                {d52}
                {d53}) × {mult5Val} ={" "}
                <strong className="text-base text-emerald-600 dark:text-emerald-400">
                  {formatOhms(sandbox5Ohms)} {tol5Str}
                </strong>
              </div>
              <div className="font-mono text-[11px] text-zinc-500">
                ช่วงค่าจริง: {formatOhms(sandbox5Ohms * (1 - tol5Pct / 100))} –{" "}
                {formatOhms(sandbox5Ohms * (1 + tol5Pct / 100))}
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {["แถบ 1", "แถบ 2", "แถบ 3", "ตัวคูณ", "ผิดพลาด"].map(
                (label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActive5Slot(idx as 0 | 1 | 2 | 3 | 4)}
                    className={cn(
                      "rounded-xl border py-2 px-1 text-[11px] font-bold cursor-pointer transition-all",
                      active5Slot === idx
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500"
                    )}
                  >
                    {label}
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {sandbox5Palette.map((c) => {
                const picked = sandbox5Bands[active5Slot] === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => {
                      const next = [...sandbox5Bands] as [
                        string,
                        string,
                        string,
                        string,
                        string,
                      ];
                      next[active5Slot] = c.key;
                      setSandbox5Bands(next);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-all",
                      picked
                        ? "border-emerald-500 bg-emerald-500/15 text-zinc-950 dark:text-zinc-50"
                        : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-700 dark:text-zinc-300"
                    )}
                  >
                    <span
                      className="size-3.5 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="truncate">{c.th}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── CIRCUITS: SERIES, PARALLEL & LED ── */}
      {activeLesson === "circuits" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
                การต่อตัวต้านทานแบบอนุกรม–ขนาน และการใช้งานจริง
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                เมื่อต้องการค่าความต้านทานที่ไม่มีขายในท้องตลาด หรือต้องการแบ่งแรงดัน/จำกัดกระแส LED
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.05] p-5 space-y-3">
                <div className="text-xs font-mono font-bold uppercase text-sky-600 dark:text-sky-400">
                  1. การต่อแบบอนุกรม (Series)
                </div>
                <div className="font-mono text-base font-black text-zinc-950 dark:text-zinc-50">
                  Rรวม = R₁ + R₂ + R₃ + ...
                </div>
                <ul className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>ค่าความต้านทานรวมจะ<strong>เพิ่มขึ้น</strong>เสมอ</li>
                  <li>กระแสไฟฟ้า (I) ที่ไหลผ่านทุกตัวมีค่า<strong>เท่ากัน</strong></li>
                  <li>ตัวอย่าง: นำ 1 kΩ ต่ออนุกรมกับ 470 Ω จะได้ <strong>1.47 kΩ</strong></li>
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] p-5 space-y-3">
                <div className="text-xs font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">
                  2. การต่อแบบขนาน (Parallel)
                </div>
                <div className="font-mono text-base font-black text-zinc-950 dark:text-zinc-50">
                  Rรวม = (R₁ × R₂) / (R₁ + R₂)
                </div>
                <ul className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>ค่าความต้านทานรวมจะ<strong>น้อยกว่าตัวที่ค่าน้อยที่สุด</strong>เสมอ</li>
                  <li>แรงดันตกคร่อม (V) ทุกตัวมีค่า<strong>เท่ากัน</strong></li>
                  <li>สูตรลัด: หากค่าเท่ากัน n ตัว → <strong>Rรวม = R / n</strong> (เช่น 1 kΩ ขนาน 2 ตัว = 500 Ω)</li>
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-5 space-y-3">
              <div className="text-sm font-bold text-amber-700 dark:text-amber-400">
                3. ตัวอย่างจริง: การหาตัวต้านทานต่ออนุกรมหลอด LED (แหล่งจ่าย 9V)
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                หลอด LED สีแดงมีแรงดันตกคร่อม Vf = 2V และต้องการกระแสปลอดภัย If = 20 mA (0.02 A) หากต่อตรงกับถ่าน 9V หลอดจะไหม้ทันที ต้องคำนวณ R ด้วยสูตร:
              </p>
              <div className="rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5 font-mono text-xs sm:text-sm text-zinc-900 dark:text-zinc-100">
                R = (Vs − Vf) / If = (9 − 2) / 0.02 = <strong>350 Ω</strong> → เลือกค่ามาตรฐาน E24 ที่สูงกว่าคือ{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">360 Ω</strong> หรือ{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">390 Ω</strong>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href="/tools">
                  <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer">
                    <Calculator className="size-3.5 text-indigo-500" />
                    <span>เปิดเครื่องมือคำนวณ (/tools)</span>
                  </Button>
                </Link>
                <Link href="/playground">
                  <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer">
                    <Cpu className="size-3.5 text-amber-500" />
                    <span>ลองต่อวงจร LED จริง (/playground)</span>
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── STANDARD E12/E24 & COMMON PITFALLS ── */}
      {activeLesson === "standard" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-5 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
                ค่ามาตรฐาน E12 / E24 และข้อผิดพลาดที่พบบ่อยหน้างาน
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                โรงงานไม่ได้ผลิตตัวต้านทานทุกค่า แต่ผลิตตามอนุกรมมาตรฐาน IEC (เช่น E12 และ E24) เพื่อให้ครอบคลุมช่วง ±5% / ±10%
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                ตัวเลขหลักมาตรฐาน E12 ที่พบบ่อยที่สุดในห้องปฏิบัติการ (คูณ 10ⁿ ได้ทุกช่วง)
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {["10", "12", "15", "18", "22", "27", "33", "39", "47", "56", "68", "82"].map(
                  (num) => (
                    <div
                      key={num}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 py-2.5 text-center font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100"
                    >
                      {num}
                    </div>
                  )
                )}
              </div>
              <p className="text-[11px] text-zinc-500">
                ตัวอย่างจากเลข 47: 4.7 Ω · 47 Ω · 470 Ω · 4.7 kΩ · 47 kΩ · 470 kΩ · 4.7 MΩ
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="size-4" />
                <span>4 ข้อผิดพลาดที่ผู้เรียนมักพลาดบ่อยที่สุด</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                {[
                  {
                    t: "1. อ่านกลับด้าน (เริ่มจากแถบทอง/เงิน)",
                    d: "แถบความคลาดเคลื่อน (ทอง/เงิน) ต้องอยู่ด้านขวาเสมอ และมักมีช่องว่างห่างจากแถบอื่นชัดเจน",
                  },
                  {
                    t: "2. ลืมว่าสีดำในแถบตัวคูณคือ ×1 (ไม่ใช่ ×0)",
                    d: "ส้ม-ขาว-ดำ-ทอง = 39 × 1 = 39 Ω (ไม่ใช่ 390 Ω และไม่ใช่ 0 Ω)",
                  },
                  {
                    t: "3. สับสนสีส้ม–เหลือง–ทอง และ น้ำตาล–แดง",
                    d: "ใต้แสงไฟห้องแลป สีบนบอดี้สีเบจอาจดูคล้ายกัน หากไม่แน่ใจควรใช้มัลติมิเตอร์ย่าน Ω วัดยืนยันเสมอ",
                  },
                  {
                    t: "4. ตัวคูณสีทอง (×0.1) และสีเงิน (×0.01)",
                    d: "เมื่อสีทองหรือเงินอยู่ที่แถบที่ 3 (4 แถบสี) คือการหาร 10 หรือหาร 100 สำหรับค่าต่ำกว่า 10 Ω",
                  },
                ].map((p) => (
                  <div
                    key={p.t}
                    className="rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-3.5 space-y-1"
                  >
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {p.t}
                    </div>
                    <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {p.d}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── EXAMPLES ── */}
      {activeLesson === "examples" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-5 sm:p-7 space-y-6 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-zinc-950 dark:text-zinc-50">
                ตัวอย่างการอ่านค่าจริง
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                เปรียบเทียบการอ่านค่าตัวต้านทานทั้งแบบ 4 แถบสี และ 5 แถบสี
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                ระบบ 4 แถบสี (Standard)
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {EXAMPLES_4.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-4 space-y-3"
                  >
                    <ResistorPreview colors={ex.bands} />
                    <div className="flex items-end justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                          {ex.label}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                          {ex.calc}
                        </div>
                      </div>
                      <span className="font-mono font-black text-sm text-amber-600 dark:text-amber-400 shrink-0">
                        {ex.answer}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                ระบบ 5 แถบสี (Precision)
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {EXAMPLES_5.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-4 space-y-3"
                  >
                    <ResistorPreview colors={ex.bands} />
                    <div className="flex items-end justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                          {ex.label}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                          {ex.calc}
                        </div>
                      </div>
                      <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400 shrink-0">
                        {ex.answer}
                      </span>
                    </div>
                  </div>
                ))}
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
              ทดสอบความเข้าใจท้ายบทเรียน
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              อ่านค่ารหัสสีจากตัวต้านทานจริงแล้วเลือกคำตอบที่ถูกต้อง
            </p>
          </div>

          <div className="space-y-7">
            {QUIZ.map((q, qi) => (
              <div
                key={qi}
                className="space-y-3.5 pb-6 border-b border-zinc-200 dark:border-zinc-800 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-zinc-500 uppercase">
                    คำถามข้อที่ {qi + 1} / {QUIZ.length}
                  </span>
                  <span className="text-zinc-400">
                    {q.bands.length}-BAND RESISTOR
                  </span>
                </div>

                <ResistorPreview colors={q.bands} showBandLabels />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                        "bg-amber-500/15 border-amber-500/50 text-amber-800 dark:text-amber-300 font-bold ring-1 ring-amber-500/20";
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
            ))}
          </div>

          {!quizSubmitted ? (
            <Button
              type="button"
              onClick={() => setQuizSubmitted(true)}
              disabled={Object.keys(quizAnswers).length < QUIZ.length}
              className="w-full h-11 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-sm cursor-pointer"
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
                  ? "เยี่ยมมาก! คุณเข้าใจการอ่านรหัสสีตัวต้านทานแล้ว พร้อมไปลองโหมด Quiz จริงได้เลย"
                  : score >= 2
                  ? "ทำได้ดีมาก! ลองทบทวนข้อที่พลาดและลองใหม่อีกครั้ง"
                  : "ลองกลับไปทบทวนตารางสีและสูตรคำนวณก่อนนะครับ"}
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
