"use client";

import React, { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  getUsersAction,
  adminUpdateUserRoleAction,
  adminDeleteUserAction,
  adminCreateUserAction,
} from "@/app/actions/admin";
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
  ShieldAlert,
  Plus,
  Loader2,
  Trash2,
  Search,
  Users,
  GraduationCap,
  User as UserIcon,
  RefreshCw,
  X,
  ArrowLeft,
  FolderClosed,
  BookOpen,
  Clock,
  CheckCircle2,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

type UserRole = "LEARNER" | "TEACHER" | "ADMIN";

interface UserRecord {
  id: string;
  email: string;
  name: string;
  image?: string;
  role: UserRole;
  createdAt: string | Date;
  lastActive?: string | Date;
  _count: { classroomsCreated: number; enrollments: number };
}

const ROLE_CONFIG: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    desc: string;
    badgeClass: string;
    avatarRing: string;
    dotClass: string;
    icon: React.ReactNode;
  }
> = {
  ADMIN: {
    label: "ผู้ดูแลระบบ",
    shortLabel: "แอดมิน",
    desc: "จัดการผู้ใช้และภาพรวมระบบ",
    badgeClass:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
    avatarRing: "ring-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    dotClass: "bg-amber-500",
    icon: <ShieldAlert className="size-3.5 text-amber-500" />,
  },
  TEACHER: {
    label: "ผู้สอน",
    shortLabel: "ผู้สอน",
    desc: "สร้างห้องเรียนและมอบหมายงาน",
    badgeClass:
      "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25",
    avatarRing: "ring-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    dotClass: "bg-indigo-500",
    icon: <GraduationCap className="size-3.5 text-indigo-500" />,
  },
  LEARNER: {
    label: "ผู้เรียน",
    shortLabel: "ผู้เรียน",
    desc: "เข้าร่วมห้องเรียนและทำแบบฝึกหัด",
    badgeClass:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
    avatarRing:
      "ring-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    dotClass: "bg-emerald-500",
    icon: <UserIcon className="size-3.5 text-emerald-500" />,
  },
};

