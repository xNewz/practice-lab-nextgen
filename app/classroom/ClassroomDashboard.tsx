"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClassroomAction, joinClassroomAction } from "@/app/actions/classroom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  GraduationCap,
  Presentation,
  Plus,
  Compass,
  ArrowRight,
  BookOpen,
  Users,
  Copy,
  Check,
  QrCode,
  AlertCircle,
  Loader2,
  FolderOpen,
  Folder,
  TrendingUp,
  ShieldAlert
} from "lucide-react";
import QRScanner from "@/components/QRScanner";
import { TeacherRequestTrigger } from "@/components/TeacherRequestModal";
import {
  ClassroomCoverArtwork,
  getClassroomCoverPalette,
} from "@/components/ClassroomCover";

interface ClassroomDashboardProps {
  user: {
    id: string;
    email: string;
    name: string;
    role: "LEARNER" | "TEACHER" | "ADMIN";
  };
  classrooms: any[];
}

export default function ClassroomDashboard({ user, classrooms }: ClassroomDashboardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  
  const [inviteCode, setInviteCode] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  
  const [error, setError] = useState<string | null>(null);

  // Copy Code Helper
  const handleCopyCode = (e: React.MouseEvent, code: string) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Submit Create Class Form
  const handleCreateClass = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createClassroomAction(null, formData);
      if (res.success) {
        setShowCreateModal(false);
        router.refresh();
      } else {
        setError(res.error || "ไม่สามารถสร้างชั้นเรียนได้");
      }
    });
  };

  // Submit Join Class Form
  const handleJoinClass = async (e?: React.FormEvent<HTMLFormElement>, codeToUse?: string) => {
    if (e) e.preventDefault();
    setError(null);

    const code = codeToUse || inviteCode;
    if (!code) {
      setError("กรุณากรอกรหัสห้องเรียน");
      return;
    }

    const formData = new FormData();
    formData.set("code", code);

    startTransition(async () => {
      const res = await joinClassroomAction(null, formData);
      if (res.success) {
        setShowJoinModal(false);
        setInviteCode("");
        router.refresh();
      } else {
        setError(res.error || "เกิดข้อผิดพลาดในการเข้าร่วมห้องเรียน");
      }
    });
  };

  // Handle Scan Success
  const handleScanSuccess = (code: string) => {
    setShowScanner(false);
    setInviteCode(code);
    // Auto submit the join request
    handleJoinClass(undefined, code);
  };

  return (
    <div className="min-h-screen lg:min-h-full bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-6 sm:py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Google Classroom-style Minimal Top Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 font-heading">
              ชั้นเรียน
            </h1>
            {classrooms.length > 0 && (
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                ({classrooms.length})
              </span>
            )}
          </div>

          {user.role === "TEACHER" ? (
            <Button
              variant="ghost"
              onClick={() => {
                setError(null);
                setShowCreateModal(true);
              }}
              className="h-9 px-3.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300 font-bold text-xs sm:text-sm gap-1.5 cursor-pointer"
            >
              <Plus className="size-4 stroke-[2.5px]" />
              <span>เพิ่มชั้นเรียน</span>
            </Button>
          ) : user.role === "ADMIN" ? null : (
            <Button
              variant="ghost"
              onClick={() => {
                setError(null);
                setShowJoinModal(true);
              }}
              className="h-9 px-3.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300 font-bold text-xs sm:text-sm gap-1.5 cursor-pointer"
            >
              <Plus className="size-4 stroke-[2.5px]" />
              <span>เข้าร่วมชั้นเรียน</span>
            </Button>
          )}
        </div>

        {/* Classrooms Grid */}
        {classrooms.length === 0 ? (
            <Card className="bg-white dark:bg-zinc-900/50 border-dashed border-zinc-300 dark:border-zinc-800 text-center p-12 rounded-2xl">
              <FolderOpen className="size-12 text-zinc-400 dark:text-zinc-600 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-zinc-600 dark:text-zinc-400">ยังไม่มีชั้นเรียนในตอนนี้</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-[340px] mx-auto">
                {user.role === "TEACHER"
                  ? "เริ่มต้นด้วยการสร้างชั้นเรียนใหม่ เพื่อแจกรหัสชั้นเรียนให้แก่ผู้เรียนของคุณ"
                  : user.role === "ADMIN"
                  ? "ยังไม่มีชั้นเรียนในระบบ ผู้สอนจะเป็นผู้สร้างชั้นเรียน"
                  : "กรอกรหัสเชิญชวนชั้นเรียน หรือสแกน QR Code จากอาจารย์ของคุณเพื่อเข้าเรียน"}
              </p>
              <div className="mt-5 flex justify-center">
                {user.role === "TEACHER" ? (
                  <Button onClick={() => setShowCreateModal(true)} variant="outline" className="border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-xs cursor-pointer">
                    สร้างชั้นเรียนห้องแรก
                  </Button>
                ) : user.role === "ADMIN" ? null : (
                  <div className="flex gap-2">
                    <Button onClick={() => setShowJoinModal(true)} variant="outline" className="border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-xs cursor-pointer">
                      กรอกรหัสเข้าร่วม
                    </Button>
                    <Button onClick={() => { setShowJoinModal(true); setShowScanner(true); }} variant="outline" className="border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-xs gap-1 cursor-pointer">
                      <QrCode className="size-3.5" />
                      <span>สแกนกล้อง</span>
                    </Button>
                  </div>
                )}
              </div>
            </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {classrooms.map((cls) => {
              const palette = getClassroomCoverPalette(cls.id);
              return (
                <Card
                  key={cls.id}
                  className="group bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/40 transition-all duration-200 rounded-xl overflow-hidden shadow-xs hover:shadow-md flex flex-col py-0 gap-0"
                >
                  {/* 1. Top Cover Header (Clickable -> Classroom Detail) */}
                  <Link
                    href={`/classroom/${cls.id}`}
                    className={`relative block overflow-hidden bg-gradient-to-br ${palette.gradientClass} text-white px-4 py-4 h-[106px]`}
                  >
                    <ClassroomCoverArtwork seed={cls.id} compact />
                    <div className="relative z-10 flex flex-col justify-between h-full">
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold text-white group-hover:underline truncate font-heading leading-snug">
                          {cls.name}
                        </h2>
                        <p className="text-xs text-zinc-200/85 truncate mt-0.5">
                          {cls.description ||
                            (user.role === "LEARNER"
                              ? `ผู้สอน: ${cls.teacher?.name || "ไม่ระบุ"}`
                              : "ห้องเรียนอิเล็กทรอนิกส์")}
                        </p>
                      </div>
                    </div>
                  </Link>

                  {/* 2. Middle Clean Body */}
                  <Link
                    href={`/classroom/${cls.id}`}
                    className="flex-1 min-h-[110px] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {user.role !== "LEARNER" ? (
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="size-3.5 text-zinc-400" />
                            <span>ผู้เรียน {cls._count?.enrollments || 0} คน</span>
                          </span>
                          <span className="text-zinc-300 dark:text-zinc-700">•</span>
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen className="size-3.5 text-zinc-400" />
                            <span>งาน {cls._count?.assignments || 0} ชุด</span>
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="text-zinc-700 dark:text-zinc-300 font-medium">
                            ผู้สอน: {cls.teacher?.name || "ไม่ระบุ"}
                          </div>
                          <div className="inline-flex items-center gap-1.5 text-zinc-500">
                            <BookOpen className="size-3.5 text-zinc-400" />
                            <span>แบบฝึกหัดทั้งหมด {cls._count?.assignments || 0} ชุด</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {user.role === "TEACHER" && (
                      <div className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                        รหัส: <span className="font-bold text-zinc-600 dark:text-zinc-300">{cls.code}</span>
                      </div>
                    )}
                  </Link>

                  {/* 3. Bottom Action Icon Bar (Google Classroom style) */}
                  <div className="h-12 px-2.5 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-end gap-1">
                    {user.role === "TEACHER" && (
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(e, cls.code)}
                        className="size-9 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title={
                          copiedCode === cls.code
                            ? "คัดลอกรหัสแล้ว!"
                            : `คัดลอกรหัสชั้นเรียน (${cls.code})`
                        }
                      >
                        {copiedCode === cls.code ? (
                          <Check className="size-4 text-emerald-500" />
                        ) : (
                          <Copy className="size-4" />
                        )}
                      </button>
                    )}

                    <Link
                      href={`/classroom/${cls.id}?tab=${
                        user.role === "TEACHER" || user.role === "ADMIN"
                          ? "grades"
                          : "leaderboard"
                      }`}
                      className="size-9 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      title={
                        user.role === "TEACHER" || user.role === "ADMIN"
                          ? "เปิดสมุดคะแนน (Gradebook)"
                          : "ดูอันดับและคะแนน"
                      }
                    >
                      <TrendingUp className="size-4" />
                    </Link>

                    <Link
                      href={`/classroom/${cls.id}?tab=assignments`}
                      className="size-9 rounded-full flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      title="เปิดงานของชั้นเรียน"
                    >
                      <Folder className="size-4" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {user.role === "LEARNER" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/50 p-4 sm:p-5">
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 shrink-0">
                <Presentation className="size-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  คุณเป็นอาจารย์ผู้สอนหรือไม่?
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  ส่งคำขออัปเกรดบัญชีเป็น ผู้สอน เพื่อสร้างห้องเรียน มอบหมายงาน และคุมสอบแบบ Real-time ได้ฟรี
                </p>
              </div>
            </div>
            <TeacherRequestTrigger
              defaultName={user.name}
              defaultEmail={user.email}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-bold border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 shrink-0 cursor-pointer"
            >
              <GraduationCap className="size-3.5 mr-1.5" />
              ขอเปิดสิทธิ์ผู้สอน
            </TeacherRequestTrigger>
          </div>
        )}

        {/* MODAL: CREATE CLASSROOM */}
        {showCreateModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/75 dark:bg-black/75 backdrop-blur-sm p-4">
            <Card className="w-full max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl">
              <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <CardTitle className="text-base font-bold text-indigo-400 flex items-center gap-2">
                  <Presentation className="size-5" />
                  <span>สร้างห้องเรียนใหม่</span>
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                  ระบุรายละเอียดห้องเรียนเพื่อเชิญชวนผู้เรียนเข้าร่วม
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleCreateClass} className="space-y-4">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">ชื่อห้องเรียน / วิชารหัสสี</Label>
                    <Input
                      id="name"
                      name="name"
                      placeholder="เช่น แลปวงจรไฟฟ้า, อิเล็กทรอนิกส์เบื้องต้น"
                      className="bg-zinc-50/60 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 h-10 text-xs focus:ring-zinc-750/50"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="description" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">รายละเอียด (ระบุหรือไม่ก็ได้)</Label>
                    <textarea
                      id="description"
                      name="description"
                      placeholder="เช่น ข้อมูลการเรียนแถบสีตัวต้านทาน 4/5 แถบสี"
                      rows={3}
                      className="w-full p-2.5 text-xs rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-750/50 hover:bg-white/60 dark:hover:bg-zinc-900/60 transition-all duration-200"
                    />
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowCreateModal(false)}
                      className="h-9 px-4 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      ยกเลิก
                    </Button>
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs cursor-pointer rounded-lg shadow-sm"
                    >
                      {isPending ? (
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="size-3.5 animate-spin" />
                          กำลังสร้าง...
                        </span>
                      ) : (
                        "สร้างห้องเรียน"
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* MODAL: JOIN CLASSROOM */}
        {showJoinModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/75 dark:bg-black/75 backdrop-blur-sm p-4">
            <Card className="w-full max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl">
              <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <CardTitle className="text-base font-bold text-indigo-400 flex items-center gap-2">
                  <GraduationCap className="size-5" />
                  <span>เข้าร่วมชั้นเรียน</span>
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                  กรอกรหัสห้องเรียน 6 หลัก หรือ สแกน QR Code จากเครื่องอาจารย์ผู้สอน
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleJoinClass} className="space-y-4">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                  
                  <div className="space-y-1.5">
                    <Label htmlFor="code" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">รหัสเข้าห้องเรียน</Label>
                    <div className="flex gap-2">
                      <Input
                        id="code"
                        placeholder="เช่น AB12CD"
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                        maxLength={6}
                        className="bg-zinc-50/60 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 h-11 text-center font-mono font-bold tracking-wider text-base focus:ring-zinc-750/50"
                        required
                      />
                      <Button
                        type="button"
                        onClick={() => setShowScanner(true)}
                        variant="outline"
                        className="h-11 px-3 border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 gap-1 text-xs"
                        title="เปิดกล้องสแกนคิวอาร์โค้ด"
                      >
                        <QrCode className="size-4 text-indigo-400" />
                        <span>สแกนกล้อง</span>
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowJoinModal(false)}
                      className="h-9 px-4 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      ยกเลิก
                    </Button>
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs cursor-pointer rounded-lg shadow-sm"
                    >
                      {isPending ? (
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="size-3.5 animate-spin" />
                          กำลังตรวจสอบ...
                        </span>
                      ) : (
                        "เข้าร่วมห้องเรียน"
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* COMPONENT: CAMERA QR SCANNER */}
        {showScanner && (
          <QRScanner
            onScan={handleScanSuccess}
            onClose={() => setShowScanner(false)}
          />
        )}

      </div>
    </div>
  );
}
