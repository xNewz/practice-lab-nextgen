"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CookieSettingsTrigger } from "@/components/CookieConsent";
import { TeacherRequestTrigger } from "@/components/TeacherRequestModal";
import ResistorPreview from "@/components/ResistorPreview";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Gauge,
  GraduationCap,
  Layers,
  Lock,
  Radio,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

const WORKFLOW_STEPS = [
  {
    step: "01",
    tag: "Learn & Practice",
    title: "ปูพื้นฐานและฝึกอ่านค่า",
    desc: "ศึกษาหลักการอ่านแถบสีตัวต้านทาน 4–5 แถบ และสเกลมัลติมิเตอร์แบบเข็มทั้งย่าน V, mA และ Ω พร้อมฝึกซ้อมไม่จำกัดรอบ",
  },
  {
    step: "02",
    tag: "Classroom & Quiz",
    title: "เข้าห้องเรียนด้วยรหัส 6 หลัก",
    desc: "ผู้เรียนเข้าร่วมห้องเรียนเพื่อทำแบบฝึกหัดที่ระบบสุ่มโจทย์เฉพาะบุคคล พร้อมตรวจคำตอบและบันทึก EXP อัตโนมัติ",
  },
  {
    step: "03",
    tag: "Exam & Analytics",
    title: "คุมสอบสดและส่งออกคะแนน",
    desc: "เปิด Exam Mode บังคับเต็มจอและติดตามการสอบแบบ Real-time ผ่าน Live Monitor พร้อมส่งออกผลคะแนนเป็น Excel / CSV",
  },
];

