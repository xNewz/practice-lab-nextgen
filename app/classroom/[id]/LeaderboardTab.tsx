import React, { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge as UiBadge } from "@/components/ui/badge";
import {
  Trophy,
  Medal,
  Award,
  Flame,
  CheckCircle2,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BADGES,
  BADGE_CATEGORY_LABELS,
  BADGE_RARITY_META,
  BadgeCategory,
} from "@/lib/gamification";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";

interface LeaderboardTabProps {
  enrollments: any[];
  currentUserId?: string;
}

type BadgeFilter = "all" | "unlocked" | BadgeCategory;

export function LeaderboardTab({
  enrollments,
  currentUserId,
}: LeaderboardTabProps) {
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>("all");

  const sortedEnrollments = useMemo(
    () => [...enrollments].sort((a, b) => (b.exp || 0) - (a.exp || 0)),
    [enrollments]
  );

  const currentUserEnrollment = useMemo(
    () => enrollments.find((e) => e.userId === currentUserId),
    [enrollments, currentUserId]
  );

  const unlockedBadgeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const b of currentUserEnrollment?.user?.badges || []) {
      if (b?.badgeId) ids.add(b.badgeId);
    }
    return ids;
  }, [currentUserEnrollment]);

  const allBadgeEntries = useMemo(() => Object.entries(BADGES), []);
  const totalBadges = allBadgeEntries.length;
  const unlockedCount = allBadgeEntries.filter(([id]) =>
    unlockedBadgeIds.has(id)
  ).length;
  const unlockPercent =
    totalBadges > 0 ? Math.round((unlockedCount / totalBadges) * 100) : 0;

  const filteredBadges = useMemo(() => {
    return allBadgeEntries.filter(([badgeId, config]) => {
      if (badgeFilter === "all") return true;
      if (badgeFilter === "unlocked") return unlockedBadgeIds.has(badgeId);
      return config.category === badgeFilter;
    });
  }, [allBadgeEntries, badgeFilter, unlockedBadgeIds]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Card className="bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border-zinc-200/90 dark:border-zinc-800 shadow-md rounded-3xl overflow-hidden py-0 gap-0">
        <CardHeader className="relative overflow-hidden border-b border-zinc-200/80 dark:border-zinc-800 px-5 sm:px-6 py-6 text-center">
          <ElectronicsBackdrop variant="card" />
          <div className="relative z-10 flex flex-col items-center">
            <div className="sm:absolute sm:right-0 sm:top-0 mb-4 sm:mb-0">
              <button
                type="button"
                onClick={() => {
                  setBadgeFilter("all");
                  setShowBadgesModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <Award className="size-4 text-amber-500" />
                <span>ทำเนียบเหรียญ ({totalBadges})</span>
              </button>
            </div>

            <div className="size-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-3 shadow-sm">
              <Trophy className="size-7 text-amber-500" />
            </div>
            <CardTitle className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              กระดานผู้นำ (Leaderboard)
            </CardTitle>
            <CardDescription className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm mt-1">
              อันดับนักเรียนที่มีคะแนนประสบการณ์ (EXP) สูงสุดในห้องเรียน
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <Table>
              <TableHeader className="bg-zinc-50/80 dark:bg-zinc-950/60">
                <TableRow>
                  <TableHead className="w-[84px] text-center font-bold">
                    อันดับ
                  </TableHead>
                  <TableHead className="font-bold">ผู้เรียน</TableHead>
                  <TableHead className="text-right font-bold pr-5">
                    EXP สะสม
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedEnrollments.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-center py-12 text-zinc-500 text-xs"
                    >
                      ยังไม่มีข้อมูลผู้เรียน
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedEnrollments.map((enrollment, index) => {
                    const rank = index + 1;
                    const exp = enrollment.exp || 0;
                    const isCurrentUser = currentUserId === enrollment.userId;
                    const isTop3 = rank <= 3;

                    return (
                      <TableRow
                        key={enrollment.id}
                        className={cn(
                          "transition-colors",
                          rank === 1 &&
                            "bg-amber-50/40 hover:bg-amber-100/40 dark:bg-amber-500/5 dark:hover:bg-amber-500/10",
                          rank === 2 &&
                            "bg-zinc-50/70 hover:bg-zinc-100/80 dark:bg-zinc-900/30 dark:hover:bg-zinc-900/50",
                          rank === 3 &&
                            "bg-orange-50/40 hover:bg-orange-100/40 dark:bg-orange-500/5 dark:hover:bg-orange-500/10"
                        )}
                      >
                        <TableCell className="font-medium text-center py-4">
                          <div
                            className={cn(
                              "flex items-center justify-center size-8 rounded-full mx-auto font-bold text-sm",
                              rank === 1
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                                : rank === 2
                                  ? "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                                  : rank === 3
                                    ? "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400"
                                    : "bg-zinc-100 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
                            )}
                          >
                            {rank === 1 ? (
                              <Trophy className="size-4" />
                            ) : rank === 2 ? (
                              <Medal className="size-4" />
                            ) : rank === 3 ? (
                              <Award className="size-4" />
                            ) : (
                              rank
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10 border border-zinc-200 dark:border-zinc-800">
                              <AvatarImage
                                src={enrollment.user.image || ""}
                                alt={enrollment.user.name}
                                className="object-cover"
                              />
                              <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-bold uppercase">
                                {enrollment.user.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span
                                className={cn(
                                  "font-semibold text-sm",
                                  rank === 1
                                    ? "text-amber-700 dark:text-amber-400"
                                    : "text-zinc-900 dark:text-zinc-100"
                                )}
                              >
                                {enrollment.user.name}
                                {isCurrentUser && (
                                  <span className="ml-2 text-[10px] bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400 px-1.5 py-0.5 rounded font-bold border border-indigo-200 dark:border-indigo-800">
                                    คุณ
                                  </span>
                                )}
                              </span>
                              {isTop3 && exp > 0 && (
                                <span className="text-xs text-orange-500 dark:text-orange-400 flex items-center gap-1 font-medium mt-0.5">
                                  <Flame className="size-3" /> มาแรง
                                </span>
                              )}
                              {enrollment.user.badges &&
                                enrollment.user.badges.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {enrollment.user.badges.map(
                                      (b: { badgeId: string }, i: number) => {
                                        const badgeConfig = BADGES[b.badgeId];
                                        if (!badgeConfig) return null;

                                        return (
                                          <div
                                            key={i}
                                            title={`${badgeConfig.name} — ${badgeConfig.nameTh} (${badgeConfig.description})`}
                                            className={cn(
                                              "flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md font-bold shadow-xs border",
                                              badgeConfig.colorClass
                                            )}
                                          >
                                            <span>{badgeConfig.icon}</span>
                                            <span>{badgeConfig.name}</span>
                                          </div>
                                        );
                                      }
                                    )}
                                  </div>
                                )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right py-4 pr-5">
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={cn(
                                "text-xl font-black tabular-nums tracking-tight",
                                rank === 1
                                  ? "text-amber-600 dark:text-amber-500"
                                  : "text-indigo-600 dark:text-indigo-400"
                              )}
                            >
                              {exp.toLocaleString()}
                            </span>
                            <UiBadge
                              variant="outline"
                              className={cn(
                                "uppercase text-[9px] px-1.5 py-0 h-4 font-bold rounded-sm border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400",
                                rank === 1 &&
                                  "border-amber-200 text-amber-600 dark:border-amber-900 dark:text-amber-500 bg-amber-50 dark:bg-amber-950/50"
                              )}
                            >
                              EXP
                            </UiBadge>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ==================== HALL OF BADGES MODAL ==================== */}
      {showBadgesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowBadgesModal(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Hero Header with PCB Backdrop + Unlock Progress */}
            <div className="relative shrink-0 overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 px-5 sm:px-7 py-5">
              <ElectronicsBackdrop variant="card" />

              <div className="relative z-10 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="size-12 rounded-2xl bg-gradient-to-br from-amber-400/25 to-orange-500/15 border border-amber-500/35 flex items-center justify-center shadow-sm shrink-0">
                      <Award className="size-6 text-amber-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg sm:text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                          ทำเนียบเหรียญเกียรติยศ
                        </h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="size-3" />
                          {totalBadges} เหรียญ
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        สะสมเหรียญตรา (Badges) จากการฝึกทำแบบฝึกหัดและสอบในห้องเรียน
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowBadgesModal(false)}
                    className="size-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                    aria-label="ปิดหน้าต่าง"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* Unlock Progress Bar */}
                <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/70 px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      ความคืบหน้าการสะสมเหรียญของคุณ
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {unlockedCount} / {totalBadges} ({unlockPercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 transition-all duration-500"
                      style={{ width: `${unlockPercent}%` }}
                    />
                  </div>
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {(
                    [
                      { id: "all", label: `ทั้งหมด (${totalBadges})` },
                      { id: "unlocked", label: `ปลดล็อกแล้ว (${unlockedCount})` },
                      { id: "starter", label: BADGE_CATEGORY_LABELS.starter },
                      { id: "accuracy", label: BADGE_CATEGORY_LABELS.accuracy },
                      { id: "mastery", label: BADGE_CATEGORY_LABELS.mastery },
                      { id: "exam", label: BADGE_CATEGORY_LABELS.exam },
                      {
                        id: "dedication",
                        label: BADGE_CATEGORY_LABELS.dedication,
                      },
                    ] as { id: BadgeFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBadgeFilter(tab.id)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border",
                        badgeFilter === tab.id
                          ? "bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100 shadow-xs"
                          : "bg-white/70 dark:bg-zinc-900/70 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scrollable Badges Grid */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {filteredBadges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 py-14 text-center space-y-2">
                  <Award className="size-9 text-zinc-400 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    ยังไม่มีเหรียญที่ปลดล็อกในหมวดนี้
                  </p>
                  <p className="text-xs text-zinc-500">
                    ทำแบบฝึกหัดและเข้าสอบในห้องเรียนเพื่อปลดล็อกเหรียญแรกของคุณ!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredBadges.map(([badgeId, config]) => {
                    const hasBadge = unlockedBadgeIds.has(badgeId);
                    const rarityMeta = BADGE_RARITY_META[config.rarity];

                    return (
                      <div
                        key={badgeId}
                        className={cn(
                          "relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 flex flex-col justify-between gap-3",
                          hasBadge
                            ? cn(
                                "bg-gradient-to-br shadow-md",
                                config.glowClass,
                                rarityMeta.borderClass
                              )
                            : "bg-zinc-50/70 dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 hover:border-zinc-300 dark:hover:border-zinc-700"
                        )}
                      >
                        {/* Top Row: Medallion + Rarity/Status */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="relative">
                            <div
                              className={cn(
                                "size-13 rounded-2xl border flex items-center justify-center text-2xl shadow-sm transition-transform",
                                hasBadge
                                  ? cn(config.colorClass, "scale-100")
                                  : cn(
                                      "bg-gradient-to-br",
                                      config.glowClass,
                                      "border-zinc-300/70 dark:border-zinc-700/80 opacity-80"
                                    )
                              )}
                            >
                              <span className={hasBadge ? "" : "opacity-75"}>
                                {config.icon}
                              </span>
                            </div>
                            {!hasBadge && (
                              <span
                                className="absolute -bottom-1 -right-1 size-5 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-500 dark:text-zinc-400"
                                title="ยังไม่ปลดล็อก"
                              >
                                <Lock className="size-2.5" />
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={cn(
                                "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border",
                                rarityMeta.pillClass
                              )}
                            >
                              {rarityMeta.label}
                            </span>
                            {hasBadge && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="size-3" />
                                ได้รับแล้ว
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Title & Condition */}
                        <div className="space-y-1">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <h4 className="font-bold text-sm text-zinc-950 dark:text-zinc-50 leading-tight">
                              {config.name}
                            </h4>
                            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                              • {config.nameTh}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            {config.description}
                          </p>
                        </div>

                        {/* Bottom Category Tag */}
                        <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between text-[10px] text-zinc-500">
                          <span>
                            หมวด: {BADGE_CATEGORY_LABELS[config.category]}
                          </span>
                          <span
                            className={
                              hasBadge
                                ? "font-semibold text-emerald-600 dark:text-emerald-400"
                                : "text-zinc-400"
                            }
                          >
                            {hasBadge ? "ปลดล็อกแล้ว" : "ยังไม่ปลดล็อก"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
