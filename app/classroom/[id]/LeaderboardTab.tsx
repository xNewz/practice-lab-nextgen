import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge as UiBadge } from "@/components/ui/badge";
import {
  Award,
  Flame,
  CheckCircle2,
  Lock,
  Sparkles,
  Users,
  X,
  Pin,
  PinOff,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BADGES,
  BADGE_CATEGORY_LABELS,
  BADGE_RARITY_META,
  BadgeCategory,
} from "@/lib/gamification";
import { BadgeIcon } from "@/components/BadgeIcon";
import { equipBadgeAction } from "@/app/actions/badges";

interface LeaderboardTabProps {
  enrollments: any[];
  currentUserId?: string;
  currentEquippedBadgeId?: string | null;
}

type BadgeFilter = "all" | "unlocked" | BadgeCategory;

export function LeaderboardTab({
  enrollments,
  currentUserId,
  currentEquippedBadgeId = null,
}: LeaderboardTabProps) {
  const router = useRouter();
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>("all");
  const [equippedId, setEquippedId] = useState<string | null>(
    currentEquippedBadgeId
  );
  const [pendingBadgeId, setPendingBadgeId] = useState<string | null>(null);
  const [equipError, setEquipError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const handleToggleEquip = (badgeId: string) => {
    const nextBadgeId = equippedId === badgeId ? null : badgeId;
    setPendingBadgeId(badgeId);
    setEquipError(null);

    startTransition(async () => {
      const res = await equipBadgeAction(nextBadgeId);
      setPendingBadgeId(null);
      if (res.success) {
        setEquippedId(nextBadgeId);
        router.refresh();
      } else {
        setEquipError(res.error || "ไม่สามารถปักหมุดเหรียญได้");
      }
    });
  };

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

  const topExp = sortedEnrollments[0]?.exp || 0;
  const topThree = sortedEnrollments.slice(0, 3);
  const hasAnyExp = topExp > 0;

  const podiumStyles = [
    {
      rankLabel: "#1",
      card: "border-amber-500/35 bg-amber-500/[0.06] dark:bg-amber-500/[0.07]",
      rankPill:
        "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/35",
      expText: "text-amber-600 dark:text-amber-400",
    },
    {
      rankLabel: "#2",
      card: "border-zinc-300 dark:border-zinc-700 bg-zinc-100/70 dark:bg-zinc-900/70",
      rankPill:
        "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700",
      expText: "text-zinc-800 dark:text-zinc-200",
    },
    {
      rankLabel: "#3",
      card: "border-orange-500/30 bg-orange-500/[0.05] dark:bg-orange-500/[0.06]",
      rankPill:
        "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
      expText: "text-orange-600 dark:text-orange-400",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Main Leaderboard Card — Clean Layout, No Trophy Icon, No Circuit Backdrop */}
      <div className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 shadow-md overflow-hidden">
        {/* Clean Left-Aligned Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-5 border-b border-zinc-200/80 dark:border-zinc-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                กระดานผู้นำ (Leaderboard)
              </h2>
              <UiBadge
                variant="secondary"
                className="font-mono text-[11px] rounded-full px-2"
              >
                {sortedEnrollments.length} คน
              </UiBadge>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              จัดอันดับจากคะแนนประสบการณ์ (EXP) สะสมภายในห้องเรียนนี้
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setBadgeFilter("all");
              setShowBadgesModal(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition-colors cursor-pointer self-start sm:self-auto shrink-0"
          >
            <Award className="size-4 text-amber-500" />
            <span>ทำเนียบเหรียญ ({totalBadges})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-5">
          {/* Top 3 Highlight Strip (only when there is active EXP) */}
          {hasAnyExp && topThree.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topThree.map((enrollment, idx) => {
                const style = podiumStyles[idx];
                const exp = enrollment.exp || 0;
                const badgeCount = enrollment.user?.badges?.length || 0;
                const isCurrentUser = currentUserId === enrollment.userId;

                return (
                  <div
                    key={enrollment.id}
                    className={cn(
                      "rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors",
                      style.card
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-lg border text-xs font-mono font-bold",
                          style.rankPill
                        )}
                      >
                        {style.rankLabel}
                      </span>
                      {badgeCount > 0 && (
                        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                          {badgeCount} เหรียญ
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="size-10 border border-zinc-200 dark:border-zinc-700 shrink-0">
                        <AvatarImage
                          src={enrollment.user.image || ""}
                          alt={enrollment.user.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-bold text-xs uppercase">
                          {enrollment.user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                            {enrollment.user.name}
                          </span>
                          {(isCurrentUser ? equippedId : enrollment.user.equippedBadgeId) && (
                            <span
                              title={`เหรียญที่ปักหมุด: ${
                                BADGES[
                                  (isCurrentUser
                                    ? equippedId
                                    : enrollment.user.equippedBadgeId) as string
                                ]?.nameTh || ""
                              }`}
                              className="shrink-0"
                            >
                              <BadgeIcon
                                badgeId={
                                  (isCurrentUser
                                    ? equippedId
                                    : enrollment.user.equippedBadgeId) as string
                                }
                                size="sm"
                              />
                            </span>
                          )}
                          {isCurrentUser && (
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                              (คุณ)
                            </span>
                          )}
                        </div>
                        <div
                          className={cn(
                            "text-sm font-black font-mono tabular-nums",
                            style.expText
                          )}
                        >
                          {exp.toLocaleString()}{" "}
                          <span className="text-[10px] font-sans font-semibold text-zinc-500">
                            EXP
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Ranking List */}
          {sortedEnrollments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 py-14 px-4 text-center space-y-2">
              <div className="size-11 rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center mx-auto text-zinc-400">
                <Users className="size-5" />
              </div>
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                ยังไม่มีข้อมูลผู้เรียนในห้องเรียนนี้
              </p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                เมื่อผู้เรียนเข้าร่วมห้องเรียนและเริ่มส่งแบบฝึกหัด อันดับ EXP จะแสดงที่นี่โดยอัตโนมัติ
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden divide-y divide-zinc-200/70 dark:divide-zinc-800">
              {/* List Header */}
              <div className="grid grid-cols-12 items-center px-4 sm:px-5 py-2.5 bg-zinc-50/90 dark:bg-zinc-950/70 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <div className="col-span-2 sm:col-span-1 text-center">อันดับ</div>
                <div className="col-span-7 sm:col-span-8">ผู้เรียน &amp; เหรียญรางวัล</div>
                <div className="col-span-3 text-right">EXP สะสม</div>
              </div>

              {sortedEnrollments.map((enrollment, index) => {
                const rank = index + 1;
                const exp = enrollment.exp || 0;
                const isCurrentUser = currentUserId === enrollment.userId;
                const expRatio = topExp > 0 ? Math.round((exp / topExp) * 100) : 0;

                return (
                  <div
                    key={enrollment.id}
                    className={cn(
                      "grid grid-cols-12 items-center gap-2 px-4 sm:px-5 py-3.5 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30",
                      isCurrentUser && "bg-indigo-500/[0.04]"
                    )}
                  >
                    {/* Rank Number Pill */}
                    <div className="col-span-2 sm:col-span-1 flex justify-center">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center min-w-8 h-7 px-2 rounded-lg text-xs font-mono font-bold border",
                          rank === 1
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35"
                            : rank === 2
                              ? "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700"
                              : rank === 3
                                ? "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30"
                                : "bg-transparent text-zinc-500 dark:text-zinc-400 border-transparent"
                        )}
                      >
                        #{rank}
                      </span>
                    </div>

                    {/* Student Info + Badges */}
                    <div className="col-span-7 sm:col-span-8 flex items-center gap-3 min-w-0">
                      <Avatar className="size-9 border border-zinc-200 dark:border-zinc-800 shrink-0">
                        <AvatarImage
                          src={enrollment.user.image || ""}
                          alt={enrollment.user.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-bold text-xs uppercase">
                          {enrollment.user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                            {enrollment.user.name}
                          </span>
                          {(isCurrentUser ? equippedId : enrollment.user.equippedBadgeId) && (
                            <span
                              title={`เหรียญที่ปักหมุด: ${
                                BADGES[
                                  (isCurrentUser
                                    ? equippedId
                                    : enrollment.user.equippedBadgeId) as string
                                ]?.nameTh || ""
                              }`}
                              className="shrink-0"
                            >
                              <BadgeIcon
                                badgeId={
                                  (isCurrentUser
                                    ? equippedId
                                    : enrollment.user.equippedBadgeId) as string
                                }
                                size="sm"
                              />
                            </span>
                          )}
                          {isCurrentUser && (
                            <span className="text-[10px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-md font-bold border border-indigo-500/25">
                              คุณ
                            </span>
                          )}
                          {rank <= 3 && exp > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-orange-500 dark:text-orange-400 font-semibold">
                              <Flame className="size-3" /> มาแรง
                            </span>
                          )}
                        </div>

                        {enrollment.user.badges &&
                          enrollment.user.badges.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {enrollment.user.badges.map(
                                (b: { badgeId: string }, i: number) => {
                                  const badgeConfig = BADGES[b.badgeId];
                                  if (!badgeConfig) return null;

                                  return (
                                    <span
                                      key={i}
                                      title={`${badgeConfig.name} — ${badgeConfig.nameTh} (${badgeConfig.description})`}
                                      className={cn(
                                        "inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md font-semibold border",
                                        badgeConfig.colorClass
                                      )}
                                    >
                                      <BadgeIcon badgeId={b.badgeId} size="xs" />
                                      <span className="hidden sm:inline">
                                        {badgeConfig.name}
                                      </span>
                                    </span>
                                  );
                                }
                              )}
                            </div>
                          )}
                      </div>
                    </div>

                    {/* EXP + Relative Bar */}
                    <div className="col-span-3 flex flex-col items-end gap-1">
                      <div className="flex items-baseline gap-1">
                        <span
                          className={cn(
                            "text-base sm:text-lg font-black font-mono tabular-nums",
                            rank === 1
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-zinc-900 dark:text-zinc-100"
                          )}
                        >
                          {exp.toLocaleString()}
                        </span>
                        <span className="text-[10px] font-semibold text-zinc-500">
                          EXP
                        </span>
                      </div>
                      {topExp > 0 && (
                        <div className="w-16 sm:w-24 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              rank === 1 ? "bg-amber-500" : "bg-indigo-500"
                            )}
                            style={{ width: `${expRatio}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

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
            {/* Clean Header + Unlock Progress */}
            <div className="shrink-0 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 px-5 sm:px-7 py-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="size-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
                    <Award className="size-5 text-amber-500" />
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
                        <div className="flex items-start justify-between gap-2">
                          <div className="relative flex items-center justify-center">
                            <BadgeIcon
                              badgeId={badgeId}
                              size="xl"
                              locked={!hasBadge}
                              className={hasBadge ? "scale-100" : "opacity-55"}
                            />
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

                        <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
                          <span>
                            หมวด: {BADGE_CATEGORY_LABELS[config.category]}
                          </span>
                          {hasBadge ? (
                            <button
                              type="button"
                              disabled={pendingBadgeId === badgeId}
                              onClick={() => handleToggleEquip(badgeId)}
                              className={cn(
                                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[10px] border transition-colors cursor-pointer disabled:opacity-50",
                                equippedId === badgeId
                                  ? "bg-indigo-600 text-white border-indigo-500 hover:bg-indigo-500"
                                  : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700 hover:border-indigo-500/60 hover:text-indigo-600 dark:hover:text-indigo-400"
                              )}
                            >
                              {pendingBadgeId === badgeId ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : equippedId === badgeId ? (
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
                          ) : (
                            <span className="text-zinc-400">ยังไม่ปลดล็อก</span>
                          )}
                        </div>
                        {equipError && pendingBadgeId === null && hasBadge && (
                          <div className="text-[10px] text-red-500">{equipError}</div>
                        )}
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