function getOnlineStatus(lastActive: string | Date | undefined) {
  if (!lastActive) return { isOnline: false, text: "ออฟไลน์" };
  const last = new Date(lastActive).getTime();
  const now = Date.now();
  const diffMins = Math.floor((now - last) / (1000 * 60));

  if (diffMins < 5) return { isOnline: true, text: "ออนไลน์" };
  if (diffMins < 60) return { isOnline: false, text: `${diffMins} นาทีที่แล้ว` };

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return { isOnline: false, text: `${diffHours} ชม.ที่แล้ว` };

  const diffDays = Math.floor(diffHours / 24);
  return { isOnline: false, text: `${diffDays} วันที่แล้ว` };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("ALL");

  // Create User Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createData, setCreateData] = useState<{
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }>({ name: "", email: "", password: "", role: "LEARNER" });
  const [createError, setCreateError] = useState<string | null>(null);

  // Delete confirmation state
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fetchUsers = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    const res = await getUsersAction();
    if (res.success && res.users) {
      setUsers(res.users as unknown as UserRecord[]);
      setError(null);
    } else {
      if (!silent) setError(res.error || "ไม่สามารถโหลดข้อมูลผู้ใช้ได้");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("search");
    if (q) setSearch(q);
    fetchUsers(false);
  }, [fetchUsers]);

  const handleRoleChange = (userId: string, newRole: UserRole) => {
    setActionNotice(null);
    startTransition(async () => {
      const res = await adminUpdateUserRoleAction(userId, newRole);
      if (res.success) {
        setActionNotice({
          type: "success",
          text: `อัปเดตสิทธิ์เป็น "${ROLE_CONFIG[newRole].label}" เรียบร้อยแล้ว`,
        });
        await fetchUsers(true);
      } else {
        setActionNotice({
          type: "error",
          text: res.error || "ไม่สามารถเปลี่ยนสิทธิ์ได้",
        });
      }
    });
  };

  const handleDeleteUser = (userId: string) => {
    setActionNotice(null);
    startTransition(async () => {
      const res = await adminDeleteUserAction(userId);
      if (res.success) {
        setDeleteConfirmId(null);
        setActionNotice({ type: "success", text: "ลบบัญชีผู้ใช้เรียบร้อยแล้ว" });
        await fetchUsers(true);
      } else {
        setActionNotice({
          type: "error",
          text: res.error || "ไม่สามารถลบบัญชีผู้ใช้ได้",
        });
      }
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setActionNotice(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.append("name", createData.name);
      formData.append("email", createData.email);
      formData.append("password", createData.password);
      formData.append("role", createData.role);
      const res = await adminCreateUserAction(formData);
      if (res.success) {
        setShowCreateModal(false);
        setCreateData({ name: "", email: "", password: "", role: "LEARNER" });
        setActionNotice({ type: "success", text: "สร้างบัญชีผู้ใช้ใหม่เรียบร้อยแล้ว" });
        await fetchUsers(true);
      } else {
        setCreateError(res.error || "เกิดข้อผิดพลาด");
      }
    });
  };

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    const matchRole = filterRole === "ALL" || u.role === filterRole;
    return matchSearch && matchRole;
  });

  const counts = {
    all: users.length,
    admin: users.filter((u) => u.role === "ADMIN").length,
    teacher: users.filter((u) => u.role === "TEACHER").length,
    learner: users.filter((u) => u.role === "LEARNER").length,
    online: users.filter((u) => getOnlineStatus(u.lastActive).isOnline).length,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-5 animate-pulse">
          <div className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center text-zinc-500">
        <div className="size-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <ShieldAlert className="size-7 text-red-500" />
        </div>
        <p className="text-sm font-medium text-red-500 dark:text-red-400">{error}</p>
        <Button
          onClick={() => fetchUsers(false)}
          variant="outline"
          size="sm"
          className="rounded-xl border-zinc-200 dark:border-zinc-800 cursor-pointer"
        >
          ลองใหม่อีกครั้ง
        </Button>
      </div>
    );
  }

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

          <div className="p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                <span>กลับแผงควบคุมระบบ</span>
              </Link>

              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Users className="size-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                      จัดการผู้ใช้งาน
                    </h1>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                      <Wifi className="size-2.5" />
                      ออนไลน์ {counts.online}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    ตรวจสอบบัญชี อนุมัติสิทธิ์ผู้สอน และสร้างผู้ใช้งานใหม่
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <Button
                type="button"
                onClick={() => fetchUsers(true)}
                disabled={refreshing || isPending}
                variant="outline"
                size="icon"
                className="h-9.5 w-9.5 shrink-0 rounded-xl border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="รีเฟรชรายชื่อ"
              >
                <RefreshCw
                  className={cn(
                    "size-4 text-zinc-600 dark:text-zinc-300",
                    (refreshing || isPending) && "animate-spin text-amber-500"
                  )}
                />
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setCreateError(null);
                  setShowCreateModal(true);
                }}
                className="flex-1 md:flex-initial h-9.5 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-xs cursor-pointer gap-1.5 shadow-xs"
              >
                <Plus className="size-4" />
                <span>เพิ่มผู้ใช้ใหม่</span>
              </Button>
            </div>
          </div>
        </div>

        {/* ─── Action Feedback Toast ─── */}
        {actionNotice && (
          <div
            className={cn(
              "rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2",
              actionNotice.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
            )}
          >
            <span className="flex items-center gap-2">
              {actionNotice.type === "success" ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <ShieldAlert className="size-4 shrink-0" />
              )}
              <span>{actionNotice.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* ─── Interactive Role Filter Summary Cards ─── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              role: "ALL",
              label: "ผู้ใช้ทั้งหมด",
              count: counts.all,
              icon: Users,
              iconClass: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 border-zinc-500/20",
              activeRing: "border-amber-500/60 ring-1 ring-amber-500/25",
            },
            {
              role: "ADMIN",
              label: "ผู้ดูแลระบบ",
              count: counts.admin,
              icon: ShieldAlert,
              iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
              activeRing: "border-amber-500/60 ring-1 ring-amber-500/25",
            },
            {
              role: "TEACHER",
              label: "ผู้สอน",
              count: counts.teacher,
              icon: GraduationCap,
              iconClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
              activeRing: "border-indigo-500/60 ring-1 ring-indigo-500/25",
            },
            {
              role: "LEARNER",
              label: "ผู้เรียน",
              count: counts.learner,
              icon: UserIcon,
              iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
              activeRing: "border-emerald-500/60 ring-1 ring-emerald-500/25",
            },
          ].map((card) => {
            const Icon = card.icon;
            const active = filterRole === card.role;
            return (
              <button
                key={card.role}
                type="button"
                onClick={() => setFilterRole(card.role)}
                className={cn(
                  "text-left rounded-2xl border p-3.5 sm:p-4 bg-white dark:bg-zinc-900/60 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-2",
                  active
                    ? card.activeRing
                    : "border-zinc-200/90 dark:border-zinc-800/90 hover:border-zinc-300 dark:hover:border-zinc-700"
                )}
              >
                <div>
                  <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                    {card.label}
                  </div>
                  <div className="text-2xl font-black tabular-nums text-zinc-950 dark:text-zinc-50 mt-0.5">
                    {card.count.toLocaleString()}
                  </div>
                </div>
                <div className={cn("size-9 rounded-xl border flex items-center justify-center shrink-0", card.iconClass)}>
                  <Icon className="size-4" />
                </div>
              </button>
            );
          })}
        </div>

        {/* ─── Search & Filter Bar ─── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              placeholder="ค้นหาชื่อ หรืออีเมลผู้ใช้งาน..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-9 h-10 rounded-xl bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 text-xs sm:text-sm focus-visible:ring-amber-500/25 focus-visible:border-amber-500/50"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
            {(["ALL", "ADMIN", "TEACHER", "LEARNER"] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setFilterRole(role)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                  filterRole === role
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                )}
              >
                {role === "ALL"
                  ? "ทั้งหมด"
                  : ROLE_CONFIG[role].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* ─── Users List (Empty State / Desktop Table / Mobile Cards) ─── */}
        {filteredUsers.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 py-16 flex flex-col items-center gap-2 text-zinc-500">
            <Users className="size-10 text-zinc-300 dark:text-zinc-700" />
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              ไม่พบผู้ใช้งานที่ตรงกับเงื่อนไข
            </p>
            {(search || filterRole !== "ALL") && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setFilterRole("ALL");
                }}
                className="mt-1 rounded-xl text-xs cursor-pointer"
              >
                ล้างตัวกรอง
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table (md+) */}
            <div className="hidden md:block rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-zinc-50/90 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[11px] font-bold uppercase tracking-wider">
                      <th className="px-5 py-3.5">ผู้ใช้งาน</th>
                      <th className="px-5 py-3.5">กิจกรรม &amp; วันที่สมัคร</th>
                      <th className="px-5 py-3.5">บทบาท / สิทธิ์</th>
                      <th className="px-5 py-3.5 text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                    {filteredUsers.map((u) => {
                      const cfg = ROLE_CONFIG[u.role];
                      const online = getOnlineStatus(u.lastActive);
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors group"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3 min-w-[240px]">
                              <div className="relative shrink-0">
                                <div
                                  className={cn(
                                    "size-9.5 rounded-full flex items-center justify-center font-black text-xs overflow-hidden ring-2",
                                    cfg.avatarRing
                                  )}
                                >
                                  {u.image ? (
                                    <img src={u.image} alt={u.name} className="w-full h-full object-cover" />
                                  ) : (
                                    u.name.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <span
                                  title={online.text}
                                  className={cn(
                                    "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900",
                                    online.isOnline ? "bg-emerald-500 animate-pulse" : "bg-zinc-400 dark:bg-zinc-600"
                                  )}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm truncate">
                                  {u.name}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[11px] text-zinc-500 truncate">
                                    {u.email}
                                  </span>
                                  <span className="text-[10px] text-zinc-400 shrink-0">
                                    · {online.text}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3 text-xs text-zinc-500">
                              <span className="inline-flex items-center gap-1">
                                <FolderClosed className="size-3 text-zinc-400" />
                                สร้าง{" "}
                                <strong className="text-zinc-800 dark:text-zinc-200 font-mono">
                                  {u._count.classroomsCreated}
                                </strong>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="size-3 text-zinc-400" />
                                เรียน{" "}
                                <strong className="text-zinc-800 dark:text-zinc-200 font-mono">
                                  {u._count.enrollments}
                                </strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-zinc-400 mt-1">
                              <Clock className="size-2.5" />
                              <span>
                                สมัคร{" "}
                                {new Date(u.createdAt).toLocaleDateString("th-TH", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <Select
                              disabled={isPending}
                              value={u.role}
                              onValueChange={(val) => handleRoleChange(u.id, val as UserRole)}
                            >
                              <SelectTrigger className="w-[152px] h-8.5 rounded-xl text-xs font-semibold bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 cursor-pointer">
                                <SelectValue>
                                  <span className="flex items-center gap-1.5">
                                    {cfg.icon}
                                    <span>{cfg.label}</span>
                                  </span>
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100">
                                {(["LEARNER", "TEACHER", "ADMIN"] as UserRole[]).map((roleOpt) => (
                                  <SelectItem key={roleOpt} value={roleOpt}>
                                    <div className="flex items-center gap-2">
                                      {ROLE_CONFIG[roleOpt].icon}
                                      <span>{ROLE_CONFIG[roleOpt].label}</span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            {deleteConfirmId === u.id ? (
                              <div className="inline-flex items-center gap-1.5 bg-red-500/10 border border-red-500/25 rounded-xl px-2 py-1">
                                <span className="text-[11px] text-red-600 dark:text-red-400 font-bold pl-1">
                                  ยืนยันลบ?
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                                >
                                  {isPending ? <Loader2 className="size-3 animate-spin" /> : "ลบ"}
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="size-7 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                                  onClick={() => setDeleteConfirmId(null)}
                                >
                                  <X className="size-3.5" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isPending}
                                onClick={() => setDeleteConfirmId(u.id)}
                                className="size-8 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                                title="ลบผู้ใช้"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards (< md) */}
            <div className="md:hidden space-y-3">
              {filteredUsers.map((u) => {
                const cfg = ROLE_CONFIG[u.role];
                const online = getOnlineStatus(u.lastActive);
                return (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <div
                            className={cn(
                              "size-10 rounded-full flex items-center justify-center font-black text-xs overflow-hidden ring-2",
                              cfg.avatarRing
                            )}
                          >
                            {u.image ? (
                              <img src={u.image} alt={u.name} className="w-full h-full object-cover" />
                            ) : (
                              u.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <span
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900",
                              online.isOnline ? "bg-emerald-500 animate-pulse" : "bg-zinc-400 dark:bg-zinc-600"
                            )}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                            {u.name}
                          </div>
                          <div className="text-[11px] text-zinc-500 truncate">{u.email}</div>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0",
                          cfg.badgeClass
                        )}
                      >
                        {cfg.shortLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 pt-1">
                      <span>
                        สร้าง <strong className="text-zinc-800 dark:text-zinc-200">{u._count.classroomsCreated}</strong> ห้อง
                      </span>
                      <span>
                        ลงทะเบียน <strong className="text-zinc-800 dark:text-zinc-200">{u._count.enrollments}</strong> คลาส
                      </span>
                      <span>· {online.text}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800/70">
                      <Select
                        disabled={isPending}
                        value={u.role}
                        onValueChange={(val) => handleRoleChange(u.id, val as UserRole)}
                      >
                        <SelectTrigger className="flex-1 h-9 rounded-xl text-xs font-semibold bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 cursor-pointer">
                          <SelectValue>
                            <span className="flex items-center gap-1.5">
                              {cfg.icon}
                              <span>{cfg.label}</span>
                            </span>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100">
                          {(["LEARNER", "TEACHER", "ADMIN"] as UserRole[]).map((roleOpt) => (
                            <SelectItem key={roleOpt} value={roleOpt}>
                              <div className="flex items-center gap-2">
                                {ROLE_CONFIG[roleOpt].icon}
                                <span>{ROLE_CONFIG[roleOpt].label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {deleteConfirmId === u.id ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleDeleteUser(u.id)}
                            className="h-9 px-3 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                          >
                            {isPending ? <Loader2 className="size-3.5 animate-spin" /> : "ยืนยันลบ"}
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-9 rounded-xl cursor-pointer"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={isPending}
                          onClick={() => setDeleteConfirmId(u.id)}
                          className="size-9 rounded-xl border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-red-500 hover:border-red-500/30 hover:bg-red-500/10 cursor-pointer shrink-0"
                          title="ลบผู้ใช้"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <p className="text-center text-xs text-zinc-500 font-mono">
          แสดง {filteredUsers.length.toLocaleString()} / {users.length.toLocaleString()} ผู้ใช้งาน
        </p>
      </div>

      {/* ─── Redesigned Create User Modal ─── */}
      {showCreateModal && (
        <div
          onClick={() => setShowCreateModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-[fadeIn_0.18s_ease-out]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl overflow-hidden"
          >
            {/* 5-Band Resistor Top Trim */}
            <div className="grid grid-cols-5 h-1.5 w-full">
              <div className="bg-[#7B3F00]" />
              <div className="bg-[#D32F2F]" />
              <div className="bg-[#EF6C00]" />
              <div className="bg-[#2E7D32]" />
              <div className="bg-[#D4AF37]" />
            </div>

            <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Plus className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-zinc-950 dark:text-zinc-50">
                    เพิ่มผู้ใช้ใหม่
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    สร้างบัญชีและกำหนดสิทธิ์ให้ผู้ใช้โดยตรง
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowCreateModal(false)}
                className="size-8 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="size-4" />
              </Button>
            </div>

            <form onSubmit={handleCreateUser} className="p-5 space-y-4">
              {createError && (
                <div className="text-xs text-red-500 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl p-3 flex items-center gap-2">
                  <ShieldAlert className="size-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                  ชื่อ-นามสกุล
                </Label>
                <Input
                  required
                  placeholder="เช่น สมชาย ใจดี"
                  className="bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 h-10 rounded-xl text-xs sm:text-sm"
                  value={createData.name}
                  onChange={(e) => setCreateData({ ...createData, name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                  อีเมล
                </Label>
                <Input
                  type="email"
                  required
                  placeholder="name@school.ac.th"
                  className="bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 h-10 rounded-xl text-xs sm:text-sm"
                  value={createData.email}
                  onChange={(e) => setCreateData({ ...createData, email: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                  รหัสผ่าน
                </Label>
                <Input
                  type="text"
                  required
                  minLength={6}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className="bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 h-10 rounded-xl text-xs sm:text-sm"
                  value={createData.password}
                  onChange={(e) => setCreateData({ ...createData, password: e.target.value })}
                />
              </div>

              {/* Visual Role Cards */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                  ประเภทบัญชี
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["LEARNER", "TEACHER", "ADMIN"] as UserRole[]).map((roleOpt) => {
                    const cfg = ROLE_CONFIG[roleOpt];
                    const active = createData.role === roleOpt;
                    return (
                      <button
                        key={roleOpt}
                        type="button"
                        onClick={() => setCreateData({ ...createData, role: roleOpt })}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border text-center transition-all cursor-pointer",
                          active
                            ? "bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/25 text-zinc-950 dark:text-zinc-50"
                            : "bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-300 dark:hover:border-zinc-700"
                        )}
                      >
                        {cfg.icon}
                        <span className="text-[11px] font-bold">{cfg.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {ROLE_CONFIG[createData.role].desc}
                </p>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreateModal(false)}
                  className="h-9 px-4 rounded-xl text-xs cursor-pointer"
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-9 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-xs cursor-pointer gap-1.5 shadow-xs"
                >
                  {isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                  <span>สร้างบัญชี</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
