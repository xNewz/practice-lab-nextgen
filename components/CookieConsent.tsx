"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, Settings2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordCookieConsentAction } from "@/app/actions/pdpa";

const STORAGE_KEY = "pdpa_cookie_consent_v1";
const COOKIE_NAME = "pdpa_cookie_consent";

interface CookieConsentState {
  necessary: true;
  analytics: boolean;
  updatedAt: string;
}

function readStoredConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.analytics === "boolean") {
      return {
        necessary: true,
        analytics: parsed.analytics,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function persistConsent(analytics: boolean) {
  const payload: CookieConsentState = {
    necessary: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    const maxAge = 60 * 60 * 24 * 365; // 1 year
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(
      JSON.stringify({ necessary: true, analytics })
    )}; path=/; max-age=${maxAge}; SameSite=Lax`;
  } catch {
    // Ignore storage errors in restricted environments
  }
  recordCookieConsentAction(analytics).catch(() => {});
  return payload;
}

export function openCookieSettings() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("open-cookie-settings"));
  }
}

export function CookieSettingsTrigger({
  className = "",
  label = "ตั้งค่าคุกกี้ (Cookie Settings)",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className={className}
    >
      {label}
    </button>
  );
}

export default function CookieConsent() {
  const [mounted, setMounted] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  // PDPA rule: optional cookies MUST start unchecked (false)
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = readStoredConsent();
    if (!saved) {
      setShowBanner(true);
      setAnalyticsEnabled(false);
    } else {
      setAnalyticsEnabled(saved.analytics);
    }

    const handleOpenSettings = () => {
      const current = readStoredConsent();
      setAnalyticsEnabled(current ? current.analytics : false);
      setShowModal(true);
    };

    window.addEventListener("open-cookie-settings", handleOpenSettings);
    return () => {
      window.removeEventListener("open-cookie-settings", handleOpenSettings);
    };
  }, []);

  if (!mounted) return null;

  const handleAcceptAll = () => {
    persistConsent(true);
    setAnalyticsEnabled(true);
    setShowBanner(false);
    setShowModal(false);
  };

  const handleRejectOptional = () => {
    persistConsent(false);
    setAnalyticsEnabled(false);
    setShowBanner(false);
    setShowModal(false);
  };

  const handleSaveCustom = () => {
    persistConsent(analyticsEnabled);
    setShowBanner(false);
    setShowModal(false);
  };

  return (
    <>
      {showBanner && !showModal && (
        <div
          role="dialog"
          aria-label="การตั้งค่าความยินยอมคุกกี้ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)"
          className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-50 mx-auto max-w-4xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl p-4 sm:p-5 shadow-2xl"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                <Cookie className="size-4 text-indigo-500 shrink-0" />
                <span>เว็บไซต์นี้ใช้คุกกี้เพื่อการทำงานที่ปลอดภัย (PDPA)</span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                เราใช้<strong>คุกกี้ที่จำเป็น</strong>เพื่อการเข้าสู่ระบบและความปลอดภัย และอาจใช้<strong>คุกกี้การตั้งค่าและวิเคราะห์การใช้งาน</strong>เมื่อได้รับความยินยอมจากคุณเท่านั้น สามารถอ่านรายละเอียดหรือเปลี่ยนการตั้งค่าได้ทุกเมื่อที่{" "}
                <Link href="/privacy" className="text-indigo-500 hover:underline font-semibold">
                  นโยบายความเป็นส่วนตัว
                </Link>
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowModal(true)}
                className="h-9 px-3 rounded-xl text-xs border-zinc-200 dark:border-zinc-800 gap-1.5 cursor-pointer w-full sm:w-auto"
              >
                <Settings2 className="size-3.5" />
                <span>ตั้งค่าคุกกี้</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRejectOptional}
                className="h-9 px-3 sm:px-3.5 rounded-xl text-xs border-zinc-200 dark:border-zinc-800 cursor-pointer w-full sm:w-auto"
              >
                ปฏิเสธที่ไม่จำเป็น
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleAcceptAll}
                className="col-span-2 sm:col-span-1 h-9 px-4 rounded-xl text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer w-full sm:w-auto"
              >
                ยอมรับทั้งหมด
              </Button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <ShieldCheck className="size-5 text-indigo-500" />
                  <span>ตั้งค่าความยินยอมคุกกี้ (Cookie Preferences)</span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  คุณสามารถเลือกเปิด-ปิด หรือถอนความยินยอมคุกกี้ที่ไม่จำเป็นได้ตลอดเวลา
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowModal(false)}
                className="size-8 rounded-lg text-zinc-500 cursor-pointer"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="space-y-3">
              {/* Necessary Cookies */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-4 space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    1. คุกกี้ที่จำเป็นต่อการทำงานของเว็บไซต์ (Strictly Necessary)
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    เปิดใช้งานเสมอ
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  จำเป็นสำหรับการยืนยันตัวตน Supabase Session, การป้องกันการโจมตี และสถานะห้องสอบ ไม่สามารถปิดได้
                </p>
              </div>

              {/* Optional Preferences & Analytics */}
              <label className="block rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-4 space-y-1 cursor-pointer hover:border-indigo-500/40 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    2. คุกกี้การตั้งค่าและวิเคราะห์การใช้งาน (Preferences & Analytics)
                  </span>
                  <input
                    type="checkbox"
                    checked={analyticsEnabled}
                    onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                    className="size-4 accent-indigo-600 rounded cursor-pointer"
                  />
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  ช่วยจดจำการตั้งค่าการแสดงผลและวิเคราะห์การใช้งานเพื่อปรับปรุงคุณภาพบทเรียน (ค่าเริ่มต้นปิดอยู่จนกว่าคุณจะยินยอม)
                </p>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <Link
                href="/privacy"
                onClick={() => setShowModal(false)}
                className="text-xs text-indigo-500 hover:underline font-medium"
              >
                อ่านนโยบายความเป็นส่วนตัว
              </Link>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRejectOptional}
                  className="h-9 px-3 rounded-xl text-xs cursor-pointer"
                >
                  ปฏิเสธทั้งหมด
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveCustom}
                  className="h-9 px-4 rounded-xl text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                >
                  บันทึกการตั้งค่า
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
