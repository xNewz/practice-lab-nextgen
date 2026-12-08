"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { submitBugReportAction } from "@/app/actions/bugReport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  Bug,
  CheckCircle2,
  Loader2,
  Monitor,
  RotateCcw,
  Send,
} from "lucide-react";

const CATEGORY_OPTIONS = [
  "ตรวจคำตอบ / คะแนน",
  "หน้าจอ / UI แสดงผล",
  "ห้องต่อวงจร Playground",
  "ห้องเรียน / โหมดสอบ",
  "เข้าสู่ระบบ / บัญชี",
  "เครื่องมือคำนวณ / บทเรียน",
  "อื่นๆ",
];

const SEVERITY_OPTIONS = [
  {
    id: "LOW",
    label: "ต่ำ",
    desc: "เล็กน้อย / ข้อเสนอแนะ",
    activeClass: "border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  {
    id: "MEDIUM",
    label: "ปานกลาง",
    desc: "ใช้งานได้แต่สะดุด",
    activeClass:
      "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  {
    id: "HIGH",
    label: "สูง",
    desc: "กระทบฟีเจอร์หลัก",
    activeClass:
      "border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300",
  },
  {
    id: "CRITICAL",
    label: "เร่งด่วน",
    desc: "ระบบพัง / ตรวจผิด",
    activeClass:
      "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
] as const;

interface BugReportFormProps {
  defaultName?: string;
  defaultEmail?: string;
}

export default function BugReportForm({
  defaultName = "",
  defaultEmail = "",
}: BugReportFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reportCode, setReportCode] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [severity, setSeverity] = useState<string>("MEDIUM");
  const [pageUrl, setPageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [reporterName, setReporterName] = useState(defaultName);
  const [reporterEmail, setReporterEmail] = useState(defaultEmail);
  const [deviceInfo, setDeviceInfo] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ua = navigator.userAgent;
    let browser = "Browser";
    if (ua.includes("Edg")) browser = "Edge";
    else if (ua.includes("Chrome")) browser = "Chrome";
    else if (ua.includes("Safari")) browser = "Safari";
    else if (ua.includes("Firefox")) browser = "Firefox";
    setDeviceInfo(`${browser} • ${width}×${height}`);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("category", category);
    formData.set("severity", severity);
    formData.set("pageUrl", pageUrl);
    formData.set("description", description);
    formData.set("expectedBehavior", expectedBehavior);
    formData.set("reporterName", reporterName);
    formData.set("reporterEmail", reporterEmail);
    formData.set("deviceInfo", deviceInfo);

    startTransition(async () => {
      const res = await submitBugReportAction(formData);
      if (res.success && res.reportCode) {
        setReportCode(res.reportCode);
        setTitle("");
        setDescription("");
        setExpectedBehavior("");
      } else {
        setError(res.error || "ไม่สามารถส่งรายงานได้ กรุณาลองใหม่อีกครั้ง");
      }
    });
  };

  if (reportCode) {
    return (
      <div className="py-8 text-center space-y-5">
        <div className="size-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 flex items-center justify-center mx-auto">
          <CheckCircle2 className="size-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-zinc-50">
            รับเรื่องแจ้งปัญหาเรียบร้อยแล้ว
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            ขอบคุณที่ช่วยแจ้งปัญหา ทีมผู้ดูแลระบบได้รับข้อมูลแล้วและจะเร่งตรวจสอบแก้ไขให้โดยเร็วที่สุด
          </p>
          <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-2 text-xs">
            <span className="text-zinc-500">รหัสอ้างอิง:</span>
            <span className="font-mono font-bold text-zinc-950 dark:text-zinc-50">
              {reportCode}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setReportCode(null)}
            className="h-10 px-5 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            <span>แจ้งปัญหาเพิ่มเติม</span>
          </Button>
          <Link href="/">
            <Button
              type="button"
              className="h-10 px-6 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
            >
              กลับหน้าหลัก
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Title */}
      <div className="space-y-1.5">
        <Label
          htmlFor="bug-title"
          className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
        >
          หัวข้อปัญหา / บั๊กที่พบ <span className="text-rose-500">*</span>
        </Label>
        <Input
          id="bug-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="เช่น ตอบค่าตัวต้านทานหน่วย MΩ แล้วระบบตรวจผิด หรือปุ่มล้นจอบนมือถือ"
          required
          maxLength={160}
          className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm"
        />
      </div>

      {/* Category & Page URL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label
            htmlFor="bug-category"
            className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            หมวดหมู่ปัญหา
          </Label>
          <select
            id="bug-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 cursor-pointer"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="bug-page"
            className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            หน้า / URL ที่พบปัญหา
          </Label>
          <Input
            id="bug-page"
            value={pageUrl}
            onChange={(e) => setPageUrl(e.target.value)}
            placeholder="เช่น /quiz, /playground, /classroom"
            maxLength={200}
            className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
          />
        </div>
      </div>

      {/* Severity Selector */}
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          ระดับความรุนแรง
        </Label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SEVERITY_OPTIONS.map((opt) => {
            const active = severity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSeverity(opt.id)}
                className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                  active
                    ? opt.activeClass
                    : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="text-xs font-bold">{opt.label}</div>
                <div className="text-[10px] opacity-80 leading-snug mt-0.5">
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label
          htmlFor="bug-desc"
          className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
        >
          รายละเอียดปัญหา &amp; ขั้นตอนที่ทำให้เกิดบั๊ก{" "}
          <span className="text-rose-500">*</span>
        </Label>
        <textarea
          id="bug-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={4}
          maxLength={2000}
          placeholder="อธิบายว่ากดอะไรบ้าง เกิดอะไรขึ้น หรือมีข้อความ error อะไรแสดงขึ้นมา..."
          className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-rose-500/35 resize-none"
        />
      </div>

      {/* Expected behavior (optional) */}
      <div className="space-y-1.5">
        <Label
          htmlFor="bug-expected"
          className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
        >
          สิ่งที่คาดหวังให้ระบบทำงาน (ไม่บังคับ)
        </Label>
        <Input
          id="bug-expected"
          value={expectedBehavior}
          onChange={(e) => setExpectedBehavior(e.target.value)}
          placeholder="เช่น ควรตรวจว่าถูกต้องและแสดงปุ่มพอดีกับหน้าจอ"
          maxLength={300}
          className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm"
        />
      </div>

      {/* Reporter Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
        <div className="space-y-1.5">
          <Label
            htmlFor="bug-name"
            className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            ชื่อผู้แจ้ง
          </Label>
          <Input
            id="bug-name"
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            placeholder="ชื่อของคุณ (ไม่บังคับ)"
            maxLength={100}
            className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="bug-email"
            className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            อีเมลติดต่อกลับ (ถ้าต้องการให้แจ้งผล)
          </Label>
          <Input
            id="bug-email"
            type="email"
            value={reporterEmail}
            onChange={(e) => setReporterEmail(e.target.value)}
            placeholder="you@example.com"
            maxLength={150}
            className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm"
          />
        </div>
      </div>

      {/* Auto-captured Device Info + Submit */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 font-mono">
          <Monitor className="size-3.5 shrink-0" />
          <span>ข้อมูลอุปกรณ์: {deviceInfo || "กำลังตรวจจับ..."}</span>
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="h-11 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm gap-2 cursor-pointer shadow-sm"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>กำลังส่งรายงาน...</span>
            </>
          ) : (
            <>
              <Send className="size-4" />
              <span>ส่งรายงานปัญหา</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
