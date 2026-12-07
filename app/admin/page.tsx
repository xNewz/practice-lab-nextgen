"use client";

import React, { useCallback, useEffect, useState } from "react";
import { getAdminDashboardStatsAction } from "@/app/actions/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Activity,
  Users,
  ShieldAlert,
  GraduationCap,
  BookOpen,
  FolderClosed,
  User as UserIcon,
  CheckCircle2,
  RefreshCw,
  Clock,
  Settings,
  ScrollText,
  AlertTriangle,
  XCircle,
  Wifi,
  Ban,
  Megaphone,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface DashboardStats {
  users: {
    total: number;
    admin: number;
    teacher: number;
    learner: number;
  };
  classrooms: number;
  enrollments: number;
  assignments: number;
  submissions: number;
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    image?: string;
    role: string;
    createdAt: string | Date;
  }>;
  recentClassrooms: Array<{
    id: string;
    name: string;
    createdAt: string | Date;
    teacher: { name: string };
  }>;
  activeUsersToday: number;
  bannedIPs: number;
  recentViolations: Array<{
    id: string;
    type: string;
    details: string | null;
    createdAt: string | Date;
    student: { name: string; image: string | null; email: string };
    assignment: { title: string };
  }>;
  recentErrors: Array<{
    id: string;
    action: string;
    details: string;
    createdAt: string | Date;
  }>;
  systemSettings: {
    maintenanceMode: boolean;
    announcementEnabled: boolean;
    announcementText: string | null;
    announcementType: string;
  } | null;
}

const ROLE_COLORS = {
  ADMIN: "#f59e0b",   // amber-500
  TEACHER: "#6366f1", // indigo-500
  LEARNER: "#10b981", // emerald-500
};

const REFRESH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "0", label: "ปิด (Off)" },
  { value: "5", label: "5 วินาที" },
  { value: "15", label: "15 วินาที" },
  { value: "30", label: "30 วินาที" },
  { value: "60", label: "1 นาที" },
  { value: "300", label: "5 นาที" },
];

const REFRESH_LABELS: Record<string, string> = Object.fromEntries(
  REFRESH_OPTIONS.map((opt) => [opt.value, opt.label])
);

