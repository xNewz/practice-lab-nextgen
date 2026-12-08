import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import BugReportForm from "@/components/BugReportForm";
import { ArrowLeft, Bug } from "lucide-react";

export const metadata: Metadata = {
  title: "แจ้งปัญหา / รายงานข้อผิดพลาด (Report Bug)",
  description:
    "รายงานปัญหาการใช้งาน ข้อผิดพลาดของระบบ หรือข้อเสนอแนะสำหรับแพลตฟอร์ม Practice-Lab เพื่อให้ทีมผู้ดูแลระบบตรวจสอบและแก้ไข",
  alternates: { canonical: "/report-bug" },
};

export const dynamic = "force-dynamic";

export default async function ReportBugPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>กลับหน้าหลัก</span>
          </Link>
        </div>

        {/* Clean Header */}
        <div className="flex items-start gap-3.5 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="size-11 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Bug className="size-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              แจ้งปัญหา / รายงาน Bug
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              พบข้อผิดพลาด หน้าจอแสดงผลไม่ถูกต้อง หรือตรวจคำตอบผิดพลาด แจ้งรายละเอียดได้ที่นี่เพื่อให้ทีมงานแก้ไขทันที
            </p>
          </div>
        </div>

        {/* Form Card */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm p-5 sm:p-7">
          <Suspense fallback={null}>
            <BugReportForm
              defaultName={user?.name || ""}
              defaultEmail={user?.email || ""}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
