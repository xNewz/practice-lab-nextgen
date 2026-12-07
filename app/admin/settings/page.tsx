"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getSystemSettingsAction, updateSystemSettingsAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Settings,
  ShieldAlert,
  Loader2,
  Save,
  ArrowLeft,
  Megaphone,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ANNOUNCEMENT_TYPES = [
  {
    value: "INFO",
    label: "ข้อมูล (Info)",
    icon: Info,
    activeClass: "bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-400",
    previewClass: "bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300",
  },
  {
    value: "SUCCESS",
    label: "สำเร็จ (Success)",
    icon: CheckCircle2,
    activeClass: "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400",
    previewClass: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
  },
  {
    value: "WARNING",
    label: "แจ้งเตือน (Warning)",
    icon: AlertTriangle,
    activeClass: "bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300",
    previewClass: "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200",
  },
  {
    value: "ERROR",
    label: "ฉุกเฉิน (Error)",
    icon: XCircle,
    activeClass: "bg-red-500/15 border-red-500 text-red-600 dark:text-red-400",
    previewClass: "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300",
  },
] as const;

export default function SystemSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [announcementEnabled, setAnnouncementEnabled] = useState(false);
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementType, setAnnouncementType] = useState("INFO");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      const res = await getSystemSettingsAction();
      if (res.success && res.settings) {
        setMaintenanceMode(res.settings.maintenanceMode);
        setAnnouncementEnabled(res.settings.announcementEnabled);
        setAnnouncementText(res.settings.announcementText || "");
        setAnnouncementType(res.settings.announcementType || "INFO");
      } else {
        setMessage({ text: res.error || "ไม่สามารถโหลดการตั้งค่าระบบได้", type: "error" });
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const formData = new FormData();
    if (maintenanceMode) formData.append("maintenanceMode", "true");
    if (announcementEnabled) formData.append("announcementEnabled", "true");
    formData.append("announcementText", announcementText);
    formData.append("announcementType", announcementType);

    const res = await updateSystemSettingsAction(formData);
    if (res.success) {
      setMessage({ text: "บันทึกการตั้งค่าระบบเรียบร้อยแล้ว", type: "success" });
    } else {
      setMessage({ text: res.error || "ไม่สามารถบันทึกการตั้งค่าระบบได้", type: "error" });
    }
    setSaving(false);
  };

  const activeTypeConfig =
    ANNOUNCEMENT_TYPES.find((t) => t.value === announcementType) || ANNOUNCEMENT_TYPES[0];
  const PreviewIcon = activeTypeConfig.icon;

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-5 animate-pulse">
          <div className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
          <div className="h-44 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
          <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-5 sm:py-8 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
        {/* ─── Top Command Header ─── */}
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 shadow-xs overflow-hidden">
          <div className="grid grid-cols-5 h-1 w-full">
            <div className="bg-[#7B3F00]" />
            <div className="bg-[#D32F2F]" />
            <div className="bg-[#EF6C00]" />
            <div className="bg-[#2E7D32]" />
            <div className="bg-[#D4AF37]" />
          </div>

          <div className="p-4 sm:p-6 space-y-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>กลับแผงควบคุมระบบ</span>
            </Link>

            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                <Settings className="size-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                  ตั้งค่าระบบ (System Settings)
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  ควบคุมสถานะการให้บริการและแถบประกาศข่าวสารทั่วทั้งแพลตฟอร์ม
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Feedback Banner ─── */}
        {message && (
          <div
            className={cn(
              "px-4 py-3 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2",
              message.type === "success"
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30"
            )}
          >
            <span className="flex items-center gap-2">
              {message.type === "success" ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <ShieldAlert className="size-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          {/* ─── Maintenance Mode Card ─── */}
          <Card
            className={cn(
              "bg-white dark:bg-zinc-900/60 rounded-2xl shadow-xs overflow-hidden transition-colors",
              maintenanceMode
                ? "border-red-500/40"
                : "border-zinc-200/90 dark:border-zinc-800/90"
            )}
          >
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                    <ShieldAlert className="size-4.5 text-red-500 shrink-0" />
                    <span>โหมดปิดปรับปรุง (Maintenance Mode)</span>
                  </CardTitle>
                  <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    เมื่อเปิดโหมดนี้ ผู้เรียนและผู้สอนทั่วไปจะไม่สามารถเข้าใช้งานระบบได้ เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้นที่ยังเข้าใช้งานได้ตามปกติ
                  </CardDescription>
                </div>

                {/* High-Contrast Toggle Switch + Status Label */}
                <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                  <span
                    className={cn(
                      "text-[11px] font-mono font-bold uppercase",
                      maintenanceMode
                        ? "text-red-500 dark:text-red-400"
                        : "text-zinc-500 dark:text-zinc-400"
                    )}
                  >
                    {maintenanceMode ? "ON" : "OFF"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={maintenanceMode}
                    aria-label="เปิดหรือปิดโหมดปิดปรับปรุง"
                    onClick={() => setMaintenanceMode(!maintenanceMode)}
                    className={cn(
                      "relative inline-flex h-7 w-12 min-w-[48px] shrink-0 items-center rounded-full border p-[3px] transition-colors cursor-pointer",
                      maintenanceMode
                        ? "bg-red-600 border-red-500"
                        : "bg-zinc-300 dark:bg-zinc-700 border-zinc-400/70 dark:border-zinc-500/80"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform duration-200",
                        maintenanceMode ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <div
                className={cn(
                  "rounded-xl px-3.5 py-2.5 text-xs font-semibold border flex items-center gap-2",
                  maintenanceMode
                    ? "bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-400"
                    : "bg-emerald-500/5 border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                )}
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    maintenanceMode ? "bg-red-500 animate-pulse" : "bg-emerald-500"
                  )}
                />
                <span>
                  {maintenanceMode
                    ? "ระบบกำลังตั้งค่าเป็นปิดปรับปรุง (กดบันทึกเพื่อยืนยันผล)"
                    : "เว็บไซต์เปิดให้บริการตามปกติ"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* ─── Global Announcement Card ─── */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs overflow-hidden">
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                    <Megaphone className="size-4.5 text-sky-500 shrink-0" />
                    <span>ประกาศข่าวสาร (Global Announcement)</span>
                  </CardTitle>
                  <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    แสดงแถบข้อความแจ้งเตือนด้านบนสุดของทุกหน้าจอ สำหรับแจ้งข่าวสารหรือประกาศสำคัญ
                  </CardDescription>
                </div>

                {/* High-Contrast Toggle Switch + Status Label */}
                <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                  <span
                    className={cn(
                      "text-[11px] font-mono font-bold uppercase",
                      announcementEnabled
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-zinc-500 dark:text-zinc-400"
                    )}
                  >
                    {announcementEnabled ? "ON" : "OFF"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={announcementEnabled}
                    aria-label="เปิดหรือปิดแถบประกาศข่าวสาร"
                    onClick={() => setAnnouncementEnabled(!announcementEnabled)}
                    className={cn(
                      "relative inline-flex h-7 w-12 min-w-[48px] shrink-0 items-center rounded-full border p-[3px] transition-colors cursor-pointer",
                      announcementEnabled
                        ? "bg-amber-500 border-amber-400"
                        : "bg-zinc-300 dark:bg-zinc-700 border-zinc-400/70 dark:border-zinc-500/80"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform duration-200",
                        announcementEnabled ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
              {!announcementEnabled ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  ปิดการแสดงแถบประกาศอยู่ — เปิดสวิตช์ด้านบนเพื่อกำหนดประเภทและข้อความประกาศ
                </p>
              ) : (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                      ระดับสีและประเภทประกาศ
                    </Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ANNOUNCEMENT_TYPES.map((type) => {
                        const Icon = type.icon;
                        const active = announcementType === type.value;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => setAnnouncementType(type.value)}
                            className={cn(
                              "flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                              active
                                ? type.activeClass
                                : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                            )}
                          >
                            <Icon className="size-3.5 shrink-0" />
                            <span className="truncate">{type.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="announcement-text"
                      className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400"
                    >
                      ข้อความประกาศ
                    </Label>
                    <textarea
                      id="announcement-text"
                      value={announcementText}
                      onChange={(e) => setAnnouncementText(e.target.value)}
                      placeholder="เช่น ระบบจะปิดปรับปรุงชั่วคราวคืนนี้เวลา 24:00 น. ขออภัยในความไม่สะดวก"
                      className="w-full p-3.5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm rounded-xl min-h-[88px] focus:outline-none focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/15 transition-all"
                    />
                  </div>

                  {/* Live Preview of Global Banner */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
                      ตัวอย่างแถบประกาศที่จะแสดงบนเว็บไซต์
                    </div>
                    <div
                      className={cn(
                        "rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2",
                        activeTypeConfig.previewClass
                      )}
                    >
                      <PreviewIcon className="size-4 shrink-0" />
                      <span className="break-words">
                        {announcementText.trim() || "ข้อความประกาศจะแสดงตรงนี้..."}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-10 px-7 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-xs cursor-pointer gap-2 shadow-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>กำลังบันทึก...</span>
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  <span>บันทึกการตั้งค่าระบบ</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