const QUICK_LINKS = [
  {
    href: "/admin/users",
    label: "จัดการผู้ใช้",
    sub: "สิทธิ์ผู้สอน & สมาชิก",
    icon: Users,
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    href: "/admin/security",
    label: "ความปลอดภัย (IP)",
    sub: "IP Ban & Brute Force",
    icon: ShieldAlert,
    iconBg: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
  },
  {
    href: "/admin/logs",
    label: "บันทึกระบบ",
    sub: "Audit & Export Excel",
    icon: ScrollText,
    iconBg: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  },
  {
    href: "/admin/settings",
    label: "ตั้งค่าระบบ",
    sub: "Maintenance & ประกาศ",
    icon: Settings,
    iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState<number>(60);

  const fetchStats = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    const res = await getAdminDashboardStatsAction();
    if (res.success && res.stats) {
      setStats(res.stats as unknown as DashboardStats);
      setLastUpdated(new Date());
      setError(null);
    } else {
      if (!silent) setError(res.error || "ไม่สามารถโหลดข้อมูลสถิติได้");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchStats(false);
  }, [fetchStats]);

  useEffect(() => {
    if (refreshInterval === 0) return;
    const interval = setInterval(() => {
      fetchStats(true);
    }, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [refreshInterval, fetchStats]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-4 h-80 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
            <div className="xl:col-span-8 h-80 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center text-zinc-500">
        <div className="size-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <ShieldAlert className="size-7 text-red-500" />
        </div>
        <p className="text-sm font-medium text-red-500 dark:text-red-400">{error}</p>
        <Button
          onClick={() => fetchStats(false)}
          variant="outline"
          size="sm"
          className="rounded-xl border-zinc-200 dark:border-zinc-800 cursor-pointer"
        >
          ลองใหม่อีกครั้ง
        </Button>
      </div>
    );
  }

  const roleData = [
    { name: "ผู้ดูแลระบบ", key: "ADMIN", value: stats.users.admin, color: ROLE_COLORS.ADMIN },
    { name: "ผู้สอน", key: "TEACHER", value: stats.users.teacher, color: ROLE_COLORS.TEACHER },
    { name: "ผู้เรียน", key: "LEARNER", value: stats.users.learner, color: ROLE_COLORS.LEARNER },
  ];

  const isMaintenance = Boolean(stats.systemSettings?.maintenanceMode);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-5 sm:py-8 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
        {/* ─── Top Command Header ─── */}
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 shadow-xs overflow-hidden">
          <div className="grid grid-cols-5 h-1 w-full">
            <div className="bg-[#7B3F00]" />
            <div className="bg-[#D32F2F]" />
            <div className="bg-[#EF6C00]" />
            <div className="bg-[#2E7D32]" />
            <div className="bg-[#D4AF37]" />
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="size-11 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Activity className="size-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                      แผงควบคุมระบบ
                    </h1>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border",
                        isMaintenance
                          ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          isMaintenance ? "bg-red-500 animate-pulse" : "bg-emerald-500 animate-pulse"
                        )}
                      />
                      {isMaintenance ? "MAINTENANCE" : "ONLINE"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-2 flex-wrap">
                    <span>ภาพรวมสถิติ ผู้ใช้งาน และความปลอดภัยแพลตฟอร์ม Practice-Lab</span>
                    {lastUpdated && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                        · อัปเดต {lastUpdated.toLocaleTimeString("th-TH")}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Controls: Auto-Refresh & Manual Refresh */}
              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="flex-1 md:flex-initial flex items-center justify-between gap-2 bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-3 pr-1.5 h-9.5">
                  <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                    Auto-Refresh
                  </span>
                  <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-800" />
                  <Select
                    value={refreshInterval.toString()}
                    onValueChange={(val) => setRefreshInterval(Number(val))}
                  >
                    <SelectTrigger
                      size="sm"
                      className="!h-7 w-auto min-w-[88px] !border-0 !bg-transparent dark:!bg-transparent hover:!bg-transparent shadow-none text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus-visible:ring-0 px-1 cursor-pointer"
                    >
                      <SelectValue>
                        {REFRESH_LABELS[refreshInterval.toString()] ?? `${refreshInterval}s`}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs">
                      {REFRESH_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="button"
                  onClick={() => fetchStats(true)}
                  disabled={refreshing}
                  variant="outline"
                  size="icon"
                  className="h-9.5 w-9.5 shrink-0 rounded-xl border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  title="รีเฟรชข้อมูลตอนนี้"
                >
                  <RefreshCw className={cn("size-4 text-zinc-600 dark:text-zinc-300", refreshing && "animate-spin text-amber-500")} />
                </Button>
              </div>
            </div>

            {/* Responsive Quick Navigation Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/70">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-950/50 hover:bg-white dark:hover:bg-zinc-900 hover:border-amber-500/40 transition-all"
                  >
                    <div className={cn("size-8.5 rounded-lg border flex items-center justify-center shrink-0", item.iconBg)}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1">
                        <span>{item.label}</span>
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate hidden sm:block">
                        {item.sub}
                      </div>
                    </div>
                    <ArrowUpRight className="size-3.5 text-zinc-400 group-hover:text-amber-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 hidden sm:block" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* ─── System Status Banners (Responsive Stack) ─── */}
        {(stats.systemSettings?.maintenanceMode ||
          (stats.systemSettings?.announcementEnabled && stats.systemSettings.announcementText)) && (
          <div className="space-y-3">
            {stats.systemSettings.maintenanceMode && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="p-2 bg-red-500/20 rounded-xl shrink-0">
                    <AlertTriangle className="size-5 text-red-500 dark:text-red-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-red-600 dark:text-red-400 font-bold text-xs sm:text-sm">
                      โหมดซ่อมบำรุงเปิดใช้งานอยู่ (Maintenance Mode)
                    </h3>
                    <p className="text-red-600/80 dark:text-red-400/80 text-xs mt-0.5">
                      ผู้ใช้งานทั่วไป ผู้เรียน และผู้สอนจะไม่สามารถเข้าใช้งานระบบได้ในขณะนี้
                    </p>
                  </div>
                </div>
                <Link href="/admin/settings" className="shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto rounded-xl border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer text-xs font-bold"
                  >
                    ไปหน้าตั้งค่า
                  </Button>
                </Link>
              </div>
            )}

            {stats.systemSettings.announcementEnabled && stats.systemSettings.announcementText && (
              <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="p-2 bg-sky-500/20 rounded-xl shrink-0">
                    <Megaphone className="size-5 text-sky-600 dark:text-sky-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sky-700 dark:text-sky-400 font-bold text-xs sm:text-sm">
                      ประกาศระบบกำลังทำงาน (Announcement)
                    </h3>
                    <p className="text-sky-700/80 dark:text-sky-300/80 text-xs mt-0.5 line-clamp-2">
                      {stats.systemSettings.announcementText}
                    </p>
                  </div>
                </div>
                <Link href="/admin/settings" className="shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto rounded-xl border-sky-500/30 text-sky-700 dark:text-sky-400 hover:bg-sky-500/15 cursor-pointer text-xs font-bold"
                  >
                    จัดการประกาศ
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ─── 4 Key Metric Cards (Clean Responsive 2x2 -> 4x1) ─── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Users */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                บัญชีทั้งหมด
              </span>
              <span className="size-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500 shrink-0">
                <Users className="size-4" />
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-zinc-950 dark:text-zinc-50">
                {stats.users.total.toLocaleString()}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold">
                <Wifi className="size-2.5 shrink-0" />
                <span>Active วันนี้ {stats.activeUsersToday.toLocaleString()}</span>
              </div>
            </div>
          </Card>

          {/* Classrooms */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                ห้องเรียน
              </span>
              <span className="size-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
                <FolderClosed className="size-4" />
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-zinc-950 dark:text-zinc-50">
                {stats.classrooms.toLocaleString()}
              </div>
              <div className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                ลงทะเบียนรวม {stats.enrollments.toLocaleString()} ครั้ง
              </div>
            </div>
          </Card>

          {/* Assignments */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                งาน &amp; ข้อสอบ
              </span>
              <span className="size-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                <BookOpen className="size-4" />
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-zinc-950 dark:text-zinc-50">
                {stats.assignments.toLocaleString()}
              </div>
              <div className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                มอบหมายในทุกห้องเรียน
              </div>
            </div>
          </Card>

          {/* Submissions */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                การส่งงาน
              </span>
              <span className="size-8 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-500 shrink-0">
                <CheckCircle2 className="size-4" />
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black tabular-nums text-zinc-950 dark:text-zinc-50">
                {stats.submissions.toLocaleString()}
              </div>
              <div className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                ตรวจคะแนนอัตโนมัติแล้ว
              </div>
            </div>
          </Card>
        </div>

        {/* ─── User Breakdown Chart + Recent Users & Classrooms ─── */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Role Distribution Donut Chart */}
          <Card className="xl:col-span-4 bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl overflow-hidden flex flex-col shadow-xs">
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 pb-3.5 px-5 pt-4">
              <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                สัดส่วนผู้ใช้งาน
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                แบ่งตามประเภทบัญชีในระบบ
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
              {stats.users.total === 0 ? (
                <div className="flex-1 min-h-[220px] flex items-center justify-center text-zinc-500 text-xs">
                  ยังไม่มีข้อมูลผู้ใช้
                </div>
              ) : (
                <>
                  <div className="relative h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={roleData}
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={82}
                          paddingAngle={4}
                          dataKey="value"
                          stroke="none"
                        >
                          {roleData.map((entry) => (
                            <Cell key={entry.key} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#09090b",
                            borderColor: "#27272a",
                            borderRadius: "10px",
                            fontSize: "12px",
                            fontWeight: "bold",
                          }}
                          itemStyle={{ color: "#f4f4f5" }}
                          formatter={(value: unknown) => [`${value} บัญชี`, "จำนวน"]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Center Total Readout */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-black tabular-nums text-zinc-950 dark:text-zinc-50">
                        {stats.users.total.toLocaleString()}
                      </span>
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase">
                        บัญชีรวม
                      </span>
                    </div>
                  </div>

                  {/* Clean Custom Breakdown Rows */}
                  <div className="space-y-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
                    {roleData.map((r) => {
                      const pct = stats.users.total > 0 ? Math.round((r.value / stats.users.total) * 100) : 0;
                      return (
                        <div key={r.key} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-medium">
                            <span
                              className="size-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: r.color }}
                            />
                            <span>{r.name}</span>
                          </span>
                          <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {r.value.toLocaleString()}{" "}
                            <span className="text-[10px] font-normal text-zinc-400">({pct}%)</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Recent Users & Recent Classrooms */}
          <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Newest Users */}
            <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl overflow-hidden shadow-xs flex flex-col">
              <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 pb-3.5 px-5 pt-4 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <UserIcon className="size-4 text-emerald-500" />
                  <span>สมาชิกล่าสุด</span>
                </CardTitle>
                <Link
                  href="/admin/users"
                  className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>ทั้งหมด</span>
                  <ChevronRight className="size-3" />
                </Link>
              </CardHeader>
              <CardContent className="p-0 flex-1">
                {stats.recentUsers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-500">ยังไม่มีข้อมูลสมาชิก</div>
                ) : (
                  <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                    {stats.recentUsers.map((u) => (
                      <div
                        key={u.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={cn(
                              "size-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border",
                              u.role === "ADMIN"
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                : u.role === "TEACHER"
                                ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                            )}
                          >
                            {u.image ? (
                              <img src={u.image} alt={u.name} className="w-full h-full object-cover" />
                            ) : (
                              u.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs truncate">
                              {u.name}
                            </div>
                            <div className="text-[10px] text-zinc-500 truncate">{u.email}</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={cn(
                              "inline-block text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md border",
                              u.role === "ADMIN"
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                : u.role === "TEACHER"
                                ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                            )}
                          >
                            {u.role === "TEACHER" ? "ผู้สอน" : u.role === "ADMIN" ? "แอดมิน" : "ผู้เรียน"}
                          </span>
                          <div className="flex items-center justify-end gap-1 text-[9px] text-zinc-400 mt-1">
                            <Clock className="size-2.5" />
                            {new Date(u.createdAt).toLocaleDateString("th-TH")}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Newest Classrooms */}
            <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl overflow-hidden shadow-xs flex flex-col">
              <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 pb-3.5 px-5 pt-4 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <FolderClosed className="size-4 text-indigo-500" />
                  <span>ห้องเรียนล่าสุด</span>
                </CardTitle>
                <Link
                  href="/classroom"
                  className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>ทั้งหมด</span>
                  <ChevronRight className="size-3" />
                </Link>
              </CardHeader>
              <CardContent className="p-0 flex-1">
                {stats.recentClassrooms.length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-500">ยังไม่มีห้องเรียน</div>
                ) : (
                  <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                    {stats.recentClassrooms.map((c) => (
                      <Link
                        key={c.id}
                        href={`/classroom/${c.id}`}
                        className="px-4 py-3.5 flex flex-col gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 text-xs sm:text-sm truncate transition-colors">
                            {c.name}
                          </span>
                          <span className="flex items-center gap-1 text-[9px] text-zinc-400 shrink-0">
                            <Clock className="size-2.5" />
                            {new Date(c.createdAt).toLocaleDateString("th-TH")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          <GraduationCap className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">สอนโดย {c.teacher.name}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ─── Security Violations & System Errors ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Security & Anti-Cheat */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 pb-3.5 px-5 pt-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <ShieldAlert className="size-4 text-red-500" />
                  <span>การทุจริต &amp; ความปลอดภัย</span>
                </CardTitle>
                <div className="flex items-center gap-2">
                  <span className="bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 px-2 py-0.5 rounded-md text-[10px] flex items-center gap-1 font-bold font-mono">
                    <Ban className="size-2.5" />
                    Banned IPs: {stats.bannedIPs.toLocaleString()}
                  </span>
                  <Link
                    href="/admin/security"
                    className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
                  >
                    <span>จัดการ</span>
                    <ChevronRight className="size-3" />
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              {stats.recentViolations.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  ไม่มีประวัติการทุจริตข้อสอบล่าสุด
                </div>
              ) : (
                <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                  {stats.recentViolations.map((v) => (
                    <div
                      key={v.id}
                      className="px-4 py-3.5 flex flex-col gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="size-7 rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0 flex items-center justify-center text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
                            {v.student.image ? (
                              <img src={v.student.image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              v.student.name.charAt(0)
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {v.student.name}
                            </p>
                            <p className="text-[10px] text-zinc-500 truncate">
                              {v.assignment.title}
                            </p>
                          </div>
                        </div>
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0">
                          {v.type}
                        </span>
                      </div>
                      {v.details && (
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 italic pl-9.5 line-clamp-2">
                          &ldquo;{v.details}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* System Errors Snapshot */}
          <Card className="bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 pb-3.5 px-5 pt-4 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <XCircle className="size-4 text-orange-500" />
                <span>ข้อผิดพลาดระบบล่าสุด</span>
              </CardTitle>
              <Link
                href="/admin/logs"
                className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
              >
                <span>ดู Logs</span>
                <ChevronRight className="size-3" />
              </Link>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              {stats.recentErrors.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  ไม่พบข้อผิดพลาดระบบในขณะนี้ 🎉
                </div>
              ) : (
                <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                  {stats.recentErrors.map((e) => (
                    <div
                      key={e.id}
                      className="px-4 py-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                          {e.action}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                          {new Date(e.createdAt).toLocaleString("th-TH")}
                        </span>
                      </div>
                      <p className="text-xs text-red-500 dark:text-red-400 line-clamp-2 break-words">
                        {e.details}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
