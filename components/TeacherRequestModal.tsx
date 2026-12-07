"use client";

import React, { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { submitTeacherRequestAction } from "@/app/actions/teacherRequest";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  Layers,
  Link2,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Send,
  User,
  Users,
  X,
} from "lucide-react";

const POSITION_OPTIONS = [
  "ครู / อาจารย์ประจำ",
  "อาจารย์พิเศษ / วิทยากร",
  "นักศึกษาฝึกสอน / ผู้ช่วยสอน (TA)",
  "ผู้สอนอิสระ / ติวเตอร์",
  "ผู้บริหาร / หัวหน้าแผนก",
];

const EDUCATION_LEVEL_OPTIONS = [
  "มัธยมศึกษาตอนต้น / ตอนปลาย",
  "อาชีวศึกษา (ปวช.)",
  "อาชีวศึกษา (ปวส.)",
  "อุดมศึกษา (ปริญญาตรี)",
  "ศูนย์ฝึกอาชีพ / อบรมทั่วไป",
  "หลายระดับชั้น",
];

const STUDENT_COUNT_OPTIONS = [
  "1 – 30 คน",
  "31 – 60 คน",
  "61 – 150 คน",
  "มากกว่า 150 คน",
];

const START_TIMELINE_OPTIONS = [
  "พร้อมใช้งานทันที",
  "ภายใน 1 – 2 สัปดาห์",
  "เปิดภาคเรียนถัดไป",
  "ขอทดลองใช้งานระบบก่อน",
];

