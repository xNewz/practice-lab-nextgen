"use client";

import React, { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { getBannedIPsAction, banIPAction, unbanIPAction } from "@/app/actions/security";
import {
  ShieldAlert,
  ShieldX,
  Unlock,
  Search,
  Plus,
  Loader2,
  ArrowLeft,
  RefreshCw,
  Clock,
  CheckCircle2,
  X,
  Ban,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type BannedIP = {
  ip: string;
  reason: string;
  createdAt: Date | string;
  expiresAt: Date | string | null;
  bannedBy: { name: string } | null;
};

const DURATION_OPTIONS = [
  { value: "1", label: "1 ชม." },
  { value: "24", label: "24 ชม." },
  { value: "168", label: "7 วัน" },
  { value: "0", label: "ถาวร" },
];

export default function SecurityPage() {
  const [bannedIPs, setBannedIPs] = useState<BannedIP[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isPending, startTransition] = useTransition();
  const [unbanConfirmIp, setUnbanConfirmIp] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Manual Ban Form
  const [banIp, setBanIp] = useState("");
  const [banReason, setBanReason] = useState("");
  const [banDuration, setBanDuration] = useState("24");

  const fetchBannedIPs = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    const res = await getBannedIPsAction();
    if (res.success && res.bannedIPs) {
      setBannedIPs(res.bannedIPs);
    } else if (!silent) {
      setMessage({ text: "ไม่สามารถดึงข้อมูล IP ที่ถูกแบนได้", type: "error" });
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchBannedIPs(false);
  }, [fetchBannedIPs]);

  function handleBan(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const formData = new FormData();
    formData.append("ip", banIp.trim());
    formData.append("reason", banReason.trim());
    formData.append("duration", banDuration);

    startTransition(async () => {
      const res = await banIPAction(formData);
      if (res.success) {
        setMessage({ text: `สั่งแบน IP ${banIp.trim()} เรียบร้อยแล้ว`, type: "success" });
        setBanIp("");
        setBanReason("");
        setBanDuration("24");
        await fetchBannedIPs(true);
      } else {
        setMessage({ text: res.error || "เกิดข้อผิดพลาด", type: "error" });
      }
    });
  }

  function handleUnban(ip: string) {
    setMessage(null);
    startTransition(async () => {
      const res = await unbanIPAction(ip);
      if (res.success) {
        setUnbanConfirmIp(null);
        setMessage({ text: `ปลดบล็อก ${ip} และล้างตัวนับ Rate Limit เรียบร้อยแล้ว`, type: "success" });
        await fetchBannedIPs(true);
      } else {
        setMessage({ text: res.error || "เกิดข้อผิดพลาด", type: "error" });
      }
    });
  }

  const filteredIPs = bannedIPs.filter(
    (b) =>
      b.ip.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      b.reason.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  const permanentCount = bannedIPs.filter((b) => b.expiresAt === null).length;
  const tempCount = bannedIPs.length - permanentCount;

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
                <div className="size-10 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0">
                  <ShieldAlert className="size-5 text-red-500" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                      ความปลอดภัย (IP Security)
                    </h1>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25">
                      <Ban className="size-2.5" />
                      {bannedIPs.length} BANNED
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    จัดการรายการบล็อก IP และระบบป้องกัน Brute-Force อัตโนมัติ (ผิดพลาด 5 ครั้ง/5 นาที → บล็อก 15 นาที)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => fetchBannedIPs(true)}
                disabled={refreshing || isPending}
                variant="outline"
                size="sm"
                className="h-9.5 px-3.5 rounded-xl border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5", refreshing && "animate-spin text-amber-500")} />
                <span>รีเฟรช</span>
              </Button>
            </div>
          </div>
        </div>

        {/* ─── Summary Metrics ─── */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 p-3.5 sm:p-4 shadow-xs">
            <div className="text-[11px] font-bold text-zinc-500">IP ที่ถูกบล็อกทั้งหมด</div>
            <div className="text-xl sm:text-2xl font-black tabular-nums text-zinc-950 dark:text-zinc-50 mt-0.5">
              {bannedIPs.length.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-500/25 bg-white dark:bg-zinc-900/60 p-3.5 sm:p-4 shadow-xs">
            <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">แบนชั่วคราว</div>
            <div className="text-xl sm:text-2xl font-black tabular-nums text-zinc-950 dark:text-zinc-50 mt-0.5">
              {tempCount.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-red-500/25 bg-white dark:bg-zinc-900/60 p-3.5 sm:p-4 shadow-xs">
            <div className="text-[11px] font-bold text-red-600 dark:text-red-400">แบนถาวร</div>
            <div className="text-xl sm:text-2xl font-black tabular-nums text-zinc-950 dark:text-zinc-50 mt-0.5">
              {permanentCount.toLocaleString()}
            </div>
          </div>
        </div>

        {/* ─── Feedback Banner ─── */}
        {message && (
          <div
            className={cn(
              "px-4 py-3 rounded-xl text-xs font-semibold border flex items-center justify-between gap-3",
              message.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
            )}
          >
            <span className="flex items-center gap-2">
              {message.type === "success" ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <ShieldX className="size-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* ─── Main Grid: Banned List + Manual Ban Form ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Banned IP List */}
          <Card className="lg:col-span-8 bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs overflow-hidden">
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    รายการ IP ที่ถูกระงับการใช้งาน
                  </CardTitle>
                  <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    รายการที่หมดอายุจะถูกล้างออกโดยอัตโนมัติเมื่อโหลดหน้า
                  </CardDescription>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                  <Input
                    type="text"
                    placeholder="ค้นหา IP หรือเหตุผล..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 pr-8 h-9 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 text-xs"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="p-5 space-y-3 animate-pulse">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800/60" />
                  ))}
                </div>
              ) : filteredIPs.length === 0 ? (
                <div className="py-14 px-4 flex flex-col items-center gap-2 text-center text-zinc-500">
                  <ShieldCheck className="size-10 text-emerald-500/60" />
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    ไม่พบ IP ที่ถูกระงับในขณะนี้
                  </p>
                  <p className="text-xs text-zinc-500">ระบบอยู่ในสถานะปลอดภัย</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 max-h-[600px] overflow-y-auto">
                  {filteredIPs.map((b) => (
                    <div
                      key={b.ip}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-black text-sm text-red-600 dark:text-red-400">
                            {b.ip}
                          </span>
                          {b.expiresAt === null ? (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25">
                              ถาวร
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                              ชั่วคราว
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-600 dark:text-zinc-300">
                          เหตุผล: <span className="font-semibold">{b.reason}</span>
                        </div>
                        <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            แบนเมื่อ {new Date(b.createdAt).toLocaleString("th-TH")}
                          </span>
                          {b.expiresAt && (
                            <span>· หมดเวลา {new Date(b.expiresAt).toLocaleString("th-TH")}</span>
                          )}
                          {b.bannedBy && <span>· โดย {b.bannedBy.name}</span>}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {unbanConfirmIp === b.ip ? (
                          <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-2 py-1">
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 pl-1">
                              ยืนยันปลดแบน?
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleUnban(b.ip)}
                              className="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            >
                              {isPending ? <Loader2 className="size-3 animate-spin" /> : "ยืนยัน"}
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => setUnbanConfirmIp(null)}
                              className="size-7 rounded-lg cursor-pointer"
                            >
                              <X className="size-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            onClick={() => setUnbanConfirmIp(b.ip)}
                            disabled={isPending}
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto h-8.5 px-3 rounded-xl border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-500/40 hover:bg-emerald-500/10 text-xs font-semibold gap-1.5 cursor-pointer"
                          >
                            <Unlock className="size-3.5" />
                            <span>ปลดบล็อก</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Manual Ban Form */}
          <Card className="lg:col-span-4 bg-white dark:bg-zinc-900/60 border-zinc-200/90 dark:border-zinc-800/90 rounded-2xl shadow-xs overflow-hidden">
            <CardHeader className="border-b border-zinc-200/70 dark:border-zinc-800/70 p-4 sm:p-5">
              <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <ShieldX className="size-4 text-red-500" />
                <span>แบน IP ด้วยตนเอง</span>
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                ระบุเลข IP และระยะเวลาที่ต้องการระงับ
              </CardDescription>
            </CardHeader>

            <CardContent className="p-4 sm:p-5">
              <form onSubmit={handleBan} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="ip" className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                    หมายเลข IP
                  </Label>
                  <Input
                    id="ip"
                    type="text"
                    required
                    value={banIp}
                    onChange={(e) => setBanIp(e.target.value)}
                    placeholder="เช่น 203.150.x.x"
                    className="h-10 rounded-xl font-mono text-xs bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reason" className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                    เหตุผลที่แบน
                  </Label>
                  <Input
                    id="reason"
                    type="text"
                    required
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="เช่น พยายามสแปมหรือยิง Request ผิดปกติ"
                    className="h-10 rounded-xl text-xs bg-zinc-50 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                    ระยะเวลาการแบน
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {DURATION_OPTIONS.map((opt) => {
                      const active = banDuration === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setBanDuration(opt.value)}
                          className={cn(
                            "py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                            active
                              ? opt.value === "0"
                                ? "bg-red-500/15 border-red-500/60 text-red-600 dark:text-red-400"
                                : "bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300"
                              : "bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer gap-1.5 shadow-xs"
                >
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="size-4" />
                      <span>เพิ่มการแบน IP</span>
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
