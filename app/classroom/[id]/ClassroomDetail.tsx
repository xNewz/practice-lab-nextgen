"use client";

import React, { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createAssignmentAction,
  updateClassroomAction,
  deleteClassroomAction,
  updateAssignmentAction,
  deleteAssignmentAction
} from "@/app/actions/classroom";
import { COLOR_MAP } from "@/lib/resistor";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen,
  Users,
  Plus,
  QrCode,
  Copy,
  Check,
  Calendar,
  CheckCircle2,
  Play,
  ArrowRight,
  ShieldAlert,
  Loader2,
  ChevronRight,
  UserCheck,
  Clock,
  Settings,
  Trash2,
  MoreVertical,
  BarChart,
  Download,
  PieChart,
  Activity,
  AlertTriangle,
  X,
  Trophy,
  Info,
  Pencil,
  Maximize2,
  ClipboardList,
  Link2,
  Sparkles,
} from "lucide-react";
import { StudentStatsModal } from "@/components/StudentStatsModal";
import { LeaderboardTab } from "./LeaderboardTab";
import ResistorPreview from "@/components/ResistorPreview";
import MultimeterPreview from "@/components/MultimeterPreview";

import { downloadGradebookCsv } from "@/lib/exportCsv";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";

interface ClassroomDetailProps {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
    role: "LEARNER" | "TEACHER" | "ADMIN";
  };
  classroom: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    teacher: { name: string; image?: string | null };
  };
  assignments: any[];
  enrollments: any[];
  submissions: any[]; // Submissions related to this classroom
}