const FEATURE_OPTIONS = [
  "สร้างห้องเรียน & สั่งงานตัวต้านทาน",
  "แบบฝึกหัดมัลติมิเตอร์แบบเข็ม",
  "โหมดคุมสอบ Real-time (Exam Mode)",
  "ส่งออกรายงานคะแนน Excel / CSV",
];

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

  // Section 1: Instructor info
  const [name, setName] = useState(defaultName);
  const [position, setPosition] = useState("ครู / อาจารย์ประจำ");
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState("");
  const [lineId, setLineId] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");

  // Section 2: Institution & course info
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [educationLevel, setEducationLevel] = useState("อาชีวศึกษา (ปวช.)");
  const [subjectName, setSubjectName] = useState("");
  const [studentCount, setStudentCount] = useState("31 – 60 คน");
  const [startTimeline, setStartTimeline] = useState("พร้อมใช้งานทันที");

  // Section 3: Usage goals & consent
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    "สร้างห้องเรียน & สั่งงานตัวต้านทาน",
    "โหมดคุมสอบ Real-time (Exam Mode)",
  ]);
  const [details, setDetails] = useState("");
  const [acceptConsent, setAcceptConsent] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      if (defaultName && !name) setName(defaultName);
      if (defaultEmail && !email) setEmail(defaultEmail);
    }
  }, [open, defaultName, defaultEmail, name, email]);

  if (!open || typeof document === "undefined") return null;

  const toggleFeature = (feat: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feat) ? prev.filter((item) => item !== feat) : [...prev, feat]
    );
  };

  const handleClose = () => {
    setError(null);
    setSubmittedResult(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!acceptConsent) {
      setError("กรุณายืนยันความถูกต้องของข้อมูลและยินยอมให้ผู้ดูแลระบบติดต่อกลับ");
      return;
    }

    const formData = new FormData();
    formData.set("name", name);
    formData.set("position", position);
    formData.set("email", email);
    formData.set("phone", phone);
    formData.set("lineId", lineId);
    formData.set("verificationUrl", verificationUrl);
    formData.set("institution", institution);
    formData.set("department", department);
    formData.set("educationLevel", educationLevel);
    formData.set("subjectName", subjectName);
    formData.set("studentCount", studentCount);
    formData.set("startTimeline", startTimeline);
    selectedFeatures.forEach((f) => formData.append("features", f));
    formData.set("details", details);
    formData.set("acceptConsent", acceptConsent ? "true" : "false");

    startTransition(async () => {
      const res = await submitTeacherRequestAction(formData);
      if (res.success) {
        setSubmittedResult({
          hasExistingAccount: Boolean(res.hasExistingAccount),
          email: email.trim().toLowerCase(),
        });
        setPhone("");
        setLineId("");
        setVerificationUrl("");
        setInstitution("");
        setDepartment("");
        setSubjectName("");
        setDetails("");
        setAcceptConsent(false);
      } else {
        setError(res.error || "ไม่สามารถส่งคำขอได้ กรุณาลองใหม่อีกครั้ง");
      }
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-request-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 p-4 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/95 dark:bg-zinc-900/95 backdrop-blur-md">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 shrink-0">
              <GraduationCap className="size-5" />
            </div>
            <div>
              <h2
                id="teacher-request-title"
                className="text-base sm:text-lg font-bold tracking-tight"
              >
                แบบฟอร์มขอเปิดสิทธิ์ผู้สอน (Teacher Access)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                กรอกข้อมูลการสอนเพื่อยืนยันตัวตนและเปิดสิทธิ์สร้างห้องเรียน・คุมสอบสดฟรี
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
            <div className="space-y-4 text-center py-4">
              <div className="size-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="size-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  ส่งคำขอถึงเจ้าของระบบเรียบร้อยแล้ว
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md mx-auto">
                  ระบบได้ส่งรายละเอียดคำขอของคุณไปยังผู้ดูแลระบบแล้ว
                  เจ้าหน้าที่จะตรวจสอบข้อมูลและตอบกลับทางอีเมล{" "}
                  <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                    {submittedResult.email}
                  </span>{" "}
                  โดยเร็วที่สุด
                </p>
              </div>

              {!submittedResult.hasExistingAccount && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-left text-xs text-amber-800 dark:text-amber-300 space-y-2 max-w-md mx-auto">
                  <p className="font-semibold">
                    แนะนำ: หากยังไม่ได้สร้างบัญชีในระบบ
                  </p>
                  <p className="leading-relaxed">
                    คุณสามารถสมัครสมาชิกด้วยอีเมล{" "}
                    <span className="font-mono font-semibold">
                      {submittedResult.email}
                    </span>{" "}
                    ไว้ล่วงหน้าได้เลย เพื่อให้เจ้าของระบบปรับสิทธิ์เป็น{" "}
                    <strong>ผู้สอน</strong> ได้ทันทีหลังตรวจสอบ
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
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 dark:text-red-400 text-xs flex items-start gap-2">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {/* Section 1: Instructor Profile */}
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                  <span className="size-5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold flex items-center justify-center">
                    1
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    ข้อมูลผู้สอนและการติดต่อกลับ
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-name"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      คำนำหน้า / ชื่อ-นามสกุล{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                      <Input
                        id="tr-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="เช่น อ.สมชาย ใจดี"
                        required
                        maxLength={120}
                        className="pl-9 h-10 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-position"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      ตำแหน่ง / บทบาททางการสอน{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Select value={position} onValueChange={(v) => v && setPosition(v)}>
                      <SelectTrigger
                        id="tr-position"
                        className="w-full h-10 rounded-xl text-sm cursor-pointer"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Briefcase className="size-4 text-zinc-400 shrink-0" />
                          <SelectValue />
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {POSITION_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-email"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      อีเมลที่ใช้สมัครในระบบ{" "}
                      <span className="text-red-500">*</span>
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
                    <p className="text-[10px] text-zinc-500">
                      แนะนำใช้อีเมลสถาบัน (.ac.th / .edu) เพื่อยืนยันตัวตนเร็วขึ้น
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-phone"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      เบอร์โทรศัพท์ติดต่อกลับ{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                      <Input
                        id="tr-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="08X-XXX-XXXX"
                        required
                        maxLength={30}
                        className="pl-9 h-10 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-line"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      LINE ID (ถ้ามี)
                    </Label>
                    <Input
                      id="tr-line"
                      value={lineId}
                      onChange={(e) => setLineId(e.target.value)}
                      placeholder="เช่น @teacher_id"
                      maxLength={80}
                      className="h-10 rounded-xl text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-url"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      ลิงก์เว็บไซต์ภาควิชา / โปรไฟล์อาจารย์ (ถ้ามี)
                    </Label>
                    <div className="relative">
                      <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                      <Input
                        id="tr-url"
                        type="url"
                        value={verificationUrl}
                        onChange={(e) => setVerificationUrl(e.target.value)}
                        placeholder="https://..."
                        maxLength={300}
                        className="pl-9 h-10 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Institution & Course Info */}
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                  <span className="size-5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold flex items-center justify-center">
                    2
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    ข้อมูลสถานศึกษาและรายวิชาที่สอน
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-institution"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      สถานศึกษา / วิทยาลัย / หน่วยงาน{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                      <Input
                        id="tr-institution"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="เช่น วิทยาลัยเทคนิค... / มหาวิทยาลัย..."
                        required
                        maxLength={150}
                        className="pl-9 h-10 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-department"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      แผนกวิชา / คณะ / กลุ่มสาระ{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Layers className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                      <Input
                        id="tr-department"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="เช่น แผนกช่างไฟฟ้ากำลัง / วิศวกรรมไฟฟ้า"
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
                      htmlFor="tr-subject"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      รายวิชาที่จะนำระบบไปใช้{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                      <Input
                        id="tr-subject"
                        value={subjectName}
                        onChange={(e) => setSubjectName(e.target.value)}
                        placeholder="เช่น วงจรไฟฟ้าเบื้องต้น, เครื่องวัดไฟฟ้า"
                        required
                        maxLength={200}
                        className="pl-9 h-10 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-level"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      ระดับชั้นที่สอน <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={educationLevel}
                      onValueChange={(v) => v && setEducationLevel(v)}
                    >
                      <SelectTrigger
                        id="tr-level"
                        className="w-full h-10 rounded-xl text-sm cursor-pointer"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-count"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      จำนวนผู้เรียนโดยประมาณ{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Select value={studentCount} onValueChange={(v) => v && setStudentCount(v)}>
                      <SelectTrigger
                        id="tr-count"
                        className="w-full h-10 rounded-xl text-sm cursor-pointer"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Users className="size-4 text-zinc-400 shrink-0" />
                          <SelectValue />
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {STUDENT_COUNT_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="tr-timeline"
                      className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      ช่วงเวลาที่ต้องการเริ่มใช้{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={startTimeline}
                      onValueChange={(v) => v && setStartTimeline(v)}
                    >
                      <SelectTrigger
                        id="tr-timeline"
                        className="w-full h-10 rounded-xl text-sm cursor-pointer"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {START_TIMELINE_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Section 3: Features & Additional Notes */}
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                  <span className="size-5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-bold flex items-center justify-center">
                    3
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    วัตถุประสงค์การใช้งานและหมายเหตุ
                  </h3>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                    ฟีเจอร์ที่สนใจนำไปใช้ในห้องเรียน (เลือกได้มากกว่า 1)
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {FEATURE_OPTIONS.map((feat) => {
                      const active = selectedFeatures.includes(feat);
                      return (
                        <button
                          key={feat}
                          type="button"
                          onClick={() => toggleFeature(feat)}
                          className={`text-left px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 ${
                            active
                              ? "border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
                              : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                          }`}
                        >
                          <span
                            className={`size-3.5 rounded flex items-center justify-center border shrink-0 text-[10px] ${
                              active
                                ? "bg-indigo-600 border-indigo-600 text-white"
                                : "border-zinc-300 dark:border-zinc-700"
                            }`}
                          >
                            {active ? "✓" : ""}
                          </span>
                          <span className="leading-snug">{feat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="tr-details"
                    className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5"
                  >
                    <MessageSquare className="size-3.5 text-zinc-400" />
                    <span>รายละเอียดเพิ่มเติม / ข้อเสนอแนะถึงเจ้าของระบบ</span>
                  </Label>
                  <textarea
                    id="tr-details"
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    rows={3}
                    maxLength={800}
                    placeholder="เช่น ต้องการขอเปิดใช้งานสำหรับอาจารย์ในแผนก 3 ท่าน หรือต้องการคำแนะนำเรื่องการนำเข้ารายชื่อนักเรียน"
                    className="w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring resize-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptConsent}
                    onChange={(e) => setAcceptConsent(e.target.checked)}
                    required
                    className="mt-0.5 size-4 accent-indigo-600 rounded cursor-pointer shrink-0"
                  />
                  <span className="leading-relaxed">
                    ข้าพเจ้ารับรองว่าข้อมูลข้างต้นเป็นความจริง และยินยอมให้ผู้ดูแลระบบติดต่อกลับเพื่อตรวจสอบและเปิดสิทธิ์ผู้สอนตาม{" "}
                    <Link
                      href="/privacy"
                      target="_blank"
                      className="text-indigo-500 hover:underline font-semibold"
                    >
                      นโยบายความเป็นส่วนตัว
                    </Link>{" "}
                    หรือติดต่อเพิ่มเติมได้ที่{" "}
                    <a
                      href="mailto:contact@pargorn.com"
                      className="text-indigo-500 hover:underline font-semibold"
                    >
                      contact@pargorn.com
                    </a>{" "}
                    <span className="text-red-500">*</span>
                  </span>
                </label>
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
    </div>,
    document.body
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
