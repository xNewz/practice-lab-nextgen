"use client";

import React, { useState, useEffect, useRef, startTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Calculator,
  Award,
  LogOut,
  GraduationCap,
  Presentation,
  BookOpen,
  Users,
  Menu,
  X,
  LayoutDashboard,
  FolderClosed,
  Loader2,
  ChevronRight,
  ChevronDown,
  UserCog,
  ShieldAlert,
  Activity,
  BarChart,
  ScrollText,
  Settings,
  Cpu
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSessionAction, logoutAction, updateProfileAction, pingAction } from "@/app/actions/auth";
import {
  getMyPdpaStatusAction,
  updateEmailConsentAction,
  exportMyDataAction,
  deleteMyAccountAction,
} from "@/app/actions/pdpa";
import { openCookieSettings } from "@/components/CookieConsent";
import { Button } from "./ui/button";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "next-themes";
import { Moon, Sun, Laptop, Download, Cookie, Trash2, ShieldCheck } from "lucide-react";

interface UserSession {
  userId: string;
  email: string;
  name: string;
  image?: string;
  role: "LEARNER" | "TEACHER" | "ADMIN";
}

interface ClassroomShort {
  id: string;
  name: string;
  code: string;
}

export default function AppLayout({
  children,
  initialSession = null,
  initialClassrooms = [],
}: {
  children: React.ReactNode;
  initialSession?: UserSession | null;
  initialClassrooms?: ClassroomShort[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<UserSession | null>(initialSession);
  const [classrooms, setClassrooms] = useState<ClassroomShort[]>(initialClassrooms);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showClassesDropdown, setShowClassesDropdown] = useState(true);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // PDPA states in Profile Modal
  const [emailConsent, setEmailConsent] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [pdpaNotice, setPdpaNotice] = useState<string | null>(null);

  // States for custom dropdown menus
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [mobileUserMenuOpen, setMobileUserMenuOpen] = useState(false);

  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const mobileUserMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (desktopMenuRef.current && !desktopMenuRef.current.contains(e.target as Node)) {
        setDesktopMenuOpen(false);
      }
      if (mobileUserMenuRef.current && !mobileUserMenuRef.current.contains(e.target as Node)) {
        setMobileUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (user && showProfileModal) {
      setProfileName(user.name);
      setProfileEmail(user.email);
      setCurrentPassword("");
      setNewPassword("");
      setProfileError(null);
      setProfileSuccess(false);
      setPdpaNotice(null);
      setShowDeleteConfirm(false);
      setDeleteConfirmText("");
      getMyPdpaStatusAction()
        .then((res) => {
          if (res.success && res.data) {
            setEmailConsent(res.data.emailConsent);
          }
        })
        .catch(() => {});
    }
  }, [showProfileModal, user]);

  const handleToggleEmailConsent = async (nextVal: boolean) => {
    setSavingConsent(true);
    setPdpaNotice(null);
    const res = await updateEmailConsentAction(nextVal);
    setSavingConsent(false);
    if (res.success) {
      setEmailConsent(nextVal);
      setPdpaNotice(
        nextVal
          ? "บันทึกความยินยอมรับอีเมลแจ้งเตือนเรียบร้อยแล้ว"
          : "ถอนความยินยอมรับอีเมลแจ้งเตือนเรียบร้อยแล้ว"
      );
    } else {
      setProfileError(res.error || "ไม่สามารถบันทึกความยินยอมได้");
    }
  };

  const handleExportMyData = async () => {
    setExportingData(true);
    setPdpaNotice(null);
    const res = await exportMyDataAction();
    setExportingData(false);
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
      setPdpaNotice("ดาวน์โหลดสำเนาข้อมูลส่วนบุคคลเรียบร้อยแล้ว");
    } else {
      setProfileError(res.error || "ไม่สามารถส่งออกข้อมูลได้");
    }
  };

  const handleDeleteMyAccount = async () => {
    setDeletingAccount(true);
    setProfileError(null);
    const res = await deleteMyAccountAction(deleteConfirmText);
    setDeletingAccount(false);
    if (res.success) {
      setShowProfileModal(false);
      setUser(null);
      setClassrooms([]);
      router.push("/");
      router.refresh();
    } else {
      setProfileError(res.error || "ไม่สามารถลบบัญชีได้");
    }
  };

  const handleUpdateProfile = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(false);
    setUpdatingProfile(true);

    const formData = new FormData(e.currentTarget);

    // Run async actions outside of startTransition
    (async () => {
      try {
        const res = await updateProfileAction(null, formData);
        setUpdatingProfile(false);
        if (res.success) {
          setProfileSuccess(true);
          const updatedSession = await getSessionAction();
          setUser(updatedSession);

          // Clear password fields on successful save
          setCurrentPassword("");
          setNewPassword("");

          startTransition(() => {
            router.refresh();
          });
        } else {
          setProfileError(res.error || "เกิดข้อผิดพลาดในการบันทึกข้อมูล");
        }
      } catch (err) {
        setUpdatingProfile(false);
        setProfileError("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
      }
    })();
  };

  useEffect(() => {
    setUser(initialSession);
    setClassrooms(initialClassrooms);
    setLoading(false);
  }, [initialSession, initialClassrooms]);

  // Keep-alive ping to update online status (skip immediate ping on mount to avoid redundant POST)
  useEffect(() => {
    if (!user) return;

    const ping = async () => {
      try {
        await pingAction();
      } catch {
        // Ignore transient network/HMR errors during background keep-alive
      }
    };

    const interval = setInterval(ping, 60000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = async () => {
    startTransition(async () => {
      await logoutAction();
      setUser(null);
      setClassrooms([]);
      setMobileMenuOpen(false);
      router.push("/");
      router.refresh();
    });
  };

  const dashboardNavGroups = [
    {
      label: "การเรียนรู้ (Learning)",
      items: [
        ...(user ? [{
          href: "/learn",
          label: "บทเรียน",
          icon: BookOpen,
        }] : []),
        {
          href: "/playground",
          label: "ต่อวงจร (Playground)",
          icon: Cpu,
        },
        ...(user ? [{
          href: "/quiz",
          label: "เกมตอบคำถาม (Quiz)",
          icon: Award,
        }] : []),
        ...(user ? [{
          href: "/classroom",
          label: "ห้องเรียนทั้งหมด",
          icon: LayoutDashboard,
        }] : []),
      ]
    },
    ...(user?.role === "ADMIN" ? [{
      label: "ระบบแอดมิน (Admin Panel)",
      items: [
        {
          href: "/admin",
          label: "แผงควบคุม (Dashboard)",
          icon: Activity,
          exact: true
        },
        {
          href: "/admin/users",
          label: "จัดการผู้ใช้งาน",
          icon: Users,
        },
        {
          href: "/admin/security",
          label: "ความปลอดภัย (IP)",
          icon: ShieldAlert,
        },
        {
          href: "/admin/logs",
          label: "บันทึกระบบ (Logs)",
          icon: ScrollText,
        },
        {
          href: "/admin/settings",
          label: "ตั้งค่าระบบ",
          icon: Settings,
        }
      ]
    }] : [])
  ].filter(group => group.items.length > 0);

  // Mobile drawer toggle
  const toggleMobileMenu = () => setMobileMenuOpen(!mobileMenuOpen);

  // Loading spinner during initial load to prevent layout flashes
  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center text-zinc-500 dark:text-zinc-400">
        <Loader2 className="size-8 text-indigo-400 animate-spin mb-3" />
        <span className="text-xs uppercase tracking-wider font-semibold">กำลังโหลด...</span>
      </div>
    );
  }

  // 1. LANDING PAGE LAYOUT (Logged out users)
  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col">
        {/* Precision top navbar */}
        <header className="sticky top-0 z-50 w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl">
          <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
            <div className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4">
              {/* Brand */}
              <Link href="/" className="flex items-center gap-2 group cursor-pointer shrink-0">
                <Image
                  src="/icon.svg"
                  alt="Practice-Lab"
                  width={32}
                  height={32}
                  unoptimized
                  className="size-7 sm:size-8 rounded-lg shrink-0 transition-transform group-hover:scale-105"
                />
                <span className="font-black text-sm sm:text-base tracking-tight text-zinc-950 dark:text-zinc-50">
                  Practice-Lab
                </span>
              </Link>

              {/* Right Actions */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Link
                  href="/playground"
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors"
                >
                  <Cpu className="size-3.5" />
                  <span>Playground</span>
                </Link>
                <ThemeToggle />
                <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" />
                <Link href="/login">
                  <Button
                    variant="ghost"
                    className="h-9 px-2.5 sm:px-3.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer rounded-lg"
                  >
                    เข้าสู่ระบบ
                  </Button>
                </Link>
                <Link href="/register">
                  <Button className="h-9 px-3 sm:px-4 bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-xs cursor-pointer rounded-lg shadow-xs">
                    <span className="sm:hidden">สมัคร</span>
                    <span className="hidden sm:inline">สมัครสมาชิกฟรี</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Content container */}
        <main className="flex-1 flex flex-col justify-start">
          {children}
        </main>
      </div>
    );
  }

  // 2. DASHBOARD LAYOUT (Logged in users - Sidebar Workspace Layout)
  return (
    <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col lg:flex-row">

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-[260px] border-r border-zinc-200 dark:border-zinc-900 bg-zinc-50/60 dark:bg-zinc-950/60 backdrop-blur-md flex-col justify-between shrink-0 h-screen sticky top-0 z-30">

        {/* Top brand & navigation */}
        <div className="p-4 space-y-6 overflow-y-auto flex-1">
          {/* Logo */}
          <Link href="/classroom" className="flex items-center gap-2.5 group px-2">
            <Image
              src="/icon.svg"
              alt="Practice-Lab"
              width={28}
              height={28}
              unoptimized
              className="size-7 rounded-lg shrink-0 transition-transform group-hover:scale-105"
            />
            <span className="font-black text-base bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-500 dark:from-zinc-100 dark:via-zinc-200 dark:to-zinc-400 text-transparent bg-clip-text font-heading uppercase tracking-wider">
              Practice-Lab
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="space-y-4">
            {dashboardNavGroups.map((group, idx) => (
              <div key={idx} className="space-y-1">
                <span className="px-2.5 text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-2">{group.label}</span>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = (item as any).exact
                    ? pathname === item.href
                    : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border border-transparent group",
                        isActive
                          ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.08)]"
                          : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-white/30 dark:hover:bg-zinc-900/30"
                      )}
                    >
                      <Icon className={cn("size-4 shrink-0 transition-transform", isActive ? "text-indigo-400 scale-110" : "text-zinc-500 group-hover:text-zinc-350")} />
                      <div className="flex flex-col">
                        <span>{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Quick Classroom access in sidebar */}
          {classrooms.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-zinc-200/60 dark:border-zinc-900/60">
              <button
                onClick={() => setShowClassesDropdown(!showClassesDropdown)}
                className="w-full flex items-center justify-between px-2.5 text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2 cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
              >
                <span>ห้องเรียนทั้งหมด ({classrooms.length})</span>
                <ChevronDown className={cn("size-3 transition-transform", showClassesDropdown ? "" : "transform -rotate-90")} />
              </button>

              {showClassesDropdown && (
                <div className="space-y-0.5 pl-1.5 max-h-[220px] overflow-y-auto pr-1">
                  {classrooms.map((cls) => {
                    const isActive = pathname.startsWith(`/classroom/${cls.id}`);
                    return (
                      <Link
                        key={cls.id}
                        href={`/classroom/${cls.id}`}
                        className={cn(
                          "flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-all border border-transparent",
                          isActive
                            ? "bg-white/80 dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold"
                            : "text-zinc-500 dark:text-zinc-450 hover:text-zinc-250 hover:bg-white/20 dark:hover:bg-zinc-900/20"
                        )}
                        title={cls.name}
                      >
                        <FolderClosed className={cn("size-3.5 shrink-0", isActive ? "text-indigo-400" : "text-zinc-650")} />
                        <span className="truncate">{cls.name}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Info & Profile at Bottom */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-900 bg-zinc-50/20 dark:bg-zinc-950/20">
          <div className="flex items-center gap-2.5 p-1 rounded-xl bg-white/40 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-900 px-3 py-2.5">
            <div className={`size-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 overflow-hidden ${user.role === "TEACHER" ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              }`}>
              {user.image ? <img src={user.image} alt={user.name} className="w-full h-full object-cover" /> : user.name.charAt(0)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-bold text-xs text-zinc-800 dark:text-zinc-200 truncate" title={user.name}>{user.name}</div>
              <span className={cn(
                "inline-block text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md border mt-0.5",
                user.role === "TEACHER" ? "bg-indigo-500/5 text-indigo-400 border-indigo-500/20" : "bg-emerald-500/5 text-emerald-400 border-emerald-500/20"
              )}>
                {user.role === "TEACHER" ? "ผู้สอน" : user.role === "ADMIN" ? "แอดมิน" : "ผู้เรียน"}
              </span>
            </div>

            <div className="relative" ref={desktopMenuRef}>
              <Button
                onClick={(e: React.MouseEvent) => { e.stopPropagation(); setDesktopMenuOpen(!desktopMenuOpen); setMobileUserMenuOpen(false); }}
                variant="ghost"
                size="icon"
                className="size-8 text-zinc-500 hover:text-indigo-400 hover:bg-indigo-500/10 border border-transparent hover:border-indigo-500/10 rounded-lg shrink-0 cursor-pointer focus-visible:ring-0"
              >
                <UserCog className="size-4" />
              </Button>

              {desktopMenuOpen && (
                <div
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  className="absolute bottom-full mb-2 right-0 w-48 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 font-bold border-b border-zinc-200 dark:border-zinc-800">บัญชีของฉัน</div>

                  <button onClick={() => { setDesktopMenuOpen(false); setShowProfileModal(true); }} className="w-full flex items-center px-3 py-2.5 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                    <UserCog className="mr-2 size-3.5" />
                    <span>แก้ไขข้อมูลส่วนตัว</span>
                  </button>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 my-1" />
                  <div className="px-3 py-1.5 text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">เปลี่ยนธีม</div>

                  <button onClick={() => setTheme("light")} className="w-full flex items-center px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                    <Sun className="mr-2 size-3.5" />
                    <span>สว่าง (Light)</span>
                  </button>
                  <button onClick={() => setTheme("dark")} className="w-full flex items-center px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                    <Moon className="mr-2 size-3.5" />
                    <span>มืด (Dark)</span>
                  </button>
                  <button onClick={() => setTheme("system")} className="w-full flex items-center px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                    <Laptop className="mr-2 size-3.5" />
                    <span>ตามระบบ (System)</span>
                  </button>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 my-1" />

                  <button onClick={handleLogout} className="w-full flex items-center px-3 py-2.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                    <LogOut className="mr-2 size-3.5" />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

      </aside>

      {/* MOBILE HEADER */}
      <header className="lg:hidden h-14 border-b border-zinc-200 dark:border-zinc-900 bg-zinc-50/80 dark:bg-zinc-950/80 backdrop-blur-md flex items-center justify-between px-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Button
            onClick={toggleMobileMenu}
            variant="ghost"
            size="icon"
            className="size-9 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-white/50 dark:hover:bg-zinc-900/50 cursor-pointer"
          >
            <Menu className="size-5" />
          </Button>

          <Link href="/classroom" className="flex items-center gap-2">
            <Image
              src="/icon.svg"
              alt="Practice-Lab"
              width={24}
              height={24}
              unoptimized
              className="size-6 rounded-md shrink-0"
            />
            <span className="font-extrabold text-sm uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
              Practice-Lab
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {/* User Badge initials */}
          <div className={`size-7.5 rounded-full flex items-center justify-center font-bold text-xs overflow-hidden ${user.role === "TEACHER" ? "bg-indigo-500/10 text-indigo-400" : "bg-emerald-400/10 text-emerald-400"
            }`}>
            {user.image ? <img src={user.image} alt={user.name} className="w-full h-full object-cover" /> : user.name.charAt(0)}
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER DRAWER */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop overlay */}
          <div
            onClick={toggleMobileMenu}
            className="fixed inset-0 bg-white/70 dark:bg-black/70 backdrop-blur-xs transition-opacity duration-300"
          />

          {/* Drawer container */}
          <div className="relative w-64 bg-zinc-50 dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-900 h-full flex flex-col justify-between z-10 shadow-2xl p-4">

            <div className="space-y-6">
              {/* Header inside drawer */}
              <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-900">
                <div className="flex items-center gap-2">
                  <Image
                    src="/icon.svg"
                    alt="Practice-Lab"
                    width={24}
                    height={24}
                    unoptimized
                    className="size-6 rounded-md shrink-0"
                  />
                  <span className="font-extrabold text-xs uppercase tracking-wider text-zinc-800 dark:text-zinc-200">Menu</span>
                </div>
                <Button
                  onClick={toggleMobileMenu}
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-white dark:hover:bg-zinc-900"
                >
                  <X className="size-4" />
                </Button>
              </div>

              {/* Navigation Items */}
              <div className="space-y-4">
                {dashboardNavGroups.map((group, idx) => (
                  <div key={idx} className="space-y-1">
                    <span className="px-2.5 text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-2">{group.label}</span>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = (item as any).exact
                        ? pathname === item.href
                        : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border border-transparent",
                            isActive
                              ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
                              : "text-zinc-500 dark:text-zinc-450 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-white/30 dark:hover:bg-zinc-900/30"
                          )}
                        >
                          <Icon className="size-4" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Classrooms quick links on mobile */}
              {classrooms.length > 0 && (
                <div className="space-y-1 pt-2 border-t border-zinc-200 dark:border-zinc-900">
                  <span className="px-2.5 text-[9px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">ห้องเรียนของคุณ</span>
                  <div className="space-y-0.5 max-h-[180px] overflow-y-auto">
                    {classrooms.map((cls) => {
                      const isActive = pathname.startsWith(`/classroom/${cls.id}`);
                      return (
                        <Link
                          key={cls.id}
                          href={`/classroom/${cls.id}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-all border border-transparent",
                            isActive
                              ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold"
                              : "text-zinc-500 dark:text-zinc-450 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-white/20 dark:hover:bg-zinc-900/20"
                          )}
                        >
                          <FolderClosed className="size-3.5 text-zinc-650" />
                          <span className="truncate">{cls.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Logout in Mobile drawer */}
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-900">
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/40 dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-900/60">
                <div className="flex items-center gap-2">
                  <div className="size-7 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-700 dark:text-zinc-300 overflow-hidden">
                    {user.image ? <img src={user.image} alt={user.name} className="w-full h-full object-cover" /> : user.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[11px] text-zinc-800 dark:text-zinc-200 truncate w-[100px]">{user.name}</div>
                    <span className="text-[8px] font-bold text-zinc-500 uppercase">
                      {user.role === "TEACHER" ? "ผู้สอน" : user.role === "ADMIN" ? "แอดมิน" : "ผู้เรียน"}
                    </span>
                  </div>
                </div>

                <div className="relative" ref={mobileUserMenuRef}>
                  <Button
                    onClick={(e: React.MouseEvent) => { e.stopPropagation(); setMobileUserMenuOpen(!mobileUserMenuOpen); setDesktopMenuOpen(false); }}
                    variant="ghost"
                    size="icon"
                    className="size-8 text-zinc-500 hover:text-indigo-400 rounded-lg cursor-pointer focus-visible:ring-0"
                  >
                    <Menu className="size-4" />
                  </Button>

                  {mobileUserMenuOpen && (
                    <div
                      onClick={(e: React.MouseEvent) => e.stopPropagation()}
                      className="absolute bottom-full mb-2 right-0 w-48 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-100"
                    >
                      <button onClick={() => { setMobileUserMenuOpen(false); setMobileMenuOpen(false); setShowProfileModal(true); }} className="w-full flex items-center px-3 py-2.5 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                        <UserCog className="mr-2 size-3.5" />
                        <span>แก้ไขข้อมูลส่วนตัว</span>
                      </button>

                      <div className="border-t border-zinc-200 dark:border-zinc-800 my-1" />
                      <div className="px-3 py-1.5 text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">เปลี่ยนธีม</div>

                      <button onClick={() => setTheme("light")} className="w-full flex items-center px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                        <Sun className="mr-2 size-3.5" />
                        <span>สว่าง (Light)</span>
                      </button>
                      <button onClick={() => setTheme("dark")} className="w-full flex items-center px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                        <Moon className="mr-2 size-3.5" />
                        <span>มืด (Dark)</span>
                      </button>
                      <button onClick={() => setTheme("system")} className="w-full flex items-center px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
                        <Laptop className="mr-2 size-3.5" />
                        <span>ตามระบบ (System)</span>
                      </button>

                      <div className="border-t border-zinc-200 dark:border-zinc-800 my-1" />

                      <button onClick={handleLogout} className="w-full flex items-center px-3 py-2.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                        <LogOut className="mr-2 size-3.5" />
                        <span>ออกจากระบบ</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {children}
      </main>

      {/* EDIT PROFILE MODAL */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 dark:bg-black/80 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl">
            <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCog className="size-5 text-indigo-400" />
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">แก้ไขข้อมูลส่วนตัว</h3>
              </div>
              <Button
                type="button"
                onClick={() => setShowProfileModal(false)}
                variant="ghost"
                size="icon"
                className="size-8 rounded-full text-zinc-500 dark:text-zinc-450 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-6">
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                {profileError && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                    <ShieldAlert className="size-4 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                {profileSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                    <UserCog className="size-4 shrink-0 text-emerald-400" />
                    <span>บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="profileName" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">ชื่อ-นามสกุล</label>
                  <input
                    id="profileName"
                    name="name"
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-750/50 hover:bg-white/60 dark:hover:bg-zinc-900/60 transition-all duration-200"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profileEmail" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">อีเมล</label>
                  <input
                    id="profileEmail"
                    name="email"
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-750/50 hover:bg-white/60 dark:hover:bg-zinc-900/60 transition-all duration-200"
                    required
                  />
                </div>

                <div className="h-px bg-zinc-100 dark:bg-zinc-800 my-4" />

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label htmlFor="newPassword" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase">รหัสผ่านใหม่ (หากต้องการเปลี่ยน)</label>
                  </div>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    className="w-full p-2.5 text-xs rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-750/50 hover:bg-white/60 dark:hover:bg-zinc-900/60 transition-all duration-200"
                  />
                </div>

                {newPassword.trim().length > 0 && (
                  <div className="space-y-1.5 animate-[fadeIn_0.2s_ease-out]">
                    <label htmlFor="currentPassword" className="text-xs font-bold text-yellow-500 uppercase">รหัสผ่านปัจจุบัน (เว้นว่างได้หากสมัครด้วย Google)</label>
                    <input
                      id="currentPassword"
                      name="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่านปัจจุบันของคุณ (ถ้ามี)"
                      className="w-full p-2.5 text-xs rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-750/50 hover:bg-white/60 dark:hover:bg-zinc-900/60 transition-all duration-200"
                    />
                  </div>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowProfileModal(false)}
                    className="h-9 px-4 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    ปิด
                  </Button>
                  <Button
                    type="submit"
                    disabled={updatingProfile}
                    className="h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs cursor-pointer rounded-lg shadow-sm"
                  >
                    {updatingProfile ? (
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="size-3.5 animate-spin" />
                        กำลังบันทึก...
                      </span>
                    ) : (
                      "บันทึกข้อมูล"
                    )}
                  </Button>
                </div>
              </form>

              <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800">
                <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase mb-3">การเชื่อมต่อบัญชี</h4>
                <GoogleLoginButton
                  mode="link"
                  onSuccess={async () => {
                    const session = await getSessionAction();
                    setUser(session);
                    router.refresh();
                  }}
                />
              </div>

              {/* PDPA Privacy & Rights Management */}
              <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-indigo-400" />
                  <span>ความเป็นส่วนตัวและสิทธิ PDPA</span>
                </h4>

                {pdpaNotice && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs">
                    {pdpaNotice}
                  </div>
                )}

                <label className="flex items-start justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 cursor-pointer">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      ยินยอมรับอีเมลแจ้งเตือนแบบฝึกหัด
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      เปิด/ปิดเพื่อขอรับหรือถอนความยินยอมรับอีเมลแจ้งเตือนจากผู้สอน
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailConsent}
                    disabled={savingConsent}
                    onChange={(e) => handleToggleEmailConsent(e.target.checked)}
                    className="mt-1 size-4 accent-indigo-600 rounded cursor-pointer shrink-0"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={openCookieSettings}
                    className="h-9 text-xs border-zinc-200 dark:border-zinc-800 gap-1.5 cursor-pointer"
                  >
                    <Cookie className="size-3.5 text-amber-400" />
                    <span>ตั้งค่าคุกกี้</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleExportMyData}
                    disabled={exportingData}
                    className="h-9 text-xs border-zinc-200 dark:border-zinc-800 gap-1.5 cursor-pointer"
                  >
                    {exportingData ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Download className="size-3.5 text-sky-400" />
                    )}
                    <span>ส่งออกข้อมูล (JSON)</span>
                  </Button>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-1">
                  <Link
                    href="/privacy#pdpa-request"
                    onClick={() => setShowProfileModal(false)}
                    className="text-indigo-500 hover:underline font-medium"
                  >
                    ยื่นคำร้องสิทธิ / แจ้งเหตุรั่วไหล →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
                    className="text-red-500 hover:underline font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                    <span>ลบบัญชีถาวร</span>
                  </button>
                </div>

                {showDeleteConfirm && (
                  <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 space-y-2.5">
                    <p className="text-[11px] text-red-400 leading-relaxed">
                      การลบบัญชีจะลบข้อมูลส่วนตัว คะแนน และประวัติการเรียนทั้งหมดอย่างถาวร พิมพ์ <strong>DELETE</strong> เพื่อยืนยัน:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder="พิมพ์ DELETE"
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-950 border border-red-500/30 text-zinc-900 dark:text-zinc-100"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={deletingAccount || deleteConfirmText.trim() !== "DELETE"}
                        onClick={handleDeleteMyAccount}
                        className="h-8 px-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {deletingAccount ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          "ยืนยันลบ"
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
