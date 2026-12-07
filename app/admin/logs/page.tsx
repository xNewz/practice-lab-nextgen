"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSystemLogsAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ScrollText,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Search,
  AlertTriangle,
  Download,
  ArrowLeft,
  X,
  Clock,
} from "lucide-react";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";

interface LogRecord {
  id: string;
  action: string;
  status: string;
  details: string;
  createdAt: string | Date;
  user?: {
    name: string;
    email: string;
    role: string;
  } | null;
}

export default function SystemLogsPage() {
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const fetchLogs = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    const res = await getSystemLogsAction();
    if (res.success && res.logs) {
      setLogs(res.logs as unknown as LogRecord[]);
      setError(null);
    } else if (!silent) {
      setError(res.error || "ไม่สามารถโหลดข้อมูลบันทึกระบบได้");
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchLogs(false);
  }, [fetchLogs]);

  const counts = {
    all: logs.length,
    success: logs.filter((l) => l.status === "SUCCESS").length,
    warning: logs.filter((l) => l.status === "WARNING").length,
    error: logs.filter((l) => l.status === "ERROR").length,
  };

  const filteredLogs = logs.filter((log) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      log.details.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      (log.user && log.user.name.toLowerCase().includes(q)) ||
      (log.user && log.user.email.toLowerCase().includes(q));

    const matchStatus = filterStatus === "ALL" || log.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const exportToExcel = () => {
    if (filteredLogs.length === 0) return;

    const headers = [
      "ID",
      "วันที่-เวลา",
      "ประเภทกิจกรรม",
      "สถานะ",
      "รายละเอียด",
      "ชื่อผู้ดำเนินการ",
      "อีเมล",
      "สิทธิ์",
    ];

    const rows = filteredLogs.map((log) => [
      log.id,
      new Date(log.createdAt).toLocaleString("th-TH"),
      log.action,
      log.status,
      log.details,
      log.user ? log.user.name : "System",
      log.user?.email || "-",
      log.user?.role || "-",
    ]);

    const worksheetData = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    worksheet["!cols"] = headers.map((_, colIndex) => {
      const maxWidth = worksheetData.reduce((max, row) => {
        const cellValue = row[colIndex] ? row[colIndex].toString() : "";
        return Math.max(max, cellValue.length);
      }, 10);
      return { wch: maxWidth + 2 };
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "System Logs");
    XLSX.writeFile(workbook, `system_logs_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const renderStatusBadge = (status: string) => {
    if (status === "SUCCESS") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md">
          <CheckCircle2 className="size-3" />
          SUCCESS
        </span>
      );
    }
    if (status === "WARNING") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-md">
          <AlertTriangle className="size-3" />
          WARNING
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 px-2 py-0.5 rounded-md">
        <XCircle className="size-3" />
        ERROR
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-5 animate-pulse">
          <div className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-22 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70" />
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
          onClick={() => fetchLogs(false)}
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
                <div className="size-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center shrink-0">
                  <ScrollText className="size-5 text-sky-500" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                    บันทึกระบบ (System Logs)
                  </h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    ตรวจสอบเหตุการณ์ ความปลอดภัย PDPA และข้อผิดพลาดล่าสุด 50 รายการ
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <Button
                type="button"
                onClick={exportToExcel}
                disabled={filteredLogs.length === 0}
                variant="outline"
                size="sm"
                className="flex-1 md:flex-initial h-9.5 px-3.5 rounded-xl border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Export Excel</span>
              </Button>
              <Button
                type="button"
                onClick={() => fetchLogs(true)}
                disabled={refreshing}
                variant="outline"
                size="icon"
                className="h-9.5 w-9.5 shrink-0 rounded-xl border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="รีเฟรชข้อมูลล่าสุด"
              >
                <RefreshCw className={cn("size-4", refreshing && "animate-spin text-amber-500")} />
              </Button>
            </div>
          </div>
        </div>

        {/* ─── Interactive Status Summary Cards ─── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              key: "ALL",
              label: "ทั้งหมด",
              count: counts.all,
              icon: ScrollText,
              iconClass: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 border-zinc-500/20",
              activeRing: "border-amber-500/60 ring-1 ring-amber-500/25",
            },
            {
              key: "SUCCESS",
              label: "สำเร็จ (Success)",
              count: counts.success,
              icon: CheckCircle2,
              iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
              activeRing: "border-emerald-500/60 ring-1 ring-emerald-500/25",
            },
            {
              key: "WARNING",
              label: "แจ้งเตือน (Warning)",
              count: counts.warning,
              icon: AlertTriangle,
              iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
              activeRing: "border-amber-500/60 ring-1 ring-amber-500/25",
            },
            {
              key: "ERROR",
              label: "ข้อผิดพลาด (Error)",
              count: counts.error,
              icon: XCircle,
              iconClass: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
              activeRing: "border-red-500/60 ring-1 ring-red-500/25",
            },
          ].map((card) => {
            const Icon = card.icon;
            const active = filterStatus === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setFilterStatus(card.key)}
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

        {/* ─── Search & Quick Status Pills ─── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              placeholder="ค้นหาประเภทกิจกรรม, รายละเอียด หรือชื่อผู้ใช้..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-9 h-10 rounded-xl bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm"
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
            {[
              { id: "ALL", label: "ทั้งหมด" },
              { id: "SUCCESS", label: "Success" },
              { id: "WARNING", label: "Warning" },
              { id: "ERROR", label: "Error" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFilterStatus(s.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                  filterStatus === s.id
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* ─── Logs List (Empty / Desktop Table / Mobile Cards) ─── */}
        {filteredLogs.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 py-16 flex flex-col items-center gap-2 text-center text-zinc-500">
            <ScrollText className="size-10 text-zinc-300 dark:text-zinc-700" />
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              ไม่พบข้อมูลบันทึกระบบที่ตรงกับเงื่อนไข
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-zinc-50/90 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[11px] font-bold uppercase tracking-wider">
                      <th className="px-5 py-3.5 w-[145px]">วัน-เวลา</th>
                      <th className="px-5 py-3.5 w-[190px]">กิจกรรม</th>
                      <th className="px-5 py-3.5 w-[115px]">สถานะ</th>
                      <th className="px-5 py-3.5">รายละเอียด</th>
                      <th className="px-5 py-3.5 w-[180px]">ผู้ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                    {filteredLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors"
                      >
                        <td className="px-5 py-3.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString("th-TH", {
                            year: "2-digit",
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-block text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">{renderStatusBadge(log.status)}</td>
                        <td className="px-5 py-3.5 text-zinc-700 dark:text-zinc-300 text-xs leading-relaxed break-words">
                          {log.details}
                        </td>
                        <td className="px-5 py-3.5">
                          {log.user ? (
                            <div className="min-w-0">
                              <div className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs truncate max-w-[160px]">
                                {log.user.name}
                              </div>
                              <div className="text-[10px] text-zinc-500 truncate max-w-[160px]">
                                {log.user.email}
                              </div>
                            </div>
                          ) : (
                            <span className="text-zinc-400 text-xs italic">ระบบ (System)</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/60 p-4 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                      {log.action}
                    </span>
                    {renderStatusBadge(log.status)}
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed break-words">
                    {log.details}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70 text-[10px] text-zinc-500">
                    <span className="truncate font-medium">
                      {log.user ? log.user.name : "ระบบ (System)"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono shrink-0">
                      <Clock className="size-2.5" />
                      {new Date(log.createdAt).toLocaleString("th-TH", {
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <p className="text-center text-xs text-zinc-500 font-mono">
          แสดง {filteredLogs.length.toLocaleString()} / {logs.length.toLocaleString()} รายการ (ล่าสุด 50 รายการ)
        </p>
      </div>
    </div>
  );
}
