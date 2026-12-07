"use client";

import React, { useState, useTransition } from "react";
import {
  submitPdpaRequestAction,
  exportMyDataAction,
  type PdpaRequestType,
} from "@/app/actions/pdpa";
import { CookieSettingsTrigger } from "@/components/CookieConsent";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  Cookie,
  Download,
  Loader2,
  Send,
  ShieldAlert,
} from "lucide-react";

const REQUEST_TYPES: Array<{ value: PdpaRequestType; label: string }> = [
  { value: "ACCESS_EXPORT", label: "ขอเข้าถึง / ขอรับสำเนาข้อมูลส่วนบุคคล (Access / Portability)" },
  { value: "RECTIFICATION", label: "ขอแก้ไขข้อมูลส่วนบุคคลให้ถูกต้อง (Rectification)" },
  { value: "ERASURE_DELETE", label: "ขอลบ / ทำลายข้อมูลส่วนบุคคล (Erasure)" },
  { value: "WITHDRAW_CONSENT", label: "ขอถอนความยินยอม (Withdraw Consent)" },
  { value: "BREACH_REPORT", label: "แจ้งเหตุสงสัยข้อมูลรั่วไหล / ละเมิดข้อมูล (Data Breach Report)" },
];

export default function PdpaRightsPanel() {
  const [isPending, startTransition] = useTransition();
  const [requestType, setRequestType] = useState<PdpaRequestType>("ACCESS_EXPORT");
  const [requesterName, setRequesterName] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleQuickExport = async () => {
    setExporting(true);
    setError(null);
    setSuccessMsg(null);
    const res = await exportMyDataAction();
    setExporting(false);
    if (res.success && res.exportData) {
      const blob = new Blob([JSON.stringify(res.exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `practice-lab-pdpa-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setSuccessMsg("ดาวน์โหลดสำเนาข้อมูลส่วนบุคคลของคุณ (JSON) เรียบร้อยแล้ว");
    } else {
      setError(res.error || "กรุณาเข้าสู่ระบบก่อนดาวน์โหลดข้อมูลอัตโนมัติ หรือส่งคำร้องผ่านฟอร์มด้านล่าง");
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const formData = new FormData();
    formData.set("requestType", requestType);
    formData.set("requesterName", requesterName);
    formData.set("requesterEmail", requesterEmail);
    formData.set("details", details);

    startTransition(async () => {
      const res = await submitPdpaRequestAction(formData);
      if (res.success) {
        setSuccessMsg(
          `บันทึกคำร้องเรียบร้อยแล้ว (รหัสอ้างอิง: ${res.requestId}) เจ้าหน้าที่จะดำเนินการและตอบกลับทางอีเมลโดยเร็วที่สุด`
        );
        setDetails("");
      } else {
        setError(res.error || "ไม่สามารถส่งคำร้องได้");
      }
    });
  };

  return (
    <div id="pdpa-request" className="space-y-5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            6. ใช้สิทธิ PDPA และแจ้งเหตุข้อมูลรั่วไหล (Self-Service & Incident Form)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            ส่งคำร้องขอเข้าถึง แก้ไข ลบ ถอนความยินยอม หรือแจ้งเหตุสงสัยข้อมูลรั่วไหลได้ทันที
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CookieSettingsTrigger
            label="ตั้งค่า / ถอนความยินยอมคุกกี้"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleQuickExport}
            disabled={exporting}
            className="h-8 px-3 rounded-lg text-xs border-zinc-200 dark:border-zinc-800 gap-1.5 cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5 text-indigo-400" />
            )}
            <span>ดาวน์โหลดข้อมูลของฉัน</span>
          </Button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4 sm:p-5 space-y-4"
      >
        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <ShieldAlert className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="requestType" className="text-xs font-semibold">
            ประเภทคำร้อง / การแจ้งเหตุ
          </Label>
          <select
            id="requestType"
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as PdpaRequestType)}
            className="w-full h-10 px-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
          >
            {REQUEST_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="requesterName" className="text-xs font-semibold">
              ชื่อ-นามสกุลผู้ยื่นคำร้อง
            </Label>
            <Input
              id="requesterName"
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              placeholder="ชื่อ-นามสกุล"
              required
              className="h-10 rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="requesterEmail" className="text-xs font-semibold">
              อีเมลสำหรับติดต่อกลับ
            </Label>
            <Input
              id="requesterEmail"
              type="email"
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="h-10 rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="details" className="text-xs font-semibold">
            รายละเอียดคำร้อง หรือเหตุการณ์ที่พบ
          </Label>
          <textarea
            id="details"
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            required
            placeholder="ระบุข้อมูลที่ต้องการขอใช้สิทธิ หรือรายละเอียดเหตุการณ์ข้อมูลรั่วไหล..."
            className="w-full p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500 flex items-center gap-1">
            <Cookie className="size-3.5 text-zinc-400" />
            คำร้องจะถูกส่งตรงถึงผู้ควบคุมข้อมูล / DPO
          </span>
          <Button
            type="submit"
            disabled={isPending}
            size="sm"
            className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold gap-1.5 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
            <span>ส่งคำร้อง PDPA</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
