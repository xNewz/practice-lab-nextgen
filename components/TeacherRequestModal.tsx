"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { submitTeacherRequestAction } from "@/app/actions/teacherRequest";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Send,
  User,
  X,
} from "lucide-react";

interface TeacherRequestModalProps {
  open: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
}

export function TeacherRequestModal({
  open,
  onClose,
  defaultName = "",
  defaultEmail = "",
}: TeacherRequestModalProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    hasExistingAccount: boolean;
    email: string;
  } | null>(null);

  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [institution, setInstitution] = useState("");
  const [contactChannel, setContactChannel] = useState("");
  const [details, setDetails] = useState("");

  useEffect(() => {
    if (open) {
      setError(null);
      if (defaultName && !name) setName(defaultName);
      if (defaultEmail && !email) setEmail(defaultEmail);
    }
  }, [open, defaultName, defaultEmail, name, email]);

  if (!open) return null;

  const handleClose = () => {
    setError(null);
    setSubmittedResult(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("name", name);
    formData.set("email", email);
    formData.set("institution", institution);
    formData.set("contactChannel", contactChannel);
    formData.set("details", details);

    startTransition(async () => {
      const res = await submitTeacherRequestAction(formData);
      if (res.success) {
        setSubmittedResult({
          hasExistingAccount: Boolean(res.hasExistingAccount),
          email: email.trim().toLowerCase(),
        });
        setInstitution("");
        setContactChannel("");
        setDetails("");
      } else {
        setError(res.error || "ไม่สามารถส่งคำขอได้ กรุณาลองใหม่อีกครั้ง");
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-request-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 shrink-0">
              <GraduationCap className="size-5" />
            </div>
            <div>
              <h2
                id="teacher-request-title"
                className="text-base sm:text-lg font-bold tracking-tight"
              >
                ขอเปิดสิทธิ์ผู้สอน (Teacher Access)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                ส่งข้อมูลถึงผู้ดูแลระบบเพื่ออัปเกรดบัญชีให้สร้างห้องเรียนและคุมสอบได้ฟรี
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6">
          {submittedResult ? (
            <div className="space-y-4 text-center py-3">
              <div className="size-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="size-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  ส่งคำขอถึงเจ้าของระบบเรียบร้อยแล้ว
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  ระบบได้ส่งข้อมูลคำขอของคุณไปยังผู้ดูแลระบบแล้ว
                  เจ้าหน้าที่จะตรวจสอบและตอบกลับทางอีเมล{" "}
                  <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                    {submittedResult.email}
                  </span>{" "}
                  โดยเร็วที่สุด
                </p>
              </div>

              {!submittedResult.hasExistingAccount && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-left text-xs text-amber-800 dark:text-amber-300 space-y-2">
                  <p className="font-semibold">
                    แนะนำ: หากยังไม่ได้สร้างบัญชีในระบบ
                  </p>
                  <p className="leading-relaxed">
                    คุณสามารถสมัครสมาชิกด้วยอีเมล{" "}
                    <span className="font-mono font-semibold">
                      {submittedResult.email}
                    </span>{" "}
                    ไว้ล่วงหน้าได้เลย เพื่อให้เจ้าของระบบปรับสิทธิ์เป็น{" "}
                    <strong>ผู้สอน</strong> ได้ทันที
                  </p>
                  <Link
                    href="/register"
                    onClick={handleClose}
                    className="inline-block font-bold underline underline-offset-2"
                  >
                    ไปหน้าสมัครสมาชิก →
                  </Link>
                </div>
              )}

              <Button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto h-10 px-6 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
              >
                ปิดหน้าต่าง
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 dark:text-red-400 text-xs flex items-start gap-2">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="tr-name"
                    className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                  >
                    ชื่อ-นามสกุล / ตำแหน่ง <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                    <Input
                      id="tr-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="อ.สมชาย ใจดี"
                      required
                      maxLength={120}
                      className="pl-9 h-10 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="tr-email"
                    className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                  >
                    อีเมลที่ใช้สมัครในระบบ <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                    <Input
                      id="tr-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="teacher@school.ac.th"
                      required
                      maxLength={150}
                      className="pl-9 h-10 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="tr-institution"
                    className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                  >
                    สถานศึกษา / หน่วยงาน <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                    <Input
                      id="tr-institution"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="วิทยาลัยเทคนิค... / มหาวิทยาลัย..."
                      required
                      maxLength={150}
                      className="pl-9 h-10 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="tr-contact"
                    className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                  >
                    LINE ID / เบอร์โทรติดต่อกลับ
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                    <Input
                      id="tr-contact"
                      value={contactChannel}
                      onChange={(e) => setContactChannel(e.target.value)}
                      placeholder="ไม่บังคับ (เช่น @lineid)"
                      maxLength={120}
                      className="pl-9 h-10 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="tr-details"
                  className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5"
                >
                  <MessageSquare className="size-3.5 text-zinc-400" />
                  <span>รายวิชาที่สอน / จำนวนผู้เรียนโดยประมาณ</span>
                </Label>
                <textarea
                  id="tr-details"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={3}
                  maxLength={600}
                  placeholder="เช่น สอนวิชาวงจรไฟฟ้าเบื้องต้น ปวช.1 ประมาณ 40 คน ต้องการใช้งานช่วงเปิดเทอมนี้"
                  className="w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring resize-none"
                />
              </div>

              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3 text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                ระบบจะส่งข้อมูลนี้ไปยังอีเมลผู้ดูแลระบบโดยตรง หรือสามารถติดต่อเพิ่มเติมได้ที่{" "}
                <a
                  href="mailto:contact@pargorn.com"
                  className="text-indigo-500 hover:underline font-semibold"
                >
                  contact@pargorn.com
                </a>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleClose}
                  className="h-10 px-4 text-xs cursor-pointer"
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      กำลังส่งคำขอ...
                    </>
                  ) : (
                    <>
                      <Send className="size-3.5" />
                      ส่งคำขอเปิดสิทธิ์ผู้สอน
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface TeacherRequestTriggerProps {
  children?: React.ReactNode;
  className?: string;
  defaultName?: string;
  defaultEmail?: string;
  variant?: "default" | "outline" | "ghost" | "link";
  size?: "default" | "sm" | "lg";
}

export function TeacherRequestTrigger({
  children,
  className,
  defaultName,
  defaultEmail,
  variant = "outline",
  size = "sm",
}: TeacherRequestTriggerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {variant === "link" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            className ||
            "text-indigo-500 hover:text-indigo-400 font-semibold hover:underline cursor-pointer"
          }
        >
          {children || "ขอเปิดสิทธิ์ผู้สอน"}
        </button>
      ) : (
        <Button
          type="button"
          variant={variant}
          size={size}
          onClick={() => setOpen(true)}
          className={className}
        >
          {children || (
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="size-3.5" />
              <span>ขอเปิดสิทธิ์ผู้สอน</span>
            </span>
          )}
        </Button>
      )}
      <TeacherRequestModal
        open={open}
        onClose={() => setOpen(false)}
        defaultName={defaultName}
        defaultEmail={defaultEmail}
      />
    </>
  );
}
