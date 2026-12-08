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
  LayoutDashboard,
  FolderClosed,
  Loader2,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  UserCog,
  ShieldAlert,
  Activity,
  BarChart,
  ScrollText,
  Settings,
  Cpu,
  Bug,
  Heart,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSessionAction, updateProfileAction, pingAction } from "@/app/actions/auth";
import {
  getMyPdpaStatusAction,
  updateEmailConsentAction,
  exportMyDataAction,
  deleteMyAccountAction,
} from "@/app/actions/pdpa";
import { openCookieSettings } from "@/components/CookieConsent";
import { Button } from "./ui/button";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BadgeIcon } from "@/components/BadgeIcon";
import { useTheme } from "next-themes";
import { Moon, Sun, Laptop, Download, Cookie, Trash2, ShieldCheck } from "lucide-react";

interface UserSession {
  userId: string;
  email: string;
  name: string;
  image?: string;
  equippedBadgeId?: string | null;
  role: "LEARNER" | "TEACHER" | "ADMIN";
}

interface ClassroomShort {
  id: string;
  name: string;
  code: string;
}

interface DashboardNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

interface DashboardNavGroup {
  label: string;
  items: DashboardNavItem[];
}

function DashboardSidebar({
  user,
  pathname,
  dashboardNavGroups,
  classrooms,
  showClassesDropdown,
  setShowClassesDropdown,
  desktopMenuOpen,
  setDesktopMenuOpen,
  desktopMenuRef,
  theme,
  setTheme,
  onOpenProfile,
  onLogout,
}: {
  user: UserSession;
  pathname: string;
  dashboardNavGroups: DashboardNavGroup[];
  classrooms: ClassroomShort[];
  showClassesDropdown: boolean;
  setShowClassesDropdown: (v: boolean) => void;
  desktopMenuOpen: boolean;
  setDesktopMenuOpen: (v: boolean) => void;
  desktopMenuRef: React.RefObject<HTMLDivElement | null>;
  theme: string | undefined;
  setTheme: (theme: string) => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}) {
  const { setOpenMobile, state, isMobile } = useSidebar();
  const isCollapsed = state === "collapsed" && !isMobile;

  const handleNavClick = () => {
    setOpenMobile(false);
    setDesktopMenuOpen(false);
  };

  const roleLabel =
    user.role === "TEACHER" ? "ผู้สอน" : user.role === "ADMIN" ? "แอดมิน" : "ผู้เรียน";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-3 border-b border-sidebar-border/60 group-data-[collapsible=icon]:px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="Practice-Lab"
              render={<Link href="/classroom" onClick={handleNavClick} />}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg shrink-0 overflow-hidden">
                <Image
                  src="/icon.svg"
                  alt="Practice-Lab"
                  width={32}
                  height={32}
                  unoptimized
                  className="size-8 rounded-lg"
                />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-black uppercase tracking-wider font-heading">
                  Practice-Lab
                </span>
                <span className="truncate text-[11px] text-muted-foreground">
                  Electronics Lab
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-4 px-1.5 py-4 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:gap-2">
        {dashboardNavGroups.map((group, idx) => (
          <SidebarGroup key={idx} className="px-2 py-0.5">
            <SidebarGroupLabel className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider uppercase text-sidebar-foreground/55">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname === item.href ||
                      (item.href !== "/" && pathname.startsWith(item.href));

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.label}
                        className="h-9.5 px-3 gap-3 rounded-lg text-[13px]"
                        render={<Link href={item.href} onClick={handleNavClick} />}
                      >
                        <Icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}

        {classrooms.length > 0 && (
          <>
            <SidebarSeparator className="mx-3 my-0.5 opacity-60 group-data-[collapsible=icon]:hidden" />
            <SidebarGroup className="px-2 py-0.5 group-data-[collapsible=icon]:hidden">
              <SidebarGroupLabel
                render={
                  <button
                    type="button"
                    onClick={() => setShowClassesDropdown(!showClassesDropdown)}
                    className="w-full justify-between mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider uppercase text-sidebar-foreground/55 cursor-pointer hover:text-sidebar-foreground transition-colors"
                  />
                }
              >
                <span>ห้องเรียนทั้งหมด ({classrooms.length})</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform",
                    showClassesDropdown ? "" : "-rotate-90"
                  )}
                />
              </SidebarGroupLabel>

              {showClassesDropdown && (
                <SidebarGroupContent>
                  <SidebarMenu className="gap-1.5">
                    {classrooms.map((cls) => {
                      const isActive = pathname.startsWith(`/classroom/${cls.id}`);
                      return (
                        <SidebarMenuItem key={cls.id}>
                          <SidebarMenuButton
                            isActive={isActive}
                            tooltip={cls.name}
                            className="h-9.5 px-3 gap-3 rounded-lg text-[13px]"
                            render={
                              <Link href={`/classroom/${cls.id}`} onClick={handleNavClick} />
                            }
                          >
                            <FolderClosed />
                            <span>{cls.name}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              )}
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="p-2.5 border-t border-sidebar-border/60 group-data-[collapsible=icon]:p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="relative" ref={desktopMenuRef}>
              {desktopMenuOpen && (
                <div
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  className={cn(
                    "absolute bg-popover/95 text-popover-foreground backdrop-blur-xl border border-border rounded-2xl shadow-2xl shadow-black/15 dark:shadow-black/50 z-50 p-1.5 space-y-1 animate-in fade-in duration-150",
                    isCollapsed
                      ? "bottom-0 left-full ml-2 w-60 slide-in-from-left-2"
                      : "bottom-full mb-2 left-0 right-0 slide-in-from-bottom-2"
                  )}
                >
                  {/* Identity Summary Header */}
                  <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-muted/60 border border-border/60">
                    <div
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 overflow-hidden ring-2",
                        user.role === "ADMIN"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-amber-500/30"
                          : user.role === "TEACHER"
                          ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-indigo-500/30"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-500/30"
                      )}
                    >
                      {user.image ? (
                        <img
                          src={user.image}
                          alt={user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.name.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs flex items-center gap-1 min-w-0">
                        <span className="truncate">{user.name}</span>
                        {user.equippedBadgeId && (
                          <BadgeIcon badgeId={user.equippedBadgeId} size="xs" />
                        )}
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {user.email}
                      </div>
                    </div>
                  </div>

                  {/* Profile Action */}
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopMenuOpen(false);
                      setOpenMobile(false);
                      onOpenProfile();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="size-6 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-foreground transition-colors">
                        <UserCog className="size-3.5" />
                      </span>
                      <span>แก้ไขข้อมูลส่วนตัว</span>
                    </span>
                    <ChevronRight className="size-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  {/* Compact Segmented Theme Switcher */}
                  <div className="px-1.5 pt-1 pb-1.5 space-y-1.5 border-t border-border/70">
                    <div className="px-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      ธีมการแสดงผล
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-muted/70 border border-border/60">
                      {[
                        { id: "light", label: "สว่าง", icon: Sun },
                        { id: "dark", label: "มืด", icon: Moon },
                        { id: "system", label: "ระบบ", icon: Laptop },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTheme(opt.id)}
                            className={cn(
                              "flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all cursor-pointer",
                              active
                                ? "bg-background text-amber-600 dark:text-amber-400 shadow-xs ring-1 ring-border"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Icon className="size-3.5" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Logout Action */}
                  <div className="pt-1 border-t border-border/70">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMobile(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <span className="size-6 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500">
                        <LogOut className="size-3.5" />
                      </span>
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                </div>
              )}

              <SidebarMenuButton
                size="lg"
                tooltip={user.name}
                isActive={desktopMenuOpen}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setDesktopMenuOpen(!desktopMenuOpen);
                }}
                className="cursor-pointer"
              >
                <div
                  className={cn(
                    "size-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 overflow-hidden ring-2",
                    user.role === "ADMIN"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-amber-500/30"
                      : user.role === "TEACHER"
                      ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-indigo-500/30"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-500/30"
                  )}
                >
                  {user.image ? (
                    <img
                      src={user.image}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.name.charAt(0)
                  )}
                </div>
                <div className="grid flex-1 text-left text-xs leading-tight">
                  <span className="flex items-center gap-1 min-w-0">
                    <span className="truncate font-bold">{user.name}</span>
                    {user.equippedBadgeId && (
                      <BadgeIcon badgeId={user.equippedBadgeId} size="xs" />
                    )}
                  </span>
                  <span className="truncate text-[10px] text-muted-foreground">
                    {roleLabel}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
              </SidebarMenuButton>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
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
  const [showClassesDropdown, setShowClassesDropdown] = useState(true);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // PDPA & Linked Provider states in Profile Modal
  const [profileTab, setProfileTab] = useState<"account" | "privacy">("account");
  const [hasGoogleLinked, setHasGoogleLinked] = useState<boolean | null>(null);
  const [hasEmailPassword, setHasEmailPassword] = useState<boolean>(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [pdpaNotice, setPdpaNotice] = useState<string | null>(null);

  // State for account popover menu
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);

  const desktopMenuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (desktopMenuRef.current && !desktopMenuRef.current.contains(e.target as Node)) {
        setDesktopMenuOpen(false);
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
      setProfileTab("account");
      setHasGoogleLinked(null);
      getMyPdpaStatusAction()
        .then((res) => {
          if (res.success && res.data) {
            setEmailConsent(res.data.emailConsent);
            setHasGoogleLinked(Boolean(res.data.hasGoogleLinked));
            setHasEmailPassword(Boolean(res.data.hasEmailPassword));
          }
        })
        .catch(() => {
          setHasGoogleLinked(false);
        });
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
    setDesktopMenuOpen(false);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // Proceed to clear local UI state and navigate cleanly
    }
    setUser(null);
    setClassrooms([]);
    window.location.assign("/");
  };

  const dashboardNavGroups: DashboardNavGroup[] = [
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
        {
          href: "/tools",
          label: "เครื่องมือคำนวณ (Tools)",
          icon: Calculator,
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
    }] : []),
    {
      label: "ช่วยเหลือ (Support)",
      items: [
        {
          href: "/donate",
          label: "สนับสนุนผู้พัฒนา",
          icon: Heart,
        },
        {
          href: "/report-bug",
          label: "แจ้งปัญหา / Bug",
          icon: Bug,
        },
      ],
    },
  ].filter(group => group.items.length > 0);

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
                <Link
                  href="/tools"
                  className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  <Calculator className="size-3.5 text-indigo-500" />
                  <span>เครื่องมือคำนวณ</span>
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

  // 2. DASHBOARD LAYOUT (Logged in users - shadcn/ui Base UI Sidebar)
  return (
    <TooltipProvider>
      <SidebarProvider>
        <DashboardSidebar
          user={user}
          pathname={pathname}
          dashboardNavGroups={dashboardNavGroups}
          classrooms={classrooms}
          showClassesDropdown={showClassesDropdown}
          setShowClassesDropdown={setShowClassesDropdown}
          desktopMenuOpen={desktopMenuOpen}
          setDesktopMenuOpen={setDesktopMenuOpen}
          desktopMenuRef={desktopMenuRef}
          theme={theme}
          setTheme={setTheme}
          onOpenProfile={() => setShowProfileModal(true)}
          onLogout={handleLogout}
        />

        <SidebarInset className="min-w-0">
          {/* Sticky Top Bar with Sidebar Trigger */}
          <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background/80 backdrop-blur-md px-3 sm:px-4 transition-[width,height] ease-linear">
            <div className="flex items-center gap-2 min-w-0">
              <SidebarTrigger className="-ml-1 cursor-pointer" />
              <Separator orientation="vertical" className="mr-1 h-4" />
              <Link href="/classroom" className="flex items-center gap-2 md:hidden">
                <Image
                  src="/icon.svg"
                  alt="Practice-Lab"
                  width={22}
                  height={22}
                  unoptimized
                  className="size-5.5 rounded-md shrink-0"
                />
                <span className="font-extrabold text-xs uppercase tracking-wider">
                  Practice-Lab
                </span>
              </Link>
              <span className="hidden md:inline-block text-xs font-semibold text-muted-foreground truncate">
                {dashboardNavGroups
                  .flatMap((g) => g.items)
                  .find((item) =>
                    item.exact
                      ? pathname === item.href
                      : pathname === item.href ||
                        (item.href !== "/" && pathname.startsWith(item.href))
                  )?.label ||
                  classrooms.find((cls) => pathname.startsWith(`/classroom/${cls.id}`))
                    ?.name ||
                  "Practice-Lab"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
            </div>
          </header>

          {/* MAIN CONTENT AREA */}
          <main className="flex-1 flex flex-col min-w-0">
            {children}
          </main>
        </SidebarInset>

      {/* REDESIGNED EDIT PROFILE MODAL */}
      {showProfileModal && (
        <div
          onClick={() => setShowProfileModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-[fadeIn_0.18s_ease-out]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[92vh] flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl overflow-hidden"
          >
            {/* Tactile 5-Band Resistor Top Trim */}
            <div className="grid grid-cols-5 h-1.5 w-full shrink-0">
              <div className="bg-[#7B3F00]" />
              <div className="bg-[#D32F2F]" />
              <div className="bg-[#EF6C00]" />
              <div className="bg-[#2E7D32]" />
              <div className="bg-[#D4AF37]" />
            </div>

            {/* Header + User Identity Summary */}
            <div className="px-5 pt-4 pb-3 border-b border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400">
                    <UserCog className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-zinc-950 dark:text-zinc-50 leading-tight">
                      ตั้งค่าบัญชีและโปรไฟล์
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      จัดการข้อมูลส่วนตัว การเชื่อมต่อ และสิทธิ PDPA
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="size-4" />
                </Button>
              </div>

              {/* Compact Identity Banner */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80">
                <div
                  className={cn(
                    "size-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 overflow-hidden ring-2",
                    user.role === "ADMIN"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-amber-500/30"
                      : user.role === "TEACHER"
                      ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-indigo-500/30"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-500/30"
                  )}
                >
                  {user.image ? (
                    <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    user.name.charAt(0)
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">
                      {user.name}
                    </span>
                    <span
                      className={cn(
                        "text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md border shrink-0",
                        user.role === "ADMIN"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                          : user.role === "TEACHER"
                          ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                      )}
                    >
                      {user.role === "TEACHER" ? "ผู้สอน" : user.role === "ADMIN" ? "แอดมิน" : "ผู้เรียน"}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {user.email}
                  </div>
                </div>
              </div>

              {/* 2-Tab Segmented Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-950/90 border border-zinc-200/70 dark:border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setProfileTab("account")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    profileTab === "account"
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                      : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  )}
                >
                  <UserCog className="size-3.5" />
                  <span>ข้อมูลบัญชี</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProfileTab("privacy")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    profileTab === "privacy"
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                      : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  )}
                >
                  <ShieldCheck className="size-3.5" />
                  <span>ความเป็นส่วนตัว &amp; PDPA</span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 overflow-y-auto flex-1">
              {profileTab === "account" ? (
                <div className="space-y-5">
                  <form onSubmit={handleUpdateProfile} className="space-y-3.5">
                    {profileError && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 dark:text-red-400 text-xs flex items-center gap-2">
                        <ShieldAlert className="size-4 shrink-0" />
                        <span>{profileError}</span>
                      </div>
                    )}

                    {profileSuccess && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 font-medium">
                        <ShieldCheck className="size-4 shrink-0" />
                        <span>บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="profileName" className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                        ชื่อ-นามสกุล
                      </label>
                      <input
                        id="profileName"
                        name="name"
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/15 transition-all"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="profileEmail" className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                        อีเมล
                      </label>
                      <input
                        id="profileEmail"
                        name="email"
                        type="email"
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/15 transition-all"
                        required
                      />
                    </div>

                    <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-3">
                      <div className="space-y-1.5">
                        <label htmlFor="newPassword" className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                          {hasEmailPassword
                            ? "รหัสผ่านใหม่ (หากต้องการเปลี่ยน)"
                            : "ตั้งรหัสผ่านเสริมสำหรับเข้าสู่ระบบด้วยอีเมล (ไม่บังคับ)"}
                        </label>
                        <input
                          id="newPassword"
                          name="newPassword"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="อย่างน้อย 6 ตัวอักษร"
                          className="w-full px-3 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/15 transition-all"
                        />
                      </div>

                      {newPassword.trim().length > 0 && hasEmailPassword && (
                        <div className="space-y-1.5 animate-[fadeIn_0.2s_ease-out]">
                          <label htmlFor="currentPassword" className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            รหัสผ่านปัจจุบัน (ยืนยันเพื่อเปลี่ยนรหัสผ่าน)
                          </label>
                          <input
                            id="currentPassword"
                            name="currentPassword"
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="กรอกรหัสผ่านปัจจุบันของคุณ"
                            className="w-full px-3 py-2.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-amber-500/40 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 justify-end pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowProfileModal(false)}
                        className="h-9 px-4 text-xs rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        ปิด
                      </Button>
                      <Button
                        type="submit"
                        disabled={updatingProfile}
                        className="h-9 px-5 bg-zinc-950 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-bold text-xs cursor-pointer rounded-xl shadow-xs"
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

                  {/* Smart Google Account Connection Section */}
                  <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-2.5">
                    <h4 className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      การเชื่อมต่อบัญชี
                    </h4>

                    {hasGoogleLinked === null ? (
                      <div className="h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800/60 animate-pulse" />
                    ) : hasGoogleLinked ? (
                      <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/25">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="size-8 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0">
                            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              Google Account
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {user.email}
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold shrink-0">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          เชื่อมต่อแล้ว
                        </span>
                      </div>
                    ) : (
                      <GoogleLoginButton
                        mode="link"
                        onSuccess={async () => {
                          const session = await getSessionAction();
                          setUser(session);
                          setHasGoogleLinked(true);
                          router.refresh();
                        }}
                      />
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {pdpaNotice && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                      {pdpaNotice}
                    </div>
                  )}

                  {/* Modern Toggle Switch for Email Consent */}
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        ยินยอมรับอีเมลแจ้งเตือนแบบฝึกหัด
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        เปิด/ปิดเพื่อขอรับหรือถอนความยินยอมรับอีเมลแจ้งงานและกำหนดส่งจากผู้สอน
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={emailConsent}
                      disabled={savingConsent}
                      onClick={() => handleToggleEmailConsent(!emailConsent)}
                      className={cn(
                        "relative inline-flex h-7 w-12 min-w-[48px] shrink-0 items-center rounded-full border p-[3px] transition-colors cursor-pointer disabled:opacity-50",
                        emailConsent
                          ? "bg-amber-500 border-amber-400"
                          : "bg-zinc-300 dark:bg-zinc-700 border-zinc-400/70 dark:border-zinc-500/80"
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform duration-200",
                          emailConsent ? "translate-x-5" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {/* Cookie & JSON Data Export Actions */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={openCookieSettings}
                      className="h-11 rounded-xl text-xs font-semibold border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 gap-2 cursor-pointer"
                    >
                      <Cookie className="size-4 text-amber-500" />
                      <span>ตั้งค่าคุกกี้</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleExportMyData}
                      disabled={exportingData}
                      className="h-11 rounded-xl text-xs font-semibold border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 gap-2 cursor-pointer"
                    >
                      {exportingData ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Download className="size-4 text-sky-500" />
                      )}
                      <span>ส่งออก JSON</span>
                    </Button>
                  </div>

                  {/* Formal PDPA Request Link */}
                  <Link
                    href="/privacy#pdpa-request"
                    onClick={() => setShowProfileModal(false)}
                    className="flex items-center justify-between p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 hover:border-amber-500/40 bg-zinc-50/40 dark:bg-zinc-950/40 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors group"
                  >
                    <span>ยื่นคำร้องสิทธิ PDPA / แจ้งเหตุข้อมูลรั่วไหล</span>
                    <ChevronRight className="size-4 text-zinc-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all" />
                  </Link>

                  {/* Danger Zone: Permanent Account Deletion */}
                  <div className="p-3.5 rounded-xl bg-red-500/5 border border-red-500/20 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-red-600 dark:text-red-400">
                          ลบบัญชีถาวร
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          ลบข้อมูลส่วนตัว คะแนน และประวัติการเรียนทั้งหมด
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
                        className="h-8 px-2.5 rounded-lg text-xs font-bold text-red-500 hover:bg-red-500/10 gap-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        <span>{showDeleteConfirm ? "ยกเลิก" : "ลบบัญชี"}</span>
                      </Button>
                    </div>

                    {showDeleteConfirm && (
                      <div className="pt-2.5 border-t border-red-500/20 space-y-2.5">
                        <p className="text-[11px] text-red-500 dark:text-red-400 leading-relaxed">
                          การดำเนินการนี้ไม่สามารถย้อนกลับได้ พิมพ์ <strong>DELETE</strong> เพื่อยืนยัน:
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder="พิมพ์ DELETE"
                            className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-zinc-950 border border-red-500/30 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-red-500"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={deletingAccount || deleteConfirmText.trim() !== "DELETE"}
                            onClick={handleDeleteMyAccount}
                            className="h-9 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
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
              )}
            </div>
          </div>
        </div>
      )}
      </SidebarProvider>
    </TooltipProvider>
  );
}