export default function HomePage() {
  const [showcaseTab, setShowcaseTab] = useState<"teacher" | "student">("teacher");

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* ───── Hero Section with Product Showcase ───── */}
      <section className="relative border-b border-zinc-200 dark:border-zinc-800/80 bg-[linear-gradient(to_right,rgba(113,113,122,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(113,113,122,0.08)_1px,transparent_1px)] bg-[size:32px_32px]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2.5 sm:px-3 py-1 rounded-md">
                <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span>IEC 60062 · Analog Meter · Classroom</span>
              </div>

              <h1 className="text-[28px] sm:text-4xl lg:text-[44px] font-black tracking-tight leading-[1.2] sm:leading-[1.15] text-zinc-950 dark:text-zinc-50">
                ฝึกอ่านค่าตัวต้านทาน
                <br />
                และมัลติมิเตอร์แบบเข็ม
                <span className="block text-amber-600 dark:text-amber-400 mt-1 sm:mt-1.5">
                  พร้อมห้องเรียนคุมสอบสด
                </span>
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
                แพลตฟอร์มฝึกปฏิบัติงานอิเล็กทรอนิกส์พื้นฐานสำหรับนักเรียนและผู้สอน
                ครอบคลุมการถอดรหัสสี 4–5 แถบ การอ่านสเกล DCV/ACV/DCmA/Ω
                การตรวจให้คะแนนอัตโนมัติ และระบบติดตามการสอบแบบ Real-time
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-1">
                <Link href="/register" className="w-full sm:w-auto">
                  <Button className="w-full sm:w-auto h-11 px-6 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-bold text-sm rounded-xl gap-2 cursor-pointer">
                    <span>เริ่มต้นใช้งานฟรี</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
                <Link href="/quiz" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto h-11 px-5 bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-semibold text-sm rounded-xl cursor-pointer"
                  >
                    ลองทำแบบฝึกหัดทันที
                  </Button>
                </Link>
                <TeacherRequestTrigger
                  variant="outline"
                  className="w-full sm:w-auto h-11 px-5 bg-indigo-500/10 hover:bg-indigo-500/15 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 border-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-semibold text-sm rounded-xl gap-2 cursor-pointer"
                >
                  <GraduationCap className="size-4" />
                  <span>ขอเปิดสิทธิ์ผู้สอน</span>
                </TeacherRequestTrigger>
              </div>

              {/* Direct Quick Links */}
              <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                <Link
                  href="/learn"
                  className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium transition-colors"
                >
                  <BookOpen className="size-3.5 text-amber-500" />
                  <span>บทเรียนตัวต้านทาน</span>
                </Link>
                <Link
                  href="/learn/multimeter"
                  className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium transition-colors"
                >
                  <Gauge className="size-3.5 text-emerald-500" />
                  <span>บทเรียนมัลติมิเตอร์</span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium transition-colors"
                >
                  <GraduationCap className="size-3.5 text-zinc-400" />
                  <span>เข้าสู่ห้องเรียน</span>
                </Link>
              </div>
            </div>

            {/* Right Product Showcase Mockup: Classroom & Live Exam Monitor */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden">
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
                      type="button"
                      onClick={() => setShowcaseTab("teacher")}
                      className={`px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        showcaseTab === "teacher"
                          ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                          : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                      }`}
                    >
                      Live Exam Monitor
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowcaseTab("student")}
                      className={`px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        showcaseTab === "student"
                          ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                          : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                      }`}
                    >
                      มุมมองห้องเรียน
                    </button>
                  </div>
                </div>

                {showcaseTab === "teacher" ? (
                  <div className="p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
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
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5 sm:p-3 bg-zinc-50/40 dark:bg-zinc-950/40">
                        <div className="text-[10px] text-zinc-500 font-semibold leading-tight">
                          ส่งคำตอบแล้ว
                        </div>
                        <div className="text-base sm:text-lg font-black font-mono text-zinc-900 dark:text-zinc-100 mt-1">
                          24 <span className="text-[11px] sm:text-xs font-normal text-zinc-500">/ 28</span>
                        </div>
                      </div>
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5 sm:p-3 bg-zinc-50/40 dark:bg-zinc-950/40">
                        <div className="text-[10px] text-zinc-500 font-semibold leading-tight">
                          คะแนนเฉลี่ย
                        </div>
                        <div className="text-base sm:text-lg font-black font-mono text-emerald-500 mt-1">
                          8.6 <span className="text-[11px] sm:text-xs font-normal text-zinc-500">/ 10</span>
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
                        <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                              <AlertTriangle className="size-3.5 text-red-500" />
                              นร. กฤติน ว.
                            </span>
                            <span className="text-[10px] font-mono text-zinc-500">14:08:12</span>
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            ตรวจพบการสลับแท็บ (TAB_SWITCH)
                          </div>
                          <div className="pt-0.5">
                            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                              ส่งคำเตือนทันที
                            </span>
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
                        ].map((s) => (
                          <div
                            key={s.name}
                            className="flex items-center justify-between rounded-lg border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40 px-2.5 py-1.5 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                                {s.name}
                              </div>
                              <div className="text-[10px] font-mono text-zinc-500">
                                {s.time}
                              </div>
                            </div>
                            <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              {s.score}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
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
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                        <Award className="size-3.5" />
                        +100 EXP
                      </span>
                    </div>

                    {/* Real Resistor Question Preview */}
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 sm:p-4 space-y-3 bg-zinc-50/40 dark:bg-zinc-950/40">
                      <ResistorPreview colors={["red", "purple", "orange", "gold"]} />
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {["2.7 kΩ ±5%", "27 kΩ ±5%", "270 kΩ ±5%", "27 kΩ ±10%"].map(
                          (choice, idx) => (
                            <div
                              key={choice}
                              className={`px-2.5 sm:px-3 py-2 rounded-lg border text-[11px] sm:text-xs font-mono font-semibold flex items-center justify-between ${
                                idx === 1
                                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                              }`}
                            >
                              <span>{choice}</span>
                              {idx === 1 && <CheckCircle2 className="size-3.5 shrink-0" />}
                            </div>
                          )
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
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───── 3-Step Workflow Strip ───── */}
      <section className="border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/40 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Workflow · From Practice to Assessment
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
              ขั้นตอนการใช้งานตั้งแต่ฝึกฝนจนถึงการประเมินผล
            </h2>
          </div>

          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 overflow-hidden">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="p-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    STEP {item.step}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {item.tag}
                  </span>
                </div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 pt-1">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───── Two Purpose-Built Tracks: Learner & Classroom ───── */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="max-w-2xl">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Built for Engineering Education
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
              ออกแบบมาสำหรับทั้งการฝึกฝนด้วยตนเอง และการจัดการเรียนการสอนจริง
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Track 1: Learners */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold">
                  <Layers className="size-3.5" />
                  <span>โหมดเรียนรู้และฝึกซ้อม</span>
                </div>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                  ฝึกอ่านค่าและทดสอบความเข้าใจแบบ Interactive
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  รองรับตั้งแต่ผู้เริ่มต้นจนถึงระดับปวช./ปวส./วิศวกรรมศาสตร์
                  พร้อมเครื่องคำนวณและแบบฝึกหัดสุ่มโจทย์ไม่ซ้ำกัน
                </p>
                <ul className="space-y-2.5 pt-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {[
                    "ตัวต้านทาน 4 แถบสี และ 5 แถบสี พร้อมคำนวณช่วงค่าความคลาดเคลื่อน",
                    "หน้าปัดมัลติมิเตอร์แบบเข็ม ครบทั้งย่าน DCV, ACV, DCmA และ Ω",
                    "โหมด Quiz จับเวลา + ระบบสะสม EXP และ Badges ในห้องเรียน",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <Link href="/learn">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    เปิดบทเรียนตัวต้านทาน
                  </Button>
                </Link>
                <Link href="/learn/multimeter">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    เปิดบทเรียนมัลติมิเตอร์
                  </Button>
                </Link>
              </div>
            </div>

            {/* Track 2: Classroom & Exam */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                  <ShieldCheck className="size-3.5" />
                  <span>ระบบห้องเรียนและโหมดคุมสอบ</span>
                </div>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                  มอบหมายงาน ตรวจคะแนนอัตโนมัติ และคุมสอบแบบ Real-time
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  ผู้สอนสามารถสร้างห้องเรียนด้วยรหัส 6 หลัก กำหนดเวลาส่ง
                  ตรวจคำตอบอัตโนมัติ และเฝ้าดูการสอบได้ทันที
                </p>
                <ul className="space-y-2.5 pt-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {[
                    "สุ่มโจทย์เฉพาะบุคคลด้วย Seeded Generator ป้องกันการลอกคำตอบ",
                    "Exam Mode บังคับ Fullscreen, ตรวจจับการสลับแท็บ และส่งคำเตือนสด",
                    "ส่งออกรายงานคะแนนเป็น Excel / CSV และแจ้งเตือนงานใหม่ทางอีเมล",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <Link href="/register">
                  <Button
                    size="sm"
                    className="h-9 px-4 rounded-lg text-xs font-bold bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 cursor-pointer"
                  >
                    สร้างบัญชีผู้เรียน
                  </Button>
                </Link>
                <Link href="/login">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    เข้าสู่ระบบห้องเรียน
                  </Button>
                </Link>
                <TeacherRequestTrigger
                  variant="outline"
                  size="sm"
                  className="h-9 px-4 rounded-lg text-xs font-semibold border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                >
                  <GraduationCap className="size-3.5 mr-1.5" />
                  ขอเปิดสิทธิ์ผู้สอน
                </TeacherRequestTrigger>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───── Instrument Ready CTA Panel ───── */}
      <section className="px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
        <div className="max-w-6xl mx-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden shadow-lg dark:shadow-2xl">
          {/* Tactile Resistor Color-Band Top Trim */}
          <div className="grid grid-cols-5 h-1.5 w-full">
            <div className="bg-[#7B3F00]" />
            <div className="bg-[#D32F2F]" />
            <div className="bg-[#EF6C00]" />
            <div className="bg-[#2E7D32]" />
            <div className="bg-[#D4AF37]" />
          </div>

          <div className="relative bg-[linear-gradient(to_right,rgba(113,113,122,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(113,113,122,0.08)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:28px_28px] p-5 sm:p-10 lg:p-12">
            <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[10px] sm:text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse shrink-0" />
                  <span>LAB STATUS: ONLINE · FREE FOR CLASSROOMS</span>
                </div>
                <h2 className="text-xl sm:text-3xl font-black tracking-tight text-zinc-950 dark:text-white leading-snug">
                  พร้อมเริ่มฝึกอ่านค่าหรือเปิดห้องเรียนแล้วหรือยัง?
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
                  เข้าถึงบทเรียนรหัสสีตัวต้านทาน มัลติมิเตอร์แบบเข็ม และระบบห้องเรียนคุมสอบสดได้ทันที
                  รองรับทั้งการสมัครด้วยอีเมลและบัญชี Google
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-2">
                  <Link href="/register" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-auto h-11 px-6 bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-sm rounded-xl gap-2 cursor-pointer">
                      <span>สมัครสมาชิกฟรี</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </Link>
                  <Link href="/quiz" className="w-full sm:w-auto">
                    <Button
                      variant="outline"
                      className="w-full sm:w-auto h-11 px-5 bg-white dark:bg-zinc-900/80 border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold rounded-xl cursor-pointer"
                    >
                      ทดลองทำ Quiz
                    </Button>
                  </Link>
                  <TeacherRequestTrigger
                    variant="outline"
                    className="w-full sm:w-auto h-11 px-5 bg-indigo-500/10 hover:bg-indigo-500/15 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-sm font-semibold rounded-xl gap-2 cursor-pointer"
                  >
                    <GraduationCap className="size-4" />
                    <span>ขอเปิดสิทธิ์ผู้สอน</span>
                  </TeacherRequestTrigger>
                </div>
              </div>

              {/* Spec Summary Panel */}
              <div className="lg:col-span-5">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-[11px] sm:text-xs">
                  <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">RESISTOR MODES</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400 text-right">4-BAND / 5-BAND</span>
                  </div>
                  <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">METER SCALES</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-right">DCV · ACV · DCmA · Ω</span>
                  </div>
                  <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">ACCESS & AUTH</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100 text-right">GOOGLE / EMAIL · FREE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───── Footer ───── */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800/80 py-8 px-4 sm:px-6 lg:px-8 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-amber-500/10 border border-amber-500/20">
              <Zap className="size-3.5 text-amber-500" />
            </div>
            <span className="font-bold text-zinc-800 dark:text-zinc-200">
              Practice-Lab
            </span>
            <span className="hidden sm:inline text-zinc-400 dark:text-zinc-600">
              · Resistor & Multimeter Learning Platform
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors">
              นโยบายความเป็นส่วนตัว (PDPA)
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">•</span>
            <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors">
              ข้อกำหนดการใช้งาน
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">•</span>
            <CookieSettingsTrigger className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline transition-colors cursor-pointer" />
          </div>
        </div>
      </footer>
    </div>
  );
}