export default function ClassroomDetail({
  user,
  classroom,
  assignments,
  enrollments,
  submissions,
}: ClassroomDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [activeTab, setActiveTab] = useState("stream");
  const [showBannerInfo, setShowBannerInfo] = useState(false);
  const [assignmentFilter, setAssignmentFilter] = useState<"ALL" | "QUIZ" | "EXAM">("ALL");
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [isExamMode, setIsExamMode] = useState(false);
  const [assignmentType, setAssignmentType] = useState("RESISTOR");
  // Assignment Edit & Delete states
  const [showEditAssignmentModal, setShowEditAssignmentModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<any>(null);
  const [editAssignmentType, setEditAssignmentType] = useState("RESISTOR");
  const [showDeleteAssignmentModal, setShowDeleteAssignmentModal] = useState(false);
  const [deletingAssignment, setDeletingAssignment] = useState<any>(null);

  const [showQrModal, setShowQrModal] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [joinUrl, setJoinUrl] = useState("");

  const [error, setError] = useState<string | null>(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [selectedStatsStudent, setSelectedStatsStudent] = useState<{ id: string; name: string; badges?: { badgeId: string }[] } | null>(null);
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analyzingAssignment, setAnalyzingAssignment] = useState<any | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [editName, setEditName] = useState(classroom.name);
  const [editDescription, setEditDescription] = useState(classroom.description || "");

  // Handle Edit Classroom
  const handleEditClassroom = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await updateClassroomAction(classroom.id, editName, editDescription);
      if (res.success) {
        setShowEditModal(false);
        router.refresh();
      } else {
        setError(res.error || "ไม่สามารถแก้ไขห้องเรียนได้");
      }
    });
  };

  // Handle Delete Classroom
  const handleDeleteClassroom = () => {
    if (deleteConfirmText !== "DELETE") return;
    setError(null);

    startTransition(async () => {
      const res = await deleteClassroomAction(classroom.id, deleteConfirmText);
      if (res.success) {
        setShowDeleteModal(false);
        router.push("/classroom");
        router.refresh();
      } else {
        setError(res.error || "ไม่สามารถลบห้องเรียนได้");
      }
    });
  };

  // Set join URL client-side
  useEffect(() => {
    if (typeof window !== "undefined") {
      setJoinUrl(`${window.location.origin}/classroom?code=${classroom.code}`);
    }
  }, [classroom.code]);

  // Copy Code
  const handleCopyCode = () => {
    navigator.clipboard.writeText(classroom.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Copy Link
  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Handle Assign Quiz
  const handleAssignQuiz = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("classroomId", classroom.id);
    
    startTransition(async () => {
      const res = await createAssignmentAction(null, formData);
      if (res.success) {
        setShowAssignModal(false);
        router.refresh();
      } else {
        setError(res.error || "ไม่สามารถมอบหมายงานได้");
      }
    });
  };

  // Handle Edit Assignment
  const handleEditAssignment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!editingAssignment) return;

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateAssignmentAction(editingAssignment.id, formData);
      if (res.success) {
        setShowEditAssignmentModal(false);
        setEditingAssignment(null);
        router.refresh();
      } else {
        setError(res.error || "ไม่สามารถแก้ไขแบบฝึกหัดได้");
      }
    });
  };

  // Handle Delete Assignment
  const handleDeleteAssignment = () => {
    if (!deletingAssignment) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteAssignmentAction(deletingAssignment.id);
      if (res.success) {
        setShowDeleteAssignmentModal(false);
        setDeletingAssignment(null);
        router.refresh();
      } else {
        setError(res.error || "ไม่สามารถลบแบบฝึกหัดได้");
      }
    });
  };

  const getSubmissionsForAssignment = (assignmentId: string) => {
    return submissions.filter((s) => s.assignmentId === assignmentId);
  };

  const getStudentSubmission = (assignmentId: string, studentId: string) => {
    return submissions.find((s) => s.assignmentId === assignmentId && s.studentId === studentId);
  };

  // --- Dashboard Data Computations (Teacher Only) ---
  const { dashboardData, commonMistakes, overallAvgPercent, overallSubmissionRate } = React.useMemo(() => {
    if (user.role !== "TEACHER" && user.role !== "ADMIN") return { dashboardData: [], commonMistakes: [], overallAvgPercent: 0, overallSubmissionRate: 0 };

    // 1. Chart Data & Overalls
    let totalScore = 0;
    let totalMaxScore = 0;
    let totalPossibleSubmissions = assignments.length * enrollments.length;
    let totalActualSubmissions = 0;

    const chartData = assignments.map(asg => {
      const subs = submissions.filter(s => s.assignmentId === asg.id);
      let avgPercent = 0;
      totalActualSubmissions += subs.length;

      if (subs.length > 0) {
        const asgTotalRaw = subs.reduce((sum, s) => sum + s.score, 0);
        totalScore += asgTotalRaw;
        totalMaxScore += subs.length * asg.questionCount;
        avgPercent = Math.round((asgTotalRaw / (subs.length * asg.questionCount)) * 100);
      }
      return {
        name: asg.title.length > 15 ? asg.title.substring(0, 15) + "..." : asg.title,
        fullTitle: asg.title,
        avgPercent,
        submissions: subs.length,
        totalEnrolled: enrollments.length
      };
    });

    const oAvg = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
    const oRate = totalPossibleSubmissions > 0 ? Math.round((totalActualSubmissions / totalPossibleSubmissions) * 100) : 0;

    // 2. Common Mistakes Analysis
    const mistakeCounts: Record<string, { count: number, formatted: string, colors: string[] }> = {};

    submissions.forEach(sub => {
      if (!sub.answers) return;
      try {
        let parsedAnswers = [];
        if (typeof sub.answers === 'string') {
          parsedAnswers = JSON.parse(sub.answers);
        } else if (Array.isArray(sub.answers)) {
          parsedAnswers = sub.answers;
        }

        parsedAnswers.forEach((ans: any) => {
          if (!ans.isCorrect && ans.question && !ans.isTimeout) {
            const key = ans.question.formatted;
            if (!mistakeCounts[key]) {
              mistakeCounts[key] = {
                count: 0,
                formatted: ans.question.formatted,
                colors: ans.question.colors || []
              };
            }
            mistakeCounts[key].count += 1;
          }
        });
      } catch (e) {
        // parsing error
      }
    });

    const sortedMistakes = Object.values(mistakeCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // top 5

    return {
      dashboardData: chartData,
      commonMistakes: sortedMistakes,
      overallAvgPercent: oAvg,
      overallSubmissionRate: oRate
    };
  }, [assignments, submissions, enrollments, user.role]);

  const mistakeAnalysis = React.useMemo(() => {
    if (!analyzingAssignment) return [];

    const assignmentSubmissions = submissions.filter(s => s.assignmentId === analyzingAssignment.id);
    
    const mistakeCounts: Record<string, { 
      question: any;
      totalWrong: number;
      wrongAnswers: Record<string, number>; 
    }> = {};

    assignmentSubmissions.forEach(sub => {
      if (!sub.answers) return;
      try {
        let parsedAnswers = [];
        if (typeof sub.answers === 'string') {
          parsedAnswers = JSON.parse(sub.answers);
        } else if (Array.isArray(sub.answers)) {
          parsedAnswers = sub.answers;
        }

        parsedAnswers.forEach((ans: any) => {
          if (!ans.isCorrect && ans.question && !ans.isTimeout) {
            const q = ans.question;
            const qKey = q.colors 
              ? `resistor-${q.bands}-${q.colors.join(',')}` 
              : `multimeter-${q.multimeterData?.range?.name || 'unknown'}-${q.multimeterData?.pointerValue || '0'}`;

            if (!mistakeCounts[qKey]) {
              mistakeCounts[qKey] = {
                question: q,
                totalWrong: 0,
                wrongAnswers: {}
              };
            }

            mistakeCounts[qKey].totalWrong += 1;

            const userAns = ans.userAnswer ? ans.userAnswer.trim() : "ว่าง/ไม่ตอบ";
            mistakeCounts[qKey].wrongAnswers[userAns] = (mistakeCounts[qKey].wrongAnswers[userAns] || 0) + 1;
          }
        });
      } catch (e) {
        console.error("Error parsing submission answers:", e);
      }
    });

    // Convert to sorted array
    return Object.values(mistakeCounts)
      .sort((a, b) => b.totalWrong - a.totalWrong);
  }, [analyzingAssignment, submissions]);

  const isStaff = user.role === "TEACHER" || user.role === "ADMIN";

  // Upcoming assignments for the "เร็วๆ นี้" left sidebar card
  const upcomingAssignments = React.useMemo(() => {
    const now = new Date();
    return assignments
      .filter((a) => {
        if (!a.dueDate) return false;
        const due = new Date(a.dueDate);
        if (due <= now) return false;
        if (user.role === "LEARNER") {
          const submitted = submissions.some(
            (s) => s.assignmentId === a.id && s.studentId === user.id
          );
          if (submitted) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 3);
  }, [assignments, submissions, user.id, user.role]);

  const filteredAssignments = React.useMemo(() => {
    if (assignmentFilter === "EXAM") return assignments.filter((a) => a.isExam);
    if (assignmentFilter === "QUIZ") return assignments.filter((a) => !a.isExam);
    return assignments;
  }, [assignments, assignmentFilter]);

  const completedCountForLearner = React.useMemo(() => {
    if (isStaff) return 0;
    return assignments.filter((a) =>
      submissions.some((s) => s.assignmentId === a.id && s.studentId === user.id)
    ).length;
  }, [assignments, submissions, user.id, isStaff]);

  const navTabs = [
    { id: "stream", label: "ฟอรัม" },
    { id: "assignments", label: "งานของชั้นเรียน" },
    { id: "people", label: "บุคคล" },
    ...(isStaff ? [{ id: "grades", label: "คะแนน" }] : []),
    { id: "leaderboard", label: "กระดานผู้นำ" },
  ];

  return (
    <div className="min-h-screen lg:min-h-full bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 pb-14">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full gap-0">
        {/* Google Classroom-style Top Sub-Header Bar */}
        <div className="w-full sticky top-12 z-20 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md">
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Underline Tabs */}
            <TabsList
              variant="line"
              className="group-data-horizontal/tabs:h-12 h-12 p-0 gap-1 sm:gap-2 rounded-none bg-transparent border-0"
            >
              {navTabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="flex-none h-12 px-3 sm:px-4 rounded-none border-0 text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 data-active:text-indigo-600 dark:data-active:text-indigo-400 data-active:bg-transparent! dark:data-active:bg-transparent! after:bg-indigo-500 after:h-[2.5px] group-data-horizontal/tabs:after:bottom-0 cursor-pointer whitespace-nowrap"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Right Quick Action Icons (matching Classroom top-right icons) */}
            <div className="flex items-center gap-1 shrink-0">
              <Button
                onClick={handleCopyCode}
                variant="ghost"
                size="icon"
                className="size-9 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title={copiedCode ? "คัดลอกรหัสแล้ว!" : `คัดลอกรหัสชั้นเรียน (${classroom.code})`}
              >
                {copiedCode ? (
                  <Check className="size-4 text-emerald-500" />
                ) : (
                  <Copy className="size-4" />
                )}
              </Button>

              <Button
                onClick={() => setShowQrModal(true)}
                variant="ghost"
                size="icon"
                className="size-9 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="แสดง QR Code เข้าชั้นเรียน"
              >
                <QrCode className="size-4" />
              </Button>

              {isStaff && (
                <div className="relative">
                  <Button
                    onClick={() => setShowSettingsDropdown(!showSettingsDropdown)}
                    variant="ghost"
                    size="icon"
                    className="size-9 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    title="ตั้งค่าชั้นเรียน"
                  >
                    <Settings className="size-4" />
                  </Button>

                  {showSettingsDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowSettingsDropdown(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1.5 shadow-2xl z-20 animate-[slideDown_0.15s_ease-out]">
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setShowEditModal(true);
                            setShowSettingsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <Pencil className="size-3.5 text-zinc-500" />
                          <span>แก้ไขข้อมูลชั้นเรียน</span>
                        </button>
                        <div className="h-px bg-zinc-200 dark:bg-zinc-800 my-1" />
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setDeleteConfirmText("");
                            setShowDeleteModal(true);
                            setShowSettingsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <Trash2 className="size-3.5" />
                          <span>ลบชั้นเรียน</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Container */}
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6">
          {/* ========================================================== */}
          {/* TAB 1: ฟอรัม (STREAM) — Google Classroom Layout            */}
          {/* ========================================================== */}
          <TabsContent value="stream" className="w-full space-y-6 outline-none mt-0">
            {/* Classroom Hero Banner */}
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-gradient-to-br from-zinc-900 via-indigo-950 to-zinc-950 text-white shadow-sm">
              {/* Subtle Electronics Vector Art on the right (matching Classroom banner vibe) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 420 200"
                className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-25 sm:opacity-35 select-none"
                fill="none"
              >
                <circle cx="340" cy="45" r="78" fill="url(#crGlow)" />
                {/* Circuit traces */}
                <path
                  d="M40 155 H130 L155 130 H230 M190 130 V90 L215 65 H310 M265 155 H360"
                  stroke="#818cf8"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="130" cy="155" r="4" fill="#a5b4fc" />
                <circle cx="230" cy="130" r="4" fill="#fbbf24" />
                <circle cx="310" cy="65" r="4" fill="#34d399" />
                {/* Stylized Resistor */}
                <rect x="245" y="102" width="110" height="36" rx="14" fill="#27272a" stroke="#6366f1" strokeWidth="2" />
                <rect x="266" y="103" width="9" height="34" fill="#f59e0b" />
                <rect x="284" y="103" width="9" height="34" fill="#8b5cf6" />
                <rect x="302" y="103" width="9" height="34" fill="#ef4444" />
                <rect x="328" y="103" width="9" height="34" fill="#eab308" />
                <line x1="215" y1="120" x2="245" y2="120" stroke="#94a3b8" strokeWidth="3" />
                <line x1="355" y1="120" x2="390" y2="120" stroke="#94a3b8" strokeWidth="3" />
                {/* Oscilloscope sine wave */}
                <path
                  d="M120 55 Q140 20 160 55 T200 55 T240 55"
                  stroke="#34d399"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <defs>
                  <radialGradient id="crGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(340 45) rotate(90) scale(78)">
                    <stop stopColor="#6366f1" stopOpacity="0.6" />
                    <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
                  </radialGradient>
                </defs>
              </svg>

              <div className="relative z-10 flex flex-col justify-between min-h-[180px] sm:min-h-[210px] p-6 sm:p-8">
                {/* Top Breadcrumb Pill */}
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/classroom"
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300/80 hover:text-white transition-colors"
                  >
                    <span>ห้องเรียนทั้งหมด</span>
                    <ChevronRight className="size-3" />
                    <span className="text-white/95 truncate max-w-[200px]">{classroom.name}</span>
                  </Link>
                </div>

                {/* Bottom Title + Action Circles */}
                <div className="flex items-end justify-between gap-4 pt-8">
                  <div className="space-y-1.5 min-w-0">
                    <h1 className="text-2xl sm:text-4xl font-black tracking-tight font-heading text-white leading-tight truncate">
                      {classroom.name}
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-200/85 line-clamp-1 max-w-xl">
                      {classroom.description || `ผู้สอน: ${classroom.teacher.name}`}
                    </p>
                  </div>

                  {/* Bottom-Right Circle Buttons (Pencil & Info like Google Classroom) */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setShowEditModal(true);
                        }}
                        className="size-9 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                        title="แก้ไขข้อมูลชั้นเรียน"
                      >
                        <Pencil className="size-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowBannerInfo(!showBannerInfo)}
                      className={`size-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${
                        showBannerInfo
                          ? "bg-white text-zinc-900 border-white"
                          : "bg-white/15 hover:bg-white/25 text-white border-white/20"
                      }`}
                      title="รายละเอียดชั้นเรียน"
                    >
                      <Info className="size-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Expandable Banner Info Drawer */}
              {showBannerInfo && (
                <div className="relative z-10 border-t border-white/15 bg-black/35 backdrop-blur-md px-6 sm:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                      อาจารย์ผู้สอน
                    </div>
                    <div className="font-semibold text-white">{classroom.teacher.name}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                      รหัสชั้นเรียน
                    </div>
                    <div className="font-mono font-bold text-indigo-300">{classroom.code}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                      สมาชิก & งาน
                    </div>
                    <div className="font-semibold text-white">
                      {enrollments.length} ผู้เรียน • {assignments.length} งาน
                    </div>
                  </div>
                  {classroom.description && (
                    <div className="sm:col-span-3 pt-2 border-t border-white/10">
                      <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">
                        คำอธิบายชั้นเรียน
                      </div>
                      <p className="text-zinc-200 leading-relaxed">{classroom.description}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Google Classroom 2-Column Stream Body */}
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
              {/* LEFT RAIL: รหัสชั้นเรียน + เร็วๆ นี้ */}
              <div className="space-y-4">
                {/* Class Code Card */}
                <Card className="bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xs py-0 gap-0">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        รหัสชั้นเรียน
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="size-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title={copiedLink ? "คัดลอกลิงก์เชิญแล้ว!" : "คัดลอกลิงก์เชิญเข้าห้องเรียน"}
                      >
                        {copiedLink ? (
                          <Check className="size-3.5 text-emerald-500" />
                        ) : (
                          <Link2 className="size-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="font-mono text-2xl font-black tracking-wider text-indigo-600 dark:text-indigo-400 hover:opacity-80 transition-opacity cursor-pointer text-left"
                        title="คลิกเพื่อคัดลอกรหัส"
                      >
                        {classroom.code}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="size-8 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer shrink-0"
                        title="ขยายรหัส / แสดง QR Code"
                      >
                        <Maximize2 className="size-4" />
                      </button>
                    </div>

                    {copiedCode && (
                      <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        คัดลอกรหัสแล้ว
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Upcoming Card ("เร็วๆ นี้") */}
                <Card className="bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xs py-0 gap-0">
                  <CardContent className="p-4 space-y-3">
                    <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      เร็วๆ นี้
                    </div>

                    {upcomingAssignments.length === 0 ? (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        ไม่มีงานที่ครบกำหนดเร็วๆ นี้
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {upcomingAssignments.map((asg) => (
                          <div key={asg.id} className="space-y-0.5">
                            <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                              ครบกำหนด{" "}
                              {new Date(asg.dueDate).toLocaleDateString("th-TH", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              น.
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab("assignments")}
                              className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-1 text-left cursor-pointer transition-colors"
                            >
                              {asg.title}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setActiveTab("assignments")}
                        className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        ดูทั้งหมด
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* RIGHT STREAM COLUMN */}
              <div className="space-y-4 min-w-0">
                {/* Action Pill Bar (matching Google Classroom "ประกาศใหม่" bar) */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {user.role === "TEACHER" && (
                      <Button
                        onClick={() => {
                          setError(null);
                          setShowAssignModal(true);
                        }}
                        className="h-9 px-4 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="size-4 stroke-[2.5px]" />
                        <span>มอบหมายงานใหม่</span>
                      </Button>
                    )}

                    {isStaff ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setActiveTab("grades")}
                        className="h-9 px-3.5 rounded-full text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 gap-1.5 cursor-pointer"
                      >
                        <PieChart className="size-3.5" />
                        <span>ดูสถิติ & คะแนน ({overallAvgPercent}%)</span>
                      </Button>
                    ) : (
                      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                        <CheckCircle2 className="size-3.5 text-emerald-500" />
                        <span>
                          ส่งงานแล้ว {completedCountForLearner} / {assignments.length} ชุด
                        </span>
                      </div>
                    )}
                  </div>

                  {isStaff && (
                    <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      ผู้เรียน {enrollments.length} คน • ส่งงานแล้ว {overallSubmissionRate}%
                    </div>
                  )}
                </div>

                {/* Stream Feed Cards */}
                {assignments.length === 0 ? (
                  <Card className="bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs">
                    <CardContent className="p-8 sm:p-10 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
                      <div className="size-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Sparkles className="size-8 text-indigo-500" />
                      </div>
                      <div className="space-y-2 flex-1">
                        <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                          นี่คือส่วนฟอรัมของชั้นเรียน
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-md">
                          {user.role === "TEACHER"
                            ? "เมื่อคุณมอบหมายแบบฝึกหัดหรือเปิดโหมดสอบ งานจะแสดงบนฟอรัมนี้อัตโนมัติเพื่อให้นักเรียนเข้าทำได้ทันที"
                            : "แบบฝึกหัดและแบบทดสอบใหม่ที่อาจารย์มอบหมายจะแสดงที่นี่โดยอัตโนมัติ"}
                        </p>
                        {user.role === "TEACHER" && (
                          <div className="pt-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setError(null);
                                setShowAssignModal(true);
                              }}
                              className="h-9 px-4 rounded-full border-zinc-300 dark:border-zinc-700 text-xs font-semibold gap-1.5 cursor-pointer"
                            >
                              <Plus className="size-3.5" />
                              <span>สร้างแบบฝึกหัดชุดแรก</span>
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {assignments.map((assignment) => {
                      const subCount = getSubmissionsForAssignment(assignment.id);
                      const mySub =
                        user.role === "LEARNER"
                          ? subCount.find((s) => s.studentId === user.id)
                          : null;
                      const isPastDue = assignment.dueDate
                        ? new Date() > new Date(assignment.dueDate)
                        : false;

                      return (
                        <Card
                          key={assignment.id}
                          className="bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/40 transition-all rounded-xl shadow-xs py-0 gap-0"
                        >
                          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div
                                className={`size-10 rounded-full flex items-center justify-center shrink-0 ${
                                  assignment.isExam
                                    ? "bg-red-500/15 text-red-500 dark:text-red-400"
                                    : "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                                }`}
                              >
                                {assignment.isExam ? (
                                  <ShieldAlert className="size-5" />
                                ) : (
                                  <ClipboardList className="size-5" />
                                )}
                              </div>

                              <div className="min-w-0 space-y-1">
                                <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                                  <span className="font-medium text-zinc-500 dark:text-zinc-400">
                                    {classroom.teacher.name} โพสต์
                                    {assignment.isExam ? "ข้อสอบ" : "งาน"}ใหม่:{" "}
                                  </span>
                                  <span>{assignment.title}</span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                  <span>
                                    {new Date(assignment.createdAt).toLocaleDateString("th-TH", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>
                                  <span>•</span>
                                  <span>{assignment.questionCount} ข้อ</span>
                                  {assignment.dueDate && (
                                    <>
                                      <span>•</span>
                                      <span
                                        className={
                                          isPastDue
                                            ? "text-red-500 dark:text-red-400 font-semibold"
                                            : "text-zinc-600 dark:text-zinc-300 font-medium"
                                        }
                                      >
                                        ครบกำหนด{" "}
                                        {new Date(assignment.dueDate).toLocaleDateString(
                                          "th-TH",
                                          { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
                                        )}{" "}
                                        น.
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 justify-end">
                              {isStaff ? (
                                <>
                                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
                                    ส่งแล้ว {subCount.length}/{enrollments.length}
                                  </span>
                                  {assignment.isExam && (
                                    <Link
                                      href={`/classroom/${classroom.id}/exam/${assignment.id}/monitor`}
                                    >
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 px-2.5 border-red-500/30 text-red-500 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer gap-1"
                                      >
                                        <Activity className="size-3.5" />
                                        <span>Monitor</span>
                                      </Button>
                                    </Link>
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setActiveTab("assignments")}
                                    className="h-8 px-3 border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer"
                                  >
                                    จัดการ
                                  </Button>
                                </>
                              ) : mySub ? (
                                <Link
                                  href={`/classroom/${classroom.id}/assignment/${assignment.id}/submission/${mySub.id}`}
                                >
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-3 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-xs font-semibold cursor-pointer gap-1.5"
                                  >
                                    <CheckCircle2 className="size-3.5" />
                                    <span>
                                      {mySub.score}/{assignment.questionCount} • ดูเฉลย
                                    </span>
                                  </Button>
                                </Link>
                              ) : isPastDue && !assignment.allowLate ? (
                                <Badge
                                  variant="secondary"
                                  className="text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                                >
                                  ปิดรับส่งแล้ว
                                </Badge>
                              ) : (
                                <Link
                                  href={`/classroom/${classroom.id}/${
                                    assignment.isExam ? "exam" : "assignment"
                                  }/${assignment.id}`}
                                >
                                  <Button
                                    size="sm"
                                    className={`h-8 px-3.5 text-xs font-bold rounded-lg gap-1.5 cursor-pointer ${
                                      assignment.isExam
                                        ? "bg-red-600 hover:bg-red-500 text-white"
                                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
                                    }`}
                                  >
                                    <Play className="size-3 fill-current" />
                                    <span>{assignment.isExam ? "เข้าห้องสอบ" : "เริ่มทำ"}</span>
                                  </Button>
                                </Link>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ========================================================== */}
          {/* TAB 2: งานของชั้นเรียน (CLASSWORK / ASSIGNMENTS)           */}
          {/* ========================================================== */}
          <TabsContent value="assignments" className="w-full space-y-5 outline-none mt-0">
            {/* Header section with Create button & Filter pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 flex-wrap">
                {user.role === "TEACHER" && (
                  <Button
                    onClick={() => {
                      setError(null);
                      setShowAssignModal(true);
                    }}
                    className="h-9 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-full gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="size-4 stroke-[2.5px]" />
                    <span>สร้างงาน</span>
                  </Button>
                )}

                <div className="inline-flex items-center p-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  {[
                    { id: "ALL", label: `ทั้งหมด (${assignments.length})` },
                    {
                      id: "QUIZ",
                      label: `แบบฝึกหัด (${assignments.filter((a) => !a.isExam).length})`,
                    },
                    {
                      id: "EXAM",
                      label: `โหมดสอบ (${assignments.filter((a) => a.isExam).length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setAssignmentFilter(f.id as "ALL" | "QUIZ" | "EXAM")}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        assignmentFilter === f.id
                          ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                          : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredAssignments.length === 0 ? (
              <Card className="bg-white dark:bg-zinc-900/50 border-dashed border-zinc-300 dark:border-zinc-800 text-center p-12 rounded-2xl">
                <BookOpen className="size-10 text-zinc-400 dark:text-zinc-600 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                  ยังไม่มีการมอบหมายแบบฝึกหัด
                </h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-[280px] mx-auto">
                  {user.role === "TEACHER"
                    ? "มอบหมายโจทย์แบบทดสอบชุดแรกให้นักเรียนเพื่อวัดทักษะความต้านทาน"
                    : "ห้องเรียนนี้ยังไม่มีการสั่งแบบฝึกหัดในขณะนี้"}
                </p>
              </Card>
            ) : (
              <div className="space-y-3.5">
                {filteredAssignments.map((assignment) => {
                  const subCount = getSubmissionsForAssignment(assignment.id);
                  const mySub =
                    user.role === "LEARNER"
                      ? subCount.find((s) => s.studentId === user.id)
                      : null;
                  const isPastDue = assignment.dueDate
                    ? new Date() > new Date(assignment.dueDate)
                    : false;

                  return (
                    <Card
                      key={assignment.id}
                      className="bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/40 transition-all rounded-xl overflow-hidden shadow-xs py-0 gap-0"
                    >
                      <div className="p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                              {assignment.isExam && (
                                <span title="โหมดสอบ">
                                  <ShieldAlert className="size-4 text-red-500 dark:text-red-400" />
                                </span>
                              )}
                              {assignment.title}
                            </h3>
                            {assignment.isExam && (
                              <Badge
                                variant="outline"
                                className="border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] py-0 px-2.5 h-5 rounded-full font-bold"
                              >
                                โหมดสอบ
                              </Badge>
                            )}
                            <Badge
                              variant="outline"
                              className="border-indigo-500/25 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] py-0 px-2.5 h-5 rounded-full font-semibold"
                            >
                              {assignment.assignmentType === "MULTIMETER"
                                ? `มัลติมิเตอร์${
                                    assignment.multimeterMode &&
                                    assignment.multimeterMode !== "ALL"
                                      ? ` (${assignment.multimeterMode})`
                                      : ""
                                  }`
                                : assignment.assignmentType === "RESISTOR_REVERSE"
                                ? `เลือกแถบสี (${assignment.bandType} แถบ)`
                                : `${assignment.bandType} แถบสี`}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="border-zinc-300 dark:border-zinc-700 bg-zinc-100/60 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 text-[10px] py-0 px-2.5 h-5 rounded-full font-semibold"
                            >
                              {assignment.questionMode === "CHOICE" ? "4 ตัวเลือก" : "แบบกรอก"}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className="bg-zinc-100 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 text-[10px] py-0 px-2 h-5 rounded-full"
                            >
                              โจทย์ {assignment.questionCount} ข้อ
                            </Badge>
                            {assignment.dueDate && (
                              <Badge
                                variant={
                                  isPastDue
                                    ? assignment.allowLate
                                      ? "outline"
                                      : "destructive"
                                    : "secondary"
                                }
                                className={`text-[10px] py-0 px-2.5 h-5 rounded-full font-semibold ${
                                  isPastDue
                                    ? assignment.allowLate
                                      ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                      : "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                }`}
                              >
                                {isPastDue
                                  ? assignment.allowLate
                                    ? "เลยกำหนดส่ง (ส่งเกินเวลาได้)"
                                    : "ปิดรับส่งแล้ว"
                                  : "กำลังเปิดรับงาน"}
                              </Badge>
                            )}
                          </div>

                          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                            {assignment.description || "ไม่มีรายละเอียดคำชี้แจงงาน"}
                          </p>

                          <div className="space-y-1">
                            <div className="text-[10px] text-zinc-500 flex items-center gap-1.5">
                              <Calendar className="size-3" />
                              <span>
                                สั่งเมื่อ:{" "}
                                {new Date(assignment.createdAt).toLocaleDateString("th-TH", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}{" "}
                                น.
                              </span>
                            </div>

                            {assignment.dueDate && (
                              <div className="text-[10px] flex items-center gap-1.5 font-semibold">
                                <Clock
                                  className={`size-3 ${
                                    isPastDue
                                      ? "text-red-500 dark:text-red-400"
                                      : "text-zinc-500 dark:text-zinc-400"
                                  }`}
                                />
                                <span
                                  className={
                                    isPastDue
                                      ? "text-red-500 dark:text-red-400"
                                      : "text-zinc-700 dark:text-zinc-300"
                                  }
                                >
                                  กำหนดส่ง:{" "}
                                  {new Date(assignment.dueDate).toLocaleDateString("th-TH", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}{" "}
                                  น.
                                </span>
                                <span>•</span>
                                <span className="text-[9px] text-zinc-500">
                                  {assignment.allowLate
                                    ? "ส่งเกินเวลาได้"
                                    : "ห้ามส่งเกินเวลา"}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Action buttons based on Role */}
                        <div className="shrink-0 flex flex-wrap items-center gap-3 justify-end sm:justify-start border-t sm:border-t-0 border-zinc-200 dark:border-zinc-800 pt-3 sm:pt-0">
                          {isStaff ? (
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <span className="text-xs font-semibold block text-zinc-600 dark:text-zinc-300">
                                  ส่งแล้ว {subCount.length} จาก {enrollments.length} คน
                                </span>
                                <span className="text-[10px] text-zinc-500">
                                  เฉลี่ยคะแนน:{" "}
                                  {subCount.length > 0
                                    ? (
                                        subCount.reduce((acc, s) => acc + s.score, 0) /
                                        subCount.length
                                      ).toFixed(1)
                                    : "0"}
                                  /{assignment.questionCount}
                                </span>
                              </div>
                              <div className="flex gap-1.5 border-l border-zinc-200 dark:border-zinc-800 pl-4 flex-wrap">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 gap-1.5 text-[10px] font-bold cursor-pointer"
                                  onClick={() => {
                                    setAnalyzingAssignment(assignment);
                                    setShowAnalysisModal(true);
                                  }}
                                  title="วิเคราะห์ข้อที่เด็กทำผิดบ่อย"
                                >
                                  <BarChart className="size-3" />
                                  วิเคราะห์คำตอบผิด
                                </Button>
                                {assignment.isExam && (
                                  <Link
                                    href={`/classroom/${classroom.id}/exam/${assignment.id}/monitor`}
                                  >
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-2 border-red-500/30 text-red-500 dark:text-red-400 hover:bg-red-500/10 gap-1.5 text-[10px] font-bold cursor-pointer"
                                    >
                                      <Activity className="size-3" />
                                      Live Monitor
                                    </Button>
                                  </Link>
                                )}
                                {user.role === "TEACHER" && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-zinc-500 dark:text-zinc-400 hover:text-indigo-500 hover:bg-indigo-500/10 cursor-pointer"
                                      onClick={() => {
                                        setEditingAssignment(assignment);
                                        setEditAssignmentType(
                                          assignment.assignmentType || "RESISTOR"
                                        );
                                        setShowEditAssignmentModal(true);
                                      }}
                                      title="แก้ไข"
                                    >
                                      <Settings className="size-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-zinc-500 dark:text-zinc-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                                      onClick={() => {
                                        setDeletingAssignment(assignment);
                                        setShowDeleteAssignmentModal(true);
                                      }}
                                      title="ลบ"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          ) : (
                            <>
                              {mySub ? (
                                <div className="flex items-center gap-3">
                                  <div className="text-right">
                                    <div className="flex items-center gap-1 justify-end text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                                      <CheckCircle2 className="size-3.5" />
                                      <span>เสร็จสิ้น</span>
                                    </div>
                                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-col items-end">
                                      <span>
                                        คะแนน:{" "}
                                        <strong className="text-zinc-900 dark:text-zinc-100">
                                          {mySub.score}
                                        </strong>
                                        /{assignment.questionCount}
                                      </span>
                                      {assignment.dueDate &&
                                        new Date(mySub.createdAt) >
                                          new Date(assignment.dueDate) && (
                                          <span className="text-[8px] text-red-500 font-bold block mt-0.5">
                                            ส่งล่าช้า (ส่งเกินเวลา)
                                          </span>
                                        )}
                                    </span>
                                  </div>
                                  <Link
                                    href={`/classroom/${classroom.id}/assignment/${assignment.id}/submission/${mySub.id}`}
                                  >
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 text-xs border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-semibold cursor-pointer"
                                    >
                                      ดูเฉลย
                                    </Button>
                                  </Link>
                                </div>
                              ) : isPastDue && !assignment.allowLate ? (
                                <Button
                                  disabled
                                  className="h-8 bg-zinc-200 dark:bg-zinc-800 text-zinc-500 font-bold text-xs rounded-lg gap-1 px-3 cursor-not-allowed shadow-none"
                                >
                                  <Play className="size-3" />
                                  <span>ปิดรับส่งแล้ว</span>
                                </Button>
                              ) : (
                                <Link
                                  href={`/classroom/${classroom.id}/${
                                    assignment.isExam ? "exam" : "assignment"
                                  }/${assignment.id}`}
                                >
                                  <Button
                                    className={`h-8 font-bold text-xs rounded-lg gap-1 px-3 cursor-pointer shadow-xs ${
                                      assignment.isExam
                                        ? "bg-red-600 hover:bg-red-500 text-white"
                                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
                                    }`}
                                  >
                                    <Play className="size-3 fill-current" />
                                    <span>
                                      {assignment.isExam ? "เข้าห้องสอบ" : "ทำแบบทดสอบ"}
                                      {isPastDue ? " (ส่งเกินเวลา)" : ""}
                                    </span>
                                  </Button>
                                </Link>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* ========================================================== */}
          {/* TAB 3: บุคคล (PEOPLE) — Google Classroom People Layout     */}
          {/* ========================================================== */}
          <TabsContent value="people" className="w-full space-y-8 outline-none mt-0">
            {/* Teacher Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b-2 border-indigo-500/30">
                <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-heading">
                  ครูผู้สอน
                </h2>
              </div>
              <div className="flex items-center gap-3.5 px-2 py-2.5 rounded-xl">
                <div className="size-10 rounded-full bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center font-black text-indigo-600 dark:text-indigo-400 text-sm overflow-hidden shrink-0">
                  {classroom.teacher.image ? (
                    <img
                      src={classroom.teacher.image}
                      alt={classroom.teacher.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    classroom.teacher.name.charAt(0)
                  )}
                </div>
                <div>
                  <div className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    {classroom.teacher.name}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    อาจารย์ประจำชั้นเรียน
                  </div>
                </div>
              </div>
            </section>

            {/* Students Section */}
            <section className="space-y-2">
              <div className="flex items-center justify-between pb-3 border-b-2 border-indigo-500/30">
                <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-heading">
                  {isStaff ? "นักเรียน" : "เพื่อนร่วมชั้น"}
                </h2>
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {enrollments.length} คน
                </span>
              </div>

              {enrollments.length === 0 ? (
                <div className="text-center py-10 text-zinc-500 text-xs">
                  ยังไม่มีนักเรียนเข้าร่วมชั้นเรียนนี้
                </div>
              ) : (
                <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
                  {enrollments.map((enr) => (
                    <div
                      key={enr.id}
                      className="py-3 px-2 flex items-center justify-between gap-3 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/50 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-9 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-bold text-zinc-600 dark:text-zinc-300 text-xs overflow-hidden shrink-0">
                          {enr.user.image ? (
                            <img
                              src={enr.user.image}
                              alt={enr.user.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            enr.user.name.charAt(0)
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                            {enr.user.name}
                          </div>
                          {isStaff && enr.user.email && (
                            <div className="text-[11px] text-zinc-500 truncate">
                              {enr.user.email}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {enr.userId === user.id && (
                          <Badge className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-[10px] py-0 px-2.5 rounded-full">
                            คุณ
                          </Badge>
                        )}
                        {isStaff && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2.5 text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 gap-1.5 cursor-pointer"
                            onClick={() => {
                              setSelectedStatsStudent({
                                id: enr.userId,
                                name: enr.user.name,
                                badges: enr.user.badges,
                              });
                              setShowStatsModal(true);
                            }}
                          >
                            <BarChart className="size-3.5" />
                            <span className="hidden sm:inline">สถิติ</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>

          {/* ========================================================== */}
          {/* TAB 4: คะแนน (GRADES & ANALYTICS) — Teacher / Admin Only   */}
          {/* ========================================================== */}
          {isStaff && (
            <TabsContent value="grades" className="w-full space-y-6 outline-none mt-0">
              {/* Top Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-center rounded-xl shadow-xs">
                  <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Users className="size-3" /> จำนวนผู้เรียน
                  </div>
                  <div className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                    {enrollments.length}{" "}
                    <span className="text-sm text-zinc-500 font-medium">คน</span>
                  </div>
                </Card>
                <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-center rounded-xl shadow-xs">
                  <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <BookOpen className="size-3" /> แบบฝึกหัดทั้งหมด
                  </div>
                  <div className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                    {assignments.length}{" "}
                    <span className="text-sm text-zinc-500 font-medium">ชุด</span>
                  </div>
                </Card>
                <Card className="bg-emerald-500/5 border-emerald-500/20 p-4 flex flex-col justify-center rounded-xl shadow-xs">
                  <div className="text-emerald-600 dark:text-emerald-400/80 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Activity className="size-3" /> อัตราการส่งงาน
                  </div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {overallSubmissionRate}%
                  </div>
                </Card>
                <Card className="bg-indigo-500/5 border-indigo-500/20 p-4 flex flex-col justify-center rounded-xl shadow-xs">
                  <div className="text-indigo-600 dark:text-indigo-400/80 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <BarChart className="size-3" /> คะแนนเฉลี่ยรวม
                  </div>
                  <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                    {overallAvgPercent}%
                  </div>
                </Card>
              </div>

              {/* Gradebook Matrix Table */}
              <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-xs">
                <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      สมุดบันทึกผลคะแนน (Gradebook)
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      แสดงคะแนนที่ผู้เรียนทั้งหมดส่งคำตอบในแต่ละแบบฝึกหัด
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() =>
                      downloadGradebookCsv(
                        classroom.name,
                        enrollments,
                        assignments,
                        submissions
                      )
                    }
                    variant="outline"
                    size="sm"
                    className="h-8 border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-semibold rounded-lg gap-1.5 cursor-pointer"
                  >
                    <Download className="size-3.5" />
                    <span className="hidden sm:inline">ส่งออกคะแนนรวม (Excel/CSV)</span>
                  </Button>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  {enrollments.length === 0 ? (
                    <div className="p-8 text-center text-zinc-500 text-xs">
                      ยังไม่มีนักเรียนเข้าร่วมห้องเรียนนี้
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-500 dark:text-zinc-400 font-semibold">
                          <th className="p-3.5 pl-5">ผู้เรียน</th>
                          {assignments.map((asg) => (
                            <th key={asg.id} className="p-3.5 text-center font-bold">
                              <span
                                className="block max-w-[120px] truncate mx-auto"
                                title={asg.title}
                              >
                                {asg.title}
                              </span>
                              <span className="block text-[9px] text-zinc-500 font-normal">
                                Max: {asg.questionCount}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                        {enrollments.map((enr) => (
                          <tr
                            key={enr.id}
                            className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                          >
                            <td className="p-3.5 pl-5">
                              <div className="flex items-center gap-2">
                                <div>
                                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                                    {enr.user.name}
                                  </div>
                                  <div className="text-[10px] text-zinc-500">
                                    {enr.user.email}
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-6 rounded-full text-indigo-500 hover:bg-indigo-500/10 ml-auto cursor-pointer"
                                  title="ดูสถิติการเรียน"
                                  onClick={() => {
                                    setSelectedStatsStudent({
                                      id: enr.userId,
                                      name: enr.user.name,
                                      badges: enr.user.badges,
                                    });
                                    setShowStatsModal(true);
                                  }}
                                >
                                  <BarChart className="size-3.5" />
                                </Button>
                              </div>
                            </td>
                            {assignments.map((asg) => {
                              const sub = getStudentSubmission(asg.id, enr.userId);
                              const isSubLate =
                                sub && asg.dueDate
                                  ? new Date(sub.createdAt) > new Date(asg.dueDate)
                                  : false;
                              return (
                                <td
                                  key={asg.id}
                                  className="p-3.5 text-center font-mono font-bold"
                                >
                                  {sub ? (
                                    <div className="flex flex-col items-center gap-0.5">
                                      <Badge className="bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs">
                                        {sub.score}
                                      </Badge>
                                      {isSubLate && (
                                        <span className="text-[8px] text-red-500 font-bold block">
                                          ส่งเกินเวลา
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-zinc-400 dark:text-zinc-600 font-normal">
                                      -
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>

              {/* Charts & Common Mistakes Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden flex flex-col shadow-xs">
                  <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
                    <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      กราฟคะแนนเฉลี่ยแยกตามแบบฝึกหัด
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                      แสดงเป็นเปอร์เซ็นต์คะแนนเฉลี่ยของทั้งชั้นเรียน
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-5 pt-6 flex-1 min-h-[250px]">
                    {dashboardData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
                        ยังไม่มีข้อมูลการมอบหมายงาน
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart
                          data={dashboardData}
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#52525b"
                            strokeOpacity={0.25}
                            vertical={false}
                          />
                          <XAxis
                            dataKey="name"
                            stroke="#71717a"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            stroke="#71717a"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            domain={[0, 100]}
                            ticks={[0, 25, 50, 75, 100]}
                            tickFormatter={(val) => `${val}%`}
                          />
                          <RechartsTooltip
                            cursor={{ fill: "#6366f1", opacity: 0.1 }}
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                  <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-xl rounded-lg p-3 text-xs">
                                    <div className="font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                                      {data.fullTitle}
                                    </div>
                                    <div className="flex justify-between gap-4 mb-1">
                                      <span className="text-zinc-500 dark:text-zinc-400">
                                        ส่งแล้ว:
                                      </span>
                                      <span className="text-zinc-900 dark:text-zinc-100">
                                        {data.submissions} / {data.totalEnrolled} คน
                                      </span>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                      <span className="text-zinc-500 dark:text-zinc-400">
                                        คะแนนเฉลี่ย:
                                      </span>
                                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                        {data.avgPercent}%
                                      </span>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Bar
                            dataKey="avgPercent"
                            fill="#6366f1"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={50}
                            animationDuration={800}
                          />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-xs flex flex-col py-0 gap-0">
                  <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pt-4 pb-4 bg-red-500/5">
                    <CardTitle className="text-sm font-bold text-red-500 dark:text-red-400 flex items-center gap-2">
                      <AlertTriangle className="size-4" /> ข้อผิดพลาดที่พบบ่อย
                    </CardTitle>
                    <CardDescription className="text-xs text-red-500/70 dark:text-red-400/70">
                      ค่าตัวต้านทานที่ผู้เรียนมักตอบผิดมากที่สุด
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 flex-1">
                    {commonMistakes.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center p-8 text-center text-zinc-500">
                        <CheckCircle2 className="size-8 text-emerald-500/30 mb-2" />
                        <span className="text-xs">
                          ยังไม่พบข้อมูลข้อผิดพลาด
                          <br />
                          หรือนักเรียนยังไม่ได้ทำแบบทดสอบ
                        </span>
                      </div>
                    ) : (
                      <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                        {commonMistakes.map((mistake) => (
                          <div
                            key={mistake.formatted}
                            className="p-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                          >
                            <div className="space-y-1.5">
                              <div className="font-bold text-zinc-900 dark:text-zinc-100 font-mono text-sm">
                                {mistake.formatted}
                              </div>
                              <div className="flex gap-1">
                                {mistake.colors.map((color, cIdx) => {
                                  const hex =
                                    COLOR_MAP[color.toLowerCase()]?.hex || "#3f3f46";
                                  const thName =
                                    COLOR_MAP[color.toLowerCase()]?.nameTh || color;
                                  return (
                                    <div
                                      key={cIdx}
                                      className="w-3.5 h-3.5 rounded-full border border-zinc-200 dark:border-zinc-900 shadow-xs"
                                      style={{ backgroundColor: hex }}
                                      title={thName}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-red-500 dark:text-red-400 font-bold">
                                {mistake.count} ครั้ง
                              </div>
                              <div className="text-[9px] text-zinc-500">ที่ตอบผิด</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}

          {/* ========================================================== */}
          {/* TAB 5: กระดานผู้นำ (LEADERBOARD)                           */}
          {/* ========================================================== */}
          <TabsContent
            value="leaderboard"
            className="w-full mt-0 focus-visible:outline-none focus-visible:ring-0"
          >
            <LeaderboardTab enrollments={enrollments} currentUserId={user.id} />
          </TabsContent>
        </div>
      </Tabs>

      {/* Modals wrapper */}
      <div className="max-w-5xl mx-auto">

        {/* MODAL: ASSIGN NEW QUIZ */}
        {showAssignModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4"
            onClick={() => setShowAssignModal(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <BookOpen className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                      มอบหมายงานแบบฝึกหัดใหม่
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      ตั้งค่ารูปแบบโจทย์ จำนวนข้อ กำหนดส่ง และโหมดคุมสอบ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="size-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Form with Scrollable Body + Sticky Footer */}
              <form
                onSubmit={handleAssignQuiz}
                className="flex flex-col flex-1 min-h-0"
              >
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                      <ShieldAlert className="size-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Row 1: Title & Description */}
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="title"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        หัวข้อแบบฝึกหัด <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="title"
                        name="title"
                        placeholder="เช่น แบบทดสอบรหัสสีตัวต้านทาน 4 แถบสี ชุดที่ 1"
                        className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-sm"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="description"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        คำชี้แจง / รายละเอียดเพิ่มเติม
                      </Label>
                      <textarea
                        id="description"
                        name="description"
                        placeholder="เช่น ให้นักเรียนคำนวณค่าตัวต้านทานตามรูปภาพ มีเวลาข้อละ 30 วินาที"
                        rows={2}
                        className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 resize-none"
                      />
                    </div>
                  </div>

                  {/* Row 2: 3-column Quiz Config (no awkward half-row!) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="assignmentType"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        ประเภทแบบฝึกหัด
                      </Label>
                      <select
                        id="assignmentType"
                        name="assignmentType"
                        value={assignmentType}
                        onChange={(e) => setAssignmentType(e.target.value)}
                        className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/35 cursor-pointer"
                      >
                        <option value="RESISTOR">อ่านค่าตัวต้านทาน</option>
                        <option value="RESISTOR_REVERSE">เลือกแถบสี (Reverse)</option>
                        <option value="MULTIMETER">มัลติมิเตอร์</option>
                      </select>
                    </div>

                    {assignmentType === "RESISTOR" ||
                    assignmentType === "RESISTOR_REVERSE" ? (
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="bandType"
                          className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                        >
                          รูปแบบสีตัวต้านทาน
                        </Label>
                        <select
                          id="bandType"
                          name="bandType"
                          className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/35 cursor-pointer"
                        >
                          <option value="4">4 แถบสี (4-Band)</option>
                          <option value="5">5 แถบสี (5-Band)</option>
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="multimeterMode"
                          className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                        >
                          โหมดมัลติมิเตอร์
                        </Label>
                        <select
                          id="multimeterMode"
                          name="multimeterMode"
                          className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/35 cursor-pointer"
                        >
                          <option value="ALL">สุ่มทั้งหมด (V, I, R)</option>
                          <option value="V">เฉพาะโวลต์ (DCV, ACV)</option>
                          <option value="I">เฉพาะกระแส (DCmA)</option>
                          <option value="R">เฉพาะโอห์ม (Ω)</option>
                        </select>
                        <input type="hidden" name="bandType" value="4" />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="questionCount"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        จำนวนโจทย์
                      </Label>
                      <select
                        id="questionCount"
                        name="questionCount"
                        className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/35 cursor-pointer"
                      >
                        <option value="5">5 ข้อ</option>
                        <option value="10">10 ข้อ</option>
                        <option value="15">15 ข้อ</option>
                        <option value="20">20 ข้อ</option>
                        <option value="30">30 ข้อ</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 3: Question Mode & Due Date side-by-side */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="questionMode"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        รูปแบบคำตอบ
                      </Label>
                      <select
                        id="questionMode"
                        name="questionMode"
                        className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/35 cursor-pointer"
                      >
                        <option value="INPUT">พิมพ์คำตอบเอง (Text Input)</option>
                        <option value="CHOICE">
                          ตัวเลือก 4 ข้อ (Multiple Choice)
                        </option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="dueDate"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        กำหนดส่ง (วันและเวลา)
                      </Label>
                      <Input
                        id="dueDate"
                        name="dueDate"
                        type="datetime-local"
                        className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-xs w-full text-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
                      />
                    </div>
                  </div>

                  {/* Row 4: Toggles side-by-side */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
                      <div className="space-y-0.5 min-w-0">
                        <Label
                          htmlFor="allowLate"
                          className="text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer block"
                        >
                          อนุญาตให้ส่งช้ากว่ากำหนด
                        </Label>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block leading-snug">
                          ผู้เรียนเข้าทำหลังเลยกำหนดส่งได้
                        </span>
                      </div>
                      <label
                        htmlFor="allowLate"
                        className="relative inline-flex items-center gap-2 cursor-pointer shrink-0"
                      >
                        <input
                          type="checkbox"
                          id="allowLate"
                          name="allowLate"
                          value="true"
                          defaultChecked
                          className="sr-only peer"
                        />
                        <span className="text-[11px] font-bold text-zinc-400 peer-checked:hidden">
                          ปิด
                        </span>
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hidden peer-checked:inline">
                          เปิด
                        </span>
                        <div className="relative w-11 h-6 bg-zinc-300 dark:bg-zinc-700 border border-zinc-400/70 dark:border-zinc-500/80 rounded-full transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500 peer-checked:border-emerald-400 dark:peer-checked:border-emerald-400 peer-checked:shadow-[0_0_12px_rgba(16,185,129,0.45)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:size-[18px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
                      </label>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-500/[0.06] border border-rose-500/25">
                      <div className="space-y-0.5 min-w-0">
                        <Label
                          htmlFor="isExam"
                          className="text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer flex items-center gap-1.5"
                        >
                          <ShieldAlert className="size-3.5 shrink-0" />
                          <span>โหมดสอบ (Exam Mode)</span>
                        </Label>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block leading-snug">
                          บังคับเต็มจอและตรวจจับการสลับแท็บ
                        </span>
                      </div>
                      <label
                        htmlFor="isExam"
                        className="relative inline-flex items-center gap-2 cursor-pointer shrink-0"
                      >
                        <input
                          type="checkbox"
                          id="isExam"
                          name="isExam"
                          value="true"
                          checked={isExamMode}
                          onChange={(e) => setIsExamMode(e.target.checked)}
                          className="sr-only peer"
                        />
                        <span className="text-[11px] font-bold text-zinc-400 peer-checked:hidden">
                          ปิด
                        </span>
                        <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hidden peer-checked:inline">
                          เปิด
                        </span>
                        <div className="relative w-11 h-6 bg-zinc-300 dark:bg-zinc-700 border border-zinc-400/70 dark:border-zinc-500/80 rounded-full transition-all peer-checked:bg-rose-500 dark:peer-checked:bg-rose-500 peer-checked:border-rose-400 dark:peer-checked:border-rose-400 peer-checked:shadow-[0_0_12px_rgba(244,63,94,0.45)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:size-[18px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
                      </label>
                    </div>
                  </div>

                  {/* Conditional Exam Mode Details & Sub-Options */}
                  {isExamMode && (
                    <div className="space-y-3 p-4 rounded-2xl bg-rose-500/[0.05] border border-rose-500/25">
                      {/* Detailed Teacher Guide for Exam Mode */}
                      <div className="rounded-xl bg-white/80 dark:bg-zinc-950/75 border border-rose-500/20 p-3.5 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                          <ShieldAlert className="size-3.5 shrink-0" />
                          <span>ระบบป้องกันการทุจริตที่จะทำงานเมื่อเปิดโหมดสอบ</span>
                        </div>
                        <ul className="space-y-1.5 text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed list-disc pl-4">
                          <li>
                            <strong className="text-zinc-900 dark:text-zinc-100">
                              บังคับเต็มหน้าจอและบล็อกการคัดลอก:
                            </strong>{" "}
                            ผู้เรียนต้องเข้าสู่โหมด Fullscreen ก่อนเริ่มสอบ พร้อมปิดการคลิกขวาและคำสั่งคัดลอก (Copy)
                          </li>
                          <li>
                            <strong className="text-zinc-900 dark:text-zinc-100">
                              ตรวจจับการสลับแท็บ / ออกจากหน้าจอ:
                            </strong>{" "}
                            ทุกครั้งที่สลับแท็บ เปลี่ยนหน้าต่าง หรือออกจากเต็มจอ ระบบจะบันทึกการละเมิดและนับถอยหลัง 15 วินาทีให้กลับเข้าสอบ หากละเมิดครบ{" "}
                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                              3 ครั้ง
                            </span>{" "}
                            ระบบจะส่งข้อสอบอัตโนมัติทันที
                          </li>
                          <li>
                            <strong className="text-zinc-900 dark:text-zinc-100">
                              สุ่มโจทย์เฉพาะรายบุคคล:
                            </strong>{" "}
                            ผู้เรียนแต่ละคนจะได้ชุดคำถามและลำดับข้อไม่ซ้ำกัน ป้องกันการลอกคำตอบ
                          </li>
                          <li>
                            <strong className="text-zinc-900 dark:text-zinc-100">
                              คุมสอบสดผ่าน Live Monitor:
                            </strong>{" "}
                            หลังสร้างข้อสอบ ผู้สอนสามารถกดปุ่ม{" "}
                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                              Live Monitor
                            </span>{" "}
                            เพื่อดูสถานะผู้เข้าสอบ จำนวนครั้งที่ละเมิดกฎ และส่งข้อความเตือนไปยังหน้าจอนักเรียนแบบ Real-time
                          </li>
                        </ul>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800">
                          <div className="space-y-0.5 min-w-0">
                            <Label
                              htmlFor="allowMobile"
                              className="text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer block"
                            >
                              อนุญาตให้ทำสอบบนมือถือ
                            </Label>
                            <span className="text-[10px] text-zinc-500 block leading-snug">
                              เปิดให้เข้าสอบผ่านเบราว์เซอร์มือถือได้ (ปิดเพื่อบังคับสอบบนคอมพิวเตอร์เท่านั้น)
                            </span>
                          </div>
                          <label
                            htmlFor="allowMobile"
                            className="relative inline-flex items-center gap-2 cursor-pointer shrink-0"
                          >
                            <input
                              type="checkbox"
                              id="allowMobile"
                              name="allowMobile"
                              value="true"
                              defaultChecked
                              className="sr-only peer"
                            />
                            <span className="text-[11px] font-bold text-zinc-400 peer-checked:hidden">
                              ปิด
                            </span>
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hidden peer-checked:inline">
                              เปิด
                            </span>
                            <div className="relative w-11 h-6 bg-zinc-300 dark:bg-zinc-700 border border-zinc-400/70 dark:border-zinc-500/80 rounded-full transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500 peer-checked:border-emerald-400 dark:peer-checked:border-emerald-400 peer-checked:shadow-[0_0_12px_rgba(16,185,129,0.45)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:size-[18px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
                          </label>
                        </div>

                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800">
                          <div className="space-y-0.5 min-w-0">
                            <Label
                              htmlFor="showSolutions"
                              className="text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer block"
                            >
                              แสดงเฉลยหลังส่งข้อสอบ
                            </Label>
                            <span className="text-[10px] text-zinc-500 block leading-snug">
                              เปิดให้ผู้เรียนดูเฉลยและวิธีคำนวณทันทีหลังส่ง (ปิดหากไม่ต้องการให้เห็นเฉลย)
                            </span>
                          </div>
                          <label
                            htmlFor="showSolutions"
                            className="relative inline-flex items-center gap-2 cursor-pointer shrink-0"
                          >
                            <input
                              type="checkbox"
                              id="showSolutions"
                              name="showSolutions"
                              value="true"
                              className="sr-only peer"
                            />
                            <span className="text-[11px] font-bold text-zinc-400 peer-checked:hidden">
                              ปิด
                            </span>
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hidden peer-checked:inline">
                              เปิด
                            </span>
                            <div className="relative w-11 h-6 bg-zinc-300 dark:bg-zinc-700 border border-zinc-400/70 dark:border-zinc-500/80 rounded-full transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500 peer-checked:border-emerald-400 dark:peer-checked:border-emerald-400 peer-checked:shadow-[0_0_12px_rgba(16,185,129,0.45)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:size-[18px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sticky Footer */}
                <div className="shrink-0 flex items-center justify-end gap-2 px-5 sm:px-6 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAssignModal(false)}
                    className="h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
                  >
                    ยกเลิก
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="h-10 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-xs cursor-pointer shadow-sm"
                  >
                    {isPending ? (
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="size-3.5 animate-spin" />
                        กำลังมอบหมาย...
                      </span>
                    ) : (
                      "สร้างแบบฝึกหัด"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: QR CODE INVITE */}
        {showQrModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/75 dark:bg-black/75 backdrop-blur-sm p-4">
            <Card className="w-full max-w-sm bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl">
              <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4 text-center">
                <CardTitle className="text-base font-bold text-indigo-400 flex items-center justify-center gap-2">
                  <QrCode className="size-5" />
                  <span>เชิญเข้าร่วมชั้นเรียน</span>
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                  สแกนรหัสคิวอาร์โค้ดนี้เพื่อลงทะเบียนเข้าเรียนโดยอัตโนมัติ
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex flex-col items-center justify-center gap-4">

                {/* QR Image Box */}
                <div className="p-3 bg-white rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-inner">
                  {joinUrl ? (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(joinUrl)}`}
                      alt="QR Code Invite"
                      width={220}
                      height={220}
                      className="aspect-square"
                    />
                  ) : (
                    <div className="size-[220px] flex items-center justify-center text-zinc-800 text-xs">
                      กำลังสร้าง QR Code...
                    </div>
                  )}
                </div>

                <div className="text-center w-full space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">รหัสเชิญห้องเรียน</span>
                  <div className="text-xl font-mono font-bold text-zinc-900 dark:text-zinc-100 tracking-wider">
                    {classroom.code}
                  </div>
                </div>

                <div className="flex gap-2 w-full pt-2">
                  <Button
                    onClick={handleCopyLink}
                    variant="outline"
                    className="flex-1 h-9 text-xs border-zinc-200 dark:border-zinc-800 hover:bg-zinc-850 gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                    <span>คัดลอกลิงก์</span>
                  </Button>
                  <Button
                    onClick={() => setShowQrModal(false)}
                    className="flex-1 h-9 text-xs bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                  >
                    ปิดหน้าต่าง
                  </Button>
                </div>

              </CardContent>
            </Card>
          </div>
        )}

        {/* EDIT CLASSROOM MODAL */}
        {showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 dark:bg-black/80 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <Card className="w-full max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl">
              <CardHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <CardTitle className="text-base font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                  <Settings className="size-5 text-indigo-400" />
                  <span>แก้ไขข้อมูลห้องเรียน</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleEditClassroom} className="space-y-4">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                      <ShieldAlert className="size-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="editName" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">ชื่อห้องเรียน</Label>
                    <Input
                      id="editName"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="กรอกชื่อห้องเรียน เช่น วิทยาการคำนวณ ม.3/1"
                      className="bg-zinc-50/60 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 h-10 text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="editDescription" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">คำอธิบายห้องเรียน</Label>
                    <textarea
                      id="editDescription"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="กรอกคำอธิบาย เช่น รายวิชาคอมพิวเตอร์และรหัสสีตัวต้านทาน"
                      rows={3}
                      className="w-full p-2.5 text-xs rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-750/50 hover:bg-white/60 dark:hover:bg-zinc-900/60 transition-all duration-200"
                    />
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowEditModal(false)}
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
                          กำลังบันทึก...
                        </span>
                      ) : (
                        "บันทึกการแก้ไข"
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* DELETE CLASSROOM MODAL */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 dark:bg-black/80 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <Card className="w-full max-w-md bg-white dark:bg-zinc-900 border-red-950/30 shadow-2xl rounded-2xl">
              <CardHeader className="border-b border-red-950/20 pb-4">
                <CardTitle className="text-base font-bold text-red-400 flex items-center gap-2">
                  <Trash2 className="size-5" />
                  <span>ลบห้องเรียนอย่างถาวร</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                    <ShieldAlert className="size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="p-3.5 bg-red-500/5 border border-red-500/10 rounded-xl space-y-2">
                  <span className="text-xs font-bold text-red-400 block">⚠️ คำเตือนการดำเนินการลบ:</span>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    การลบห้องเรียน <strong>"{classroom.name}"</strong> จะเป็นการทำลายข้อมูลการมอบหมายแบบฝึกหัด รายการนักเรียน และประวัติการบันทึกคะแนนทั้งหมดออกจากระบบอย่างถาวร โดยไม่สามารถกู้คืนข้อมูลกลับมาได้
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="deleteConfirm" className="text-xs font-semibold text-zinc-350 block">
                    กรุณาพิมพ์ยืนยันด้วยคำว่า <strong className="text-red-400 font-mono text-sm px-1 bg-red-500/5 rounded border border-red-500/10">DELETE</strong> ด้านล่างเพื่อยืนยัน:
                  </Label>
                  <Input
                    id="deleteConfirm"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="พิมพ์ DELETE ที่นี่"
                    className="bg-zinc-50/60 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 h-10 text-xs text-center font-mono font-bold tracking-wider focus:border-red-900"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowDeleteModal(false)}
                    className="h-9 px-4 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    ยกเลิก
                  </Button>
                  <Button
                    onClick={handleDeleteClassroom}
                    disabled={isPending || deleteConfirmText !== "DELETE"}
                    className="h-9 px-4 bg-red-600 hover:bg-red-700 text-zinc-900 dark:text-white font-bold text-xs cursor-pointer rounded-lg shadow-sm disabled:bg-zinc-850 disabled:text-zinc-650 disabled:cursor-not-allowed border border-red-900/10"
                  >
                    {isPending ? (
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="size-3.5 animate-spin" />
                        กำลังลบ...
                      </span>
                    ) : (
                      "ยืนยันการลบห้องเรียน"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Student Stats Modal */}
        {selectedStatsStudent && (
          <StudentStatsModal
            isOpen={showStatsModal}
            onClose={() => {
              setShowStatsModal(false);
              setTimeout(() => setSelectedStatsStudent(null), 200);
            }}
            studentName={selectedStatsStudent.name}
            classroomName={classroom.name}
            assignments={assignments}
            submissions={submissions.filter(s => s.studentId === selectedStatsStudent.id)}
            badges={selectedStatsStudent.badges || []}
          />
        )}

        {/* EDIT ASSIGNMENT MODAL */}
        {showEditAssignmentModal && editingAssignment && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4"
            onClick={() => setShowEditAssignmentModal(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Settings className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                      แก้ไขแบบฝึกหัด
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      ปรับปรุงหัวข้อ รูปแบบโจทย์ กำหนดส่ง และเงื่อนไขการส่งงาน
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditAssignmentModal(false)}
                  className="size-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form
                onSubmit={handleEditAssignment}
                className="flex flex-col flex-1 min-h-0"
              >
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                      <ShieldAlert className="size-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="edit-title"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        หัวข้อแบบฝึกหัด <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="edit-title"
                        name="title"
                        defaultValue={editingAssignment.title}
                        className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-sm"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="edit-description"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        คำชี้แจง / รายละเอียด
                      </Label>
                      <textarea
                        id="edit-description"
                        name="description"
                        defaultValue={editingAssignment.description || ""}
                        rows={2}
                        className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 resize-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="edit-assignmentType"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        ประเภทแบบฝึกหัด
                      </Label>
                      <select
                        id="edit-assignmentType"
                        name="assignmentType"
                        value={editAssignmentType}
                        onChange={(e) => setEditAssignmentType(e.target.value)}
                        className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl cursor-pointer"
                      >
                        <option value="RESISTOR">อ่านค่าตัวต้านทาน</option>
                        <option value="RESISTOR_REVERSE">เลือกแถบสี (Reverse)</option>
                        <option value="MULTIMETER">มัลติมิเตอร์</option>
                        <option value="CUSTOM">
                          ข้อสอบแบบอิสระ (Custom Exam)
                        </option>
                      </select>
                    </div>

                    {editAssignmentType === "RESISTOR" ||
                    editAssignmentType === "RESISTOR_REVERSE" ? (
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="edit-bandType"
                          className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                        >
                          รูปแบบสี
                        </Label>
                        <select
                          id="edit-bandType"
                          name="bandType"
                          defaultValue={editingAssignment.bandType}
                          className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl cursor-pointer"
                        >
                          <option value="4">4 แถบสี (4-Band)</option>
                          <option value="5">5 แถบสี (5-Band)</option>
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="edit-multimeterMode"
                          className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                        >
                          โหมดมัลติมิเตอร์
                        </Label>
                        <select
                          id="edit-multimeterMode"
                          name="multimeterMode"
                          defaultValue={
                            editingAssignment.multimeterMode || "ALL"
                          }
                          className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl cursor-pointer"
                        >
                          <option value="ALL">สุ่มทั้งหมด (V, I, R)</option>
                          <option value="V">เฉพาะโวลต์ (DCV, ACV)</option>
                          <option value="I">เฉพาะกระแส (DCmA)</option>
                          <option value="R">เฉพาะโอห์ม (Ω)</option>
                        </select>
                        <input
                          type="hidden"
                          name="bandType"
                          value={editingAssignment.bandType || "4"}
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="edit-questionCount"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        จำนวนโจทย์
                      </Label>
                      <select
                        id="edit-questionCount"
                        name="questionCount"
                        defaultValue={editingAssignment.questionCount}
                        className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl cursor-pointer"
                      >
                        <option value="5">5 ข้อ</option>
                        <option value="10">10 ข้อ</option>
                        <option value="15">15 ข้อ</option>
                        <option value="20">20 ข้อ</option>
                        <option value="30">30 ข้อ</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="edit-questionMode"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        รูปแบบคำตอบ
                      </Label>
                      <select
                        id="edit-questionMode"
                        name="questionMode"
                        defaultValue={editingAssignment.questionMode || "INPUT"}
                        className="w-full h-10 px-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs rounded-xl cursor-pointer"
                      >
                        <option value="INPUT">พิมพ์คำตอบเอง (Text Input)</option>
                        <option value="CHOICE">
                          ตัวเลือก 4 ข้อ (Multiple Choice)
                        </option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="edit-dueDate"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        กำหนดส่ง
                      </Label>
                      <Input
                        id="edit-dueDate"
                        name="dueDate"
                        type="datetime-local"
                        defaultValue={
                          editingAssignment.dueDate
                            ? new Date(
                                new Date(editingAssignment.dueDate).getTime() -
                                  new Date().getTimezoneOffset() * 60000
                              )
                                .toISOString()
                                .slice(0, 16)
                            : ""
                        }
                        className="h-10 rounded-xl bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-xs w-full text-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
                      />
                    </div>
                  </div>

                  <div
                    className={`grid grid-cols-1 ${editingAssignment.isExam ? "sm:grid-cols-2" : ""} gap-3`}
                  >
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
                      <Label
                        htmlFor="edit-allowLate"
                        className="text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                      >
                        อนุญาตให้ส่งช้าได้
                      </Label>
                      <label className="relative inline-flex items-center gap-2 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          id="edit-allowLate"
                          name="allowLate"
                          value="true"
                          defaultChecked={editingAssignment.allowLate}
                          className="sr-only peer"
                        />
                        <span className="text-[11px] font-bold text-zinc-400 peer-checked:hidden">
                          ปิด
                        </span>
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hidden peer-checked:inline">
                          เปิด
                        </span>
                        <div className="relative w-11 h-6 bg-zinc-300 dark:bg-zinc-700 border border-zinc-400/70 dark:border-zinc-500/80 rounded-full transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500 peer-checked:border-emerald-400 dark:peer-checked:border-emerald-400 peer-checked:shadow-[0_0_12px_rgba(16,185,129,0.45)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:size-[18px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
                      </label>
                    </div>

                    {editingAssignment.isExam && (
                      <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-500/[0.06] border border-rose-500/25">
                        <div className="space-y-0.5 min-w-0">
                          <Label
                            htmlFor="edit-allowMobile"
                            className="text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer block"
                          >
                            อนุญาตให้ทำสอบบนมือถือ
                          </Label>
                          <span className="text-[10px] text-zinc-500 block leading-snug">
                            เปิดให้เข้าสอบผ่านมือถือได้
                          </span>
                        </div>
                        <label
                          htmlFor="edit-allowMobile"
                          className="relative inline-flex items-center gap-2 cursor-pointer shrink-0"
                        >
                          <input
                            type="checkbox"
                            id="edit-allowMobile"
                            name="allowMobile"
                            value="true"
                            defaultChecked={
                              editingAssignment.allowMobile ?? true
                            }
                            className="sr-only peer"
                          />
                          <span className="text-[11px] font-bold text-zinc-400 peer-checked:hidden">
                            ปิด
                          </span>
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hidden peer-checked:inline">
                            เปิด
                          </span>
                          <div className="relative w-11 h-6 bg-zinc-300 dark:bg-zinc-700 border border-zinc-400/70 dark:border-zinc-500/80 rounded-full transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500 peer-checked:border-emerald-400 dark:peer-checked:border-emerald-400 peer-checked:shadow-[0_0_12px_rgba(16,185,129,0.45)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:size-[18px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
                        </label>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sticky Footer */}
                <div className="shrink-0 flex items-center justify-end gap-2 px-5 sm:px-6 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowEditAssignmentModal(false)}
                    className="h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
                  >
                    ยกเลิก
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                  >
                    {isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      "บันทึกข้อมูล"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DELETE ASSIGNMENT MODAL */}
        {showDeleteAssignmentModal && deletingAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-black/80 backdrop-blur-sm p-4 animate-[fadeIn_0.2s_ease-out]">
            <Card className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-red-900/50 shadow-2xl rounded-2xl">
              <CardHeader className="text-center pb-2">
                <div className="mx-auto size-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3">
                  <ShieldAlert className="size-6 text-red-500" />
                </div>
                <CardTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100">ยืนยันการลบแบบฝึกหัด?</CardTitle>
                <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                  คุณกำลังจะลบ <strong>{deletingAssignment.title}</strong><br />
                  คะแนนและการส่งงานทั้งหมดที่เกี่ยวข้องจะถูกลบทิ้งอย่างถาวร
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {error && <div className="text-red-400 text-xs mb-4 text-center">{error}</div>}
                <div className="flex gap-2 justify-center">
                  <Button type="button" variant="ghost" onClick={() => setShowDeleteAssignmentModal(false)} className="h-9 text-xs">ยกเลิก</Button>
                  <Button onClick={handleDeleteAssignment} disabled={isPending} className="h-9 bg-red-600 hover:bg-red-700 text-zinc-900 dark:text-white text-xs">
                    {isPending ? <Loader2 className="size-3.5 animate-spin" /> : "ลบทิ้งถาวร"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ASSIGNMENT MISTAKE ANALYTICS MODAL */}
        {showAnalysisModal && analyzingAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/85 dark:bg-black/85 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="w-full max-w-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
              
              {/* Header */}
              <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-white/40 dark:bg-zinc-900/40">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
                    <BarChart className="size-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                      วิเคราะห์คำตอบผิดพลาด: <span className="text-indigo-400">{analyzingAssignment.title}</span>
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      เจาะลึกข้อผิดพลาดยอดฮิตเพื่ออธิบายเนื้อหาหน้าชั้นเรียน
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setShowAnalysisModal(false);
                    setAnalyzingAssignment(null);
                  }}
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full text-zinc-500 dark:text-zinc-450 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="size-4" />
                </Button>
              </div>

              {/* Content */}
              <div className="p-6 overflow-y-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
                {mistakeAnalysis.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center text-zinc-500 bg-white/20 dark:bg-zinc-900/20 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 border-dashed">
                    <CheckCircle2 className="size-10 text-emerald-500/40 mb-3" />
                    <p className="text-sm font-semibold text-emerald-400">ยังไม่พบข้อผิดพลาดในบทเรียนนี้</p>
                    <p className="text-xs mt-1 text-zinc-550">นักเรียนทุกคนตอบคำถามได้ถูกต้องทั้งหมด หรือยังไม่มีใครเริ่มทำการส่งงาน</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-3 bg-white/60 dark:bg-zinc-900/60 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-450">
                      พบปัญหาทั้งหมด <span className="text-red-400 font-bold">{mistakeAnalysis.length} ข้อ</span> ที่มีนักเรียนตอบผิด (เรียงตามลำดับความถี่ในการตอบผิด)
                    </div>

                    <div className="space-y-4">
                      {mistakeAnalysis.map((item, idx) => {
                        const q = item.question;
                        const sortedWrong = Object.entries(item.wrongAnswers)
                          .sort((a, b) => b[1] - a[1]);

                        return (
                          <div key={idx} className="p-4 rounded-xl bg-white/30 dark:bg-zinc-900/30 border border-zinc-850 space-y-4 text-left">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                ข้อวิเคราะห์อันดับที่ {idx + 1}
                              </span>
                              <Badge variant="destructive" className="bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 h-5 text-[10px] font-bold">
                                ตอบผิด {item.totalWrong} คน
                              </Badge>
                            </div>

                            {/* Visual Preview */}
                            <div className="flex flex-col sm:flex-row items-center gap-4 bg-zinc-50/60 dark:bg-zinc-950/60 p-4 rounded-xl border border-zinc-850/80">
                              <div className="w-full sm:w-1/2 flex items-center justify-center bg-white/40 dark:bg-zinc-900/40 p-2.5 rounded-lg border border-zinc-850">
                                {q.colors ? (
                                  <ResistorPreview colors={q.colors} />
                                ) : q.multimeterData ? (
                                  <div className="w-full scale-90 origin-center py-2">
                                    <MultimeterPreview
                                      range={q.multimeterData.range}
                                      pointerValue={q.multimeterData.pointerValue}
                                    />
                                  </div>
                                ) : (
                                  <span className="text-xs text-zinc-550">ไม่มีรูปภาพแสดงผล</span>
                                )}
                              </div>

                              <div className="w-full sm:w-1/2 space-y-2 text-xs">
                                <div className="text-zinc-500 dark:text-zinc-400">
                                  คำเฉลยที่ถูกต้อง:
                                  <span className="ml-2 font-mono font-bold text-sm text-emerald-400">
                                    {q.formatted}
                                  </span>
                                </div>

                                {q.colors && (
                                  <div className="text-[10px] text-zinc-500 leading-relaxed">
                                    <strong>แถบสี:</strong> {q.colors.map((c: string) => COLOR_MAP[c.toLowerCase()]?.nameTh || c).join(" - ")}
                                  </div>
                                )}
                                {q.multimeterData && (
                                  <div className="text-[10px] text-zinc-500 leading-relaxed">
                                    <strong>ย่านวัด:</strong> {q.multimeterData.range.name} | <strong>ค่าที่ตั้งไว้:</strong> {q.multimeterData.pointerValue} V/Ω/mA
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Common Incorrect Answers breakdown */}
                            <div className="space-y-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                                คำตอบยอดนิยมที่นักเรียนสับสน (Incorrect Answers Frequency)
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                {sortedWrong.map(([wrongAns, count]) => (
                                  <div key={wrongAns} className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50/40 dark:bg-zinc-950/40 border border-zinc-850/50 hover:border-zinc-200 dark:hover:border-zinc-800 transition-colors">
                                    <span className="font-mono text-red-350 font-bold">{wrongAns}</span>
                                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold bg-white dark:bg-zinc-900 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800">
                                      ตอบผิด {count} คน
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white/20 dark:bg-zinc-900/20 flex justify-end shrink-0">
                <Button
                  onClick={() => {
                    setShowAnalysisModal(false);
                    setAnalyzingAssignment(null);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-zinc-900 dark:text-white text-xs h-9 font-semibold"
                >
                  ปิดหน้าต่างนี้
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
