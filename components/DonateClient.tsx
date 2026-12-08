"use client";

import React, { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  QrCode,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  ImageIcon,
  X,
  LogIn,
  Pin,
  PinOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { BADGES, BADGE_RARITY_META } from "@/lib/gamification";
import { BadgeIcon } from "@/components/BadgeIcon";
import {
  formatPromptPayDisplay,
  generatePromptPayPayload,
} from "@/lib/promptpay";
import {
  verifyDonationSlipAction,
  type VerifyDonationResult,
} from "@/app/actions/donate";
import { equipBadgeAction } from "@/app/actions/badges";

interface DonateClientProps {
  isLoggedIn: boolean;
  userName?: string;
  ownedBadgeIds: string[];
  initialEquippedBadgeId?: string | null;
  promptPayId: string;
  accountName: string;
  bankName: string;
  staticQrImageUrl: string;
  slipOkConfigured: boolean;
}

const PRESET_AMOUNTS = [
  { value: 29, label: "29 ฿", tag: "กาแฟ 1 แก้ว" },
  { value: 59, label: "59 ฿", tag: "ค่าเซิร์ฟเวอร์" },
  { value: 99, label: "99 ฿", tag: "หนุนเต็มที่" },
  { value: 199, label: "199 ฿", tag: "รับ 2 เหรียญ" },
];

export default function DonateClient({
  isLoggedIn,
  userName,
  ownedBadgeIds: initialOwnedBadgeIds,
  initialEquippedBadgeId = null,
  promptPayId,
  accountName,
  bankName,
  staticQrImageUrl,
  slipOkConfigured,
}: DonateClientProps) {
  const router = useRouter();
  const [selectedPreset, setSelectedPreset] = useState<number | "custom">(59);
  const [customAmount, setCustomAmount] = useState("");
  const [copiedId, setCopiedId] = useState(false);

  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreviewUrl, setSlipPreviewUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [ownedBadges, setOwnedBadges] = useState<string[]>(initialOwnedBadgeIds);
  const [equippedBadgeId, setEquippedBadgeId] = useState<string | null>(
    initialEquippedBadgeId
  );
  const [pinningId, setPinningId] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyDonationResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleTogglePin = (badgeId: string) => {
    const nextId = equippedBadgeId === badgeId ? null : badgeId;
    setPinningId(badgeId);
    startTransition(async () => {
      const res = await equipBadgeAction(nextId);
      setPinningId(null);
      if (res.success) {
        setEquippedBadgeId(nextId);
        router.refresh();
      }
    });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeAmount = useMemo(() => {
    if (selectedPreset === "custom") {
      const n = parseFloat(customAmount);
      return Number.isFinite(n) && n > 0 ? n : undefined;
    }
    return selectedPreset;
  }, [selectedPreset, customAmount]);

  const promptPayPayload = useMemo(() => {
    if (!promptPayId) return null;
    return generatePromptPayPayload(promptPayId, activeAmount);
  }, [promptPayId, activeAmount]);

  const qrImageSrc = useMemo(() => {
    if (promptPayPayload) {
      return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&ecc=M&data=${encodeURIComponent(
        promptPayPayload
      )}`;
    }
    if (staticQrImageUrl) {
      return staticQrImageUrl;
    }
    return null;
  }, [promptPayPayload, staticQrImageUrl]);

  const handleCopyPromptPay = () => {
    if (!promptPayId) return;
    navigator.clipboard.writeText(promptPayId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSelectFile = (file: File | null) => {
    setResult(null);
    if (!file) {
      if (slipPreviewUrl) URL.revokeObjectURL(slipPreviewUrl);
      setSlipFile(null);
      setSlipPreviewUrl(null);
      return;
    }
    if (slipPreviewUrl) URL.revokeObjectURL(slipPreviewUrl);
    setSlipFile(file);
    setSlipPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleSelectFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    if (file) handleSelectFile(file);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!slipFile) {
      setResult({
        success: false,
        error: "กรุณาอัปโหลดรูปสลิปโอนเงินก่อนกดตรวจสอบ",
      });
      return;
    }

    setResult(null);
    const formData = new FormData();
    formData.append("slip", slipFile);
    if (note.trim()) formData.append("note", note.trim());

    startTransition(async () => {
      const res = await verifyDonationSlipAction(formData);
      setResult(res);
      if (res.success && res.awardedBadges) {
        setOwnedBadges((prev) =>
          Array.from(new Set([...prev, ...res.awardedBadges!]))
        );
        setNote("");
      }
    });
  };

  const supporterBadgeConfigs = [
    { id: "SUPPORTER", config: BADGES.SUPPORTER, condition: "ยอดสนับสนุนตั้งแต่ 1 บาทขึ้นไป" },
    {
      id: "PATRON_LEGEND",
      config: BADGES.PATRON_LEGEND,
      condition: "ยอดสนับสนุนตั้งแต่ 199 บาทขึ้นไป",
    },
  ];

  return (
    <div className="min-h-screen lg:min-h-full bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-pink-500/25 bg-pink-500/10 px-3 py-1 text-[11px] font-bold text-pink-600 dark:text-pink-400">
            <Heart className="size-3.5 fill-current" />
            <span>Support Practice-Lab</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-heading text-zinc-950 dark:text-zinc-50">
            สนับสนุนผู้พัฒนา (Donate)
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-2xl leading-relaxed">
            ร่วมสนับสนุนค่าเซิร์ฟเวอร์และพัฒนาฟีเจอร์ใหม่ให้ Practice-Lab เปิดใช้งานฟรีสำหรับนักเรียนและอาจารย์ทุกคน
            สแกนโอนผ่าน PromptPay แล้วอัปโหลดสลิปเพื่อรับ <strong className="text-zinc-800 dark:text-zinc-200">เหรียญผู้สนับสนุน (Supporter Badge)</strong> เข้าบัญชีทันที
          </p>
        </div>

        {/* Main 2-Column Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: PromptPay QR Card */}
          <Card className="lg:col-span-5 bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden py-0 gap-0">
            <CardHeader className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <QrCode className="size-4 text-indigo-500" />
                <span>1. สแกน QR Code พร้อมเพย์</span>
              </CardTitle>
              <CardDescription className="text-xs">
                เลือกจำนวนเงินหรือระบุเอง ระบบจะสร้าง QR พร้อมเพย์ให้อัตโนมัติ
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 space-y-5">
              {/* Preset Amount Pills */}
              {!staticQrImageUrl && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    {PRESET_AMOUNTS.map((preset) => {
                      const active = selectedPreset === preset.value;
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setSelectedPreset(preset.value)}
                          className={cn(
                            "flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer",
                            active
                              ? "bg-indigo-600 border-indigo-500 text-white shadow-sm"
                              : "bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-indigo-400/50"
                          )}
                        >
                          <span className="font-mono font-black text-sm">
                            {preset.label}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-semibold",
                              active ? "text-indigo-100" : "text-zinc-500 dark:text-zinc-400"
                            )}
                          >
                            {preset.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPreset("custom")}
                      className={cn(
                        "h-9 px-3 rounded-xl border text-xs font-semibold shrink-0 transition-colors cursor-pointer",
                        selectedPreset === "custom"
                          ? "bg-indigo-600 border-indigo-500 text-white"
                          : "bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                      )}
                    >
                      ระบุเอง
                    </button>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="จำนวนเงิน (บาท) เช่น 50"
                      value={customAmount}
                      onFocus={() => setSelectedPreset("custom")}
                      onChange={(e) => {
                        setSelectedPreset("custom");
                        setCustomAmount(e.target.value);
                      }}
                      className="h-9 text-xs font-mono bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 rounded-xl"
                    />
                  </div>
                </div>
              )}

              {/* Practice-Lab Signature QR Card */}
              {qrImageSrc ? (
                <div className="flex flex-col items-center">
                  <div className="w-full max-w-[272px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white overflow-hidden shadow-md">
                    {/* Signature 5-Band Resistor Top Trim */}
                    <div className="grid grid-cols-5 h-1.5 w-full">
                      <div className="bg-amber-700" />
                      <div className="bg-purple-600" />
                      <div className="bg-red-600" />
                      <div className="bg-amber-500" />
                      <div className="bg-indigo-600" />
                    </div>

                    {/* Card Header */}
                    <div className="px-4 pt-3.5 pb-1 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img
                          src="/icon.svg"
                          alt="Practice-Lab"
                          className="size-5 rounded-md"
                        />
                        <span className="text-xs font-black tracking-wider uppercase text-zinc-900">
                          Practice-Lab
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                        PromptPay
                      </span>
                    </div>

                    {/* QR Code */}
                    <div className="px-5 py-3 flex items-center justify-center bg-white">
                      <img
                        src={qrImageSrc}
                        alt="QR Code สำหรับสนับสนุนผู้พัฒนา Practice-Lab"
                        width={216}
                        height={216}
                        className="size-[216px] object-contain"
                      />
                    </div>

                    {/* Footer: Account Name & Amount */}
                    <div className="px-4 py-3 bg-zinc-50 border-t border-zinc-200/80 text-center space-y-1">
                      <div className="text-xs font-bold text-zinc-900 truncate">
                        {accountName || "ผู้พัฒนา Practice-Lab"}
                      </div>
                      {activeAmount && !staticQrImageUrl && (
                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-mono font-bold">
                          ยอดโอน {activeAmount.toLocaleString("th-TH")} บาท
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="w-full mt-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-500">ชื่อบัญชี</span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 text-right">
                        {accountName || "ผู้พัฒนา Practice-Lab"}
                      </span>
                    </div>
                    {bankName && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500">ช่องทาง</span>
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {bankName}
                        </span>
                      </div>
                    )}
                    {promptPayId && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-200/70 dark:border-zinc-800">
                        <span className="text-zinc-500">พร้อมเพย์</span>
                        <button
                          type="button"
                          onClick={handleCopyPromptPay}
                          className="inline-flex items-center gap-1.5 font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          <span>{formatPromptPayDisplay(promptPayId)}</span>
                          {copiedId ? (
                            <Check className="size-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-5 text-center space-y-2">
                  <AlertCircle className="size-8 text-amber-500 mx-auto" />
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    ยังไม่ได้ตั้งค่าบัญชีพร้อมเพย์
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    ผู้ดูแลระบบสามารถเพิ่มค่า{" "}
                    <code className="px-1 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 font-mono">
                      DONATE_PROMPTPAY_ID
                    </code>{" "}
                    (เบอร์โทรหรือเลขพร้อมเพย์) หรือ{" "}
                    <code className="px-1 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 font-mono">
                      DONATE_QR_IMAGE_URL
                    </code>{" "}
                    ในไฟล์ <code className="font-mono">.env.local</code>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* RIGHT: SlipOK Verification & Instant Badge Claim */}
          <Card className="lg:col-span-7 bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden py-0 gap-0">
            <CardHeader className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <ShieldCheck className="size-4 text-emerald-500" />
                    <span>2. อัปโหลดสลิปเพื่อตรวจและรับเหรียญทันที</span>
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    ตรวจสอบสลิปจริงแบบอัตโนมัติและปลดล็อกเหรียญเข้าโปรไฟล์ของคุณทันที
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-bold rounded-full shrink-0",
                    slipOkConfigured
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  )}
                >
                  {slipOkConfigured ? "ระบบตรวจสลิปพร้อมใช้งาน" : "ยังไม่เปิดรับตรวจสลิป"}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-5">
              {!isLoggedIn ? (
                <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-6 text-center space-y-3">
                  <LogIn className="size-8 text-indigo-500 mx-auto" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      เข้าสู่ระบบเพื่อรับเหรียญผู้สนับสนุน
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                      คุณสามารถสแกน QR Code เพื่อสนับสนุนได้ทันที หรือเข้าสู่ระบบก่อนอัปโหลดสลิปเพื่อให้ระบบมอบเหรียญเข้าบัญชีของคุณ
                    </p>
                  </div>
                  <Link href="/login">
                    <Button className="h-9 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer">
                      เข้าสู่ระบบ
                    </Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Success Banner */}
                  {result?.success && (
                    <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                            ขอบคุณสำหรับการสนับสนุน {result.amount?.toLocaleString("th-TH")} บาทครับ!
                          </div>
                          <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80">
                            ตรวจสอบสลิปสำเร็จ (Ref: <span className="font-mono">{result.transRef}</span>)
                            {result.alreadyHadAllBadges
                              ? " — คุณมีเหรียญผู้สนับสนุนในบัญชีเรียบร้อยแล้ว ขอบคุณที่สนับสนุนเพิ่มเติมครับ!"
                              : " — ปลดล็อกเหรียญเข้าบัญชีของคุณเรียบร้อยแล้ว!"}
                          </p>
                        </div>
                      </div>

                      {result.awardedBadges && result.awardedBadges.length > 0 && (
                        <div className="flex flex-wrap gap-2 pl-8">
                          {result.awardedBadges.map((id) => {
                            const b = BADGES[id];
                            if (!b) return null;
                            return (
                              <span
                                key={id}
                                className={cn(
                                  "inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full border text-xs font-bold",
                                  b.colorClass
                                )}
                              >
                                <BadgeIcon badgeId={id} size="sm" />
                                <span>{b.nameTh}</span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Error Banner */}
                  {result && !result.success && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400">
                      <AlertCircle className="size-4 shrink-0 mt-0.5" />
                      <span>{result.error}</span>
                    </div>
                  )}

                  {/* Drag & Drop Slip Upload Area */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      รูปภาพสลิปโอนเงิน (JPG, PNG, WEBP ไม่เกิน 5 MB)
                    </Label>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {slipPreviewUrl ? (
                      <div className="relative rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-4 flex flex-col sm:flex-row items-center gap-4">
                        <img
                          src={slipPreviewUrl}
                          alt="ตัวอย่างสลิปที่อัปโหลด"
                          className="h-44 w-auto max-w-[180px] rounded-xl object-contain border border-zinc-200 dark:border-zinc-800 bg-white"
                        />
                        <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {slipFile?.name}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            ขนาด {((slipFile?.size || 0) / 1024).toFixed(0)} KB
                          </div>
                          <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                              className="h-8 text-xs cursor-pointer"
                            >
                              เปลี่ยนรูปสลิป
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSelectFile(null)}
                              className="h-8 text-xs text-red-500 hover:bg-red-500/10 cursor-pointer gap-1"
                            >
                              <X className="size-3.5" />
                              <span>ลบออก</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={cn(
                          "rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer space-y-2",
                          isDragging
                            ? "border-indigo-500 bg-indigo-500/10"
                            : "border-zinc-300 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 hover:border-indigo-500/50 hover:bg-indigo-500/[0.03]"
                        )}
                      >
                        <div className="size-11 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
                          <Upload className="size-5" />
                        </div>
                        <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                          คลิกเพื่อเลือกรูปสลิป หรือลากไฟล์มาวางที่นี่
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          ใช้สลิปต้นฉบับจากแอปธนาคารที่มี QR Code ชัดเจนเพื่อการตรวจสอบที่แม่นยำ
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Optional Note */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="donate-note"
                      className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      ฝากข้อความถึงผู้พัฒนา (ไม่บังคับ)
                    </Label>
                    <Input
                      id="donate-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={200}
                      placeholder="เช่น เป็นกำลังใจให้ครับ อยากให้เพิ่มวงจรออปแอมป์!"
                      className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-xs"
                    />
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={isPending || !slipFile}
                    className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm gap-2 cursor-pointer shadow-sm"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        <span>กำลังตรวจสอบสลิป...</span>
                      </>
                    ) : (
                      <>
                        <span>ตรวจสอบสลิป & รับเหรียญเข้าบัญชี ({userName})</span>
                      </>
                    )}
                  </Button>
                </form>
              )}

              {/* Supporter Badges Showcase */}
              <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    เหรียญรางวัลสำหรับผู้สนับสนุน
                  </h3>
                  <span className="text-[11px] text-zinc-500">
                    แสดงในทำเนียบเหรียญและกระดานผู้นำ
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {supporterBadgeConfigs.map(({ id, config, condition }) => {
                    const owned = ownedBadges.includes(id);
                    const rarityMeta = BADGE_RARITY_META[config.rarity];
                    return (
                      <div
                        key={id}
                        className={cn(
                          "rounded-xl border p-3.5 flex items-start gap-3 transition-all",
                          owned
                            ? "border-emerald-500/35 bg-emerald-500/[0.06]"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40"
                        )}
                      >
                        <BadgeIcon
                          badgeId={id}
                          size="lg"
                          locked={!owned}
                          className={owned ? "" : "opacity-65"}
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {config.nameTh}
                            </span>
                            <span
                              className={cn(
                                "text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0",
                                rarityMeta.pillClass
                              )}
                            >
                              {rarityMeta.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                            {condition}
                          </p>
                          {owned && (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="size-3" />
                                <span>ปลดล็อกแล้ว</span>
                              </span>
                              <button
                                type="button"
                                disabled={pinningId === id}
                                onClick={() => handleTogglePin(id)}
                                className={cn(
                                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer disabled:opacity-50",
                                  equippedBadgeId === id
                                    ? "bg-indigo-600 text-white border-indigo-500"
                                    : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700 hover:border-indigo-500/60"
                                )}
                              >
                                {pinningId === id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : equippedBadgeId === id ? (
                                  <>
                                    <PinOff className="size-3" />
                                    <span>กำลังปักหมุด</span>
                                  </>
                                ) : (
                                  <>
                                    <Pin className="size-3" />
                                    <span>ปักหมุดโชว์</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
