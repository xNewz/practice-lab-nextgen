import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";
import TeacherRequestForm from "@/components/TeacherRequestForm";
import CopyPageLinkButton from "./CopyPageLinkButton";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "แบบฟอร์มขอเปิดสิทธิ์ผู้สอน (Teacher Access)",
  description:
    "ยื่นคำขอเปิดสิทธิ์บัญชีผู้สอน Practice-Lab ฟรี เพื่อสร้างห้องเรียน มอบหมายแบบฝึกหัดตัวต้านทานและมัลติมิเตอร์ เปิดโหมดคุมสอบสด Real-time และส่งออกรายงานคะแนน Excel / CSV",
  alternates: { canonical: "/teacher-request" },
  openGraph: {
    title: "แบบฟอร์มขอเปิดสิทธิ์ผู้สอน (Teacher Access) | Practice-Lab",
    description:
      "กรอกข้อมูลการสอนเพื่อยืนยันตัวตนและเปิดสิทธิ์สร้างห้องเรียน・คุมสอบสดฟรีบน Practice-Lab",
    url: "/teacher-request",
  },
};

export const dynamic = "force-dynamic";

export default async function TeacherRequestPage() {
  const user = await getCurrentUser();

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
      <ElectronicsBackdrop variant="hero" />

      <div className="relative z-10 max-w-3xl mx-auto space-y-6">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>กลับหน้าหลัก</span>
          </Link>

          <CopyPageLinkButton />
        </div>

        {/* Hero Header Card */}
        <div className="relative overflow-hidden rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md shadow-xl">
          <ElectronicsBackdrop variant="card" />

          <div className="relative z-10 p-5 sm:p-8 space-y-5">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="size-12 sm:size-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <GraduationCap className="size-6 sm:size-7" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                  Teacher Access • ใช้งานฟรีสำหรับผู้สอน
                </span>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                  แบบฟอร์มขอเปิดสิทธิ์ผู้สอน
                </h1>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                  กรอกข้อมูลสถานศึกษาและรายวิชาที่สอนเพื่อยืนยันตัวตน
                  ผู้ดูแลระบบจะตรวจสอบและเปิดสิทธิ์ผู้สอนให้ทางอีเมลโดยเร็วที่สุด
                </p>
              </div>
            </div>

            {/* Key Benefits Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-zinc-200/80 dark:border-zinc-800/80">
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 px-3.5 py-2.5 flex items-center gap-2.5">
                <ClipboardCheck className="size-4 text-amber-500 shrink-0" />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  สร้างห้องเรียน &amp; สั่งงานไม่จำกัด
                </span>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 px-3.5 py-2.5 flex items-center gap-2.5">
                <ShieldCheck className="size-4 text-emerald-500 shrink-0" />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  โหมดคุมสอบสด Live Monitor
                </span>
              </div>
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 px-3.5 py-2.5 flex items-center gap-2.5">
                <FileSpreadsheet className="size-4 text-indigo-500 shrink-0" />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  ส่งออกคะแนน Excel / CSV
                </span>
              </div>
            </div>

            {user?.role === "TEACHER" && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center justify-between gap-3 text-xs text-emerald-700 dark:text-emerald-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>
                    บัญชีของคุณ (<strong>{user.email}</strong>)
                    มีสิทธิ์ผู้สอนอยู่แล้ว สามารถจัดการห้องเรียนได้ทันที
                  </span>
                </div>
                <Link
                  href="/classroom"
                  className="font-bold underline underline-offset-2 shrink-0"
                >
                  ไปห้องเรียน →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Form Card */}
        <div className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-xl p-5 sm:p-8">
          <TeacherRequestForm
            defaultName={user?.name || ""}
            defaultEmail={user?.email || ""}
          />
        </div>
      </div>
    </div>
  );
}
