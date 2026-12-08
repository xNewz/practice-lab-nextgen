"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import ResistorPreview from "@/components/ResistorPreview";
import { formatValue } from "@/lib/resistor";
import {
  calcLedResistor,
  calcSeriesParallel,
  calcVoltageDivider,
  formatCurrent,
  formatPower,
  formatVoltage,
  solveOhmsLaw,
} from "@/lib/electronicsTools";
import {
  AlertTriangle,
  Cpu,
  GitBranch,
  Lightbulb,
  Plus,
  RotateCcw,
  Split,
  Trash2,
  Zap,
  ArrowUpRight,
} from "lucide-react";

type ToolTab = "ohm" | "series-parallel" | "led" | "divider";
type ResistanceUnit = 1 | 1000 | 1000000;
type CurrentUnit = 1 | 0.001;
type OhmPairKey = "V-R" | "V-I" | "I-R" | "V-P" | "I-P" | "R-P";

const LED_PRESETS = [
  { name: "แดง", color: "#ef4444", vf: 2.0 },
  { name: "เหลือง", color: "#facc15", vf: 2.1 },
  { name: "เขียว", color: "#22c55e", vf: 2.2 },
  { name: "น้ำเงิน", color: "#3b82f6", vf: 3.2 },
  { name: "ขาว", color: "#f8fafc", vf: 3.3 },
];

const TOOL_TABS: {
  id: ToolTab;
  title: string;
  subtitle: string;
  formula: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: "ohm",
    title: "กฎของโอห์ม",
    subtitle: "คำนวณ V, I, R และกำลังไฟฟ้า P",
    formula: "V = I × R  •  P = V × I",
    icon: Zap,
    accent: "text-amber-500",
  },
  {
    id: "series-parallel",
    title: "R อนุกรม–ขนาน",
    subtitle: "รวมค่าความต้านทานสูงสุด 8 ตัว",
    formula: "Rs = ΣR  •  1/Rp = Σ(1/R)",
    icon: GitBranch,
    accent: "text-sky-500",
  },
  {
    id: "led",
    title: "R สำหรับ LED",
    subtitle: "หาค่า R ปลอดภัย + แถบสี E24",
    formula: "R = (Vs − N·Vf) / If",
    icon: Lightbulb,
    accent: "text-emerald-500",
  },
  {
    id: "divider",
    title: "วงจรแบ่งแรงดัน",
    subtitle: "หาแรงดันขาออก Vout และกำลังไฟ",
    formula: "Vout = Vin × R₂ / (R₁ + R₂)",
    icon: Split,
    accent: "text-indigo-500",
  },
];

export default function ElectronicsToolsPage() {
  const [activeTab, setActiveTab] = useState<ToolTab>("ohm");

  // ── 1. Ohm's Law State ──
  const [ohmPair, setOhmPair] = useState<OhmPairKey>("V-R");
  const [ohmV, setOhmV] = useState("9");
  const [ohmI, setOhmI] = useState("20");
  const [ohmIUnit, setOhmIUnit] = useState<CurrentUnit>(0.001);
  const [ohmR, setOhmR] = useState("330");
  const [ohmRUnit, setOhmRUnit] = useState<ResistanceUnit>(1);
  const [ohmP, setOhmP] = useState("0.25");

  const ohmResult = useMemo(() => {
    const v = parseFloat(ohmV);
    const i = parseFloat(ohmI) * ohmIUnit;
    const r = parseFloat(ohmR) * ohmRUnit;
    const p = parseFloat(ohmP);
    return solveOhmsLaw({
      v: ohmPair.includes("V") ? v : null,
      i: ohmPair.includes("I") ? i : null,
      r: ohmPair.includes("R") ? r : null,
      p: ohmPair.includes("P") ? p : null,
    });
  }, [ohmPair, ohmV, ohmI, ohmIUnit, ohmR, ohmRUnit, ohmP]);

  // ── 2. Series / Parallel State ──
  const [spResistors, setSpResistors] = useState<
    { id: number; value: string; unit: ResistanceUnit }[]
  >([
    { id: 1, value: "1", unit: 1000 },
    { id: 2, value: "1", unit: 1000 },
  ]);

  const spResult = useMemo(() => {
    const ohms = spResistors
      .map((item) => parseFloat(item.value) * item.unit)
      .filter((v) => Number.isFinite(v) && v > 0);
    return calcSeriesParallel(ohms);
  }, [spResistors]);

  const addSpResistor = () => {
    if (spResistors.length >= 8) return;
    setSpResistors((prev) => [
      ...prev,
      { id: Date.now(), value: "1", unit: 1000 },
    ]);
  };

  const removeSpResistor = (id: number) => {
    if (spResistors.length <= 2) return;
    setSpResistors((prev) => prev.filter((item) => item.id !== id));
  };

  // ── 3. LED Series Resistor State ──
  const [ledSupplyV, setLedSupplyV] = useState("9");
  const [ledVf, setLedVf] = useState("2.0");
  const [ledCurrentMa, setLedCurrentMa] = useState("20");
  const [ledCount, setLedCount] = useState("1");

  const ledResult = useMemo(
    () =>
      calcLedResistor({
        supplyV: parseFloat(ledSupplyV),
        ledVf: parseFloat(ledVf),
        ledCurrentMa: parseFloat(ledCurrentMa),
        ledCount: parseInt(ledCount, 10) || 1,
      }),
    [ledSupplyV, ledVf, ledCurrentMa, ledCount]
  );

  // ── 4. Voltage Divider State ──
  const [divVin, setDivVin] = useState("12");
  const [divR1, setDivR1] = useState("10");
  const [divR1Unit, setDivR1Unit] = useState<ResistanceUnit>(1000);
  const [divR2, setDivR2] = useState("10");
  const [divR2Unit, setDivR2Unit] = useState<ResistanceUnit>(1000);

  const dividerResult = useMemo(
    () =>
      calcVoltageDivider({
        vin: parseFloat(divVin),
        r1: parseFloat(divR1) * divR1Unit,
        r2: parseFloat(divR2) * divR2Unit,
      }),
    [divVin, divR1, divR1Unit, divR2, divR2Unit]
  );

  const activeTool = TOOL_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Clean Minimal Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              เครื่องมือคำนวณอิเล็กทรอนิกส์
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              คำนวณค่าวงจรพื้นฐานพร้อมเทียบค่าตัวต้านทานมาตรฐาน E24 และแถบสีแบบทันที
            </p>
          </div>

          <Link href="/playground" className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Cpu className="size-3.5 text-amber-500" />
              <span>เปิด Playground</span>
              <ArrowUpRight className="size-3.5 text-zinc-400" />
            </Button>
          </Link>
        </div>

        {/* 2-Column Workbench Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Navigation Rail (Horizontal scroll on mobile, vertical sidebar on desktop) */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {TOOL_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all cursor-pointer shrink-0 lg:w-full border ${
                      active
                        ? "bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100 shadow-xs"
                        : "bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100/80 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <Icon
                      className={`size-4 shrink-0 ${
                        active ? "text-current" : tab.accent
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold leading-tight whitespace-nowrap">
                        {tab.title}
                      </div>
                      <div
                        className={`hidden lg:block text-[11px] truncate mt-0.5 ${
                          active
                            ? "text-zinc-300 dark:text-zinc-600"
                            : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {tab.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop Formula Cheat-Sheet */}
            <div className="hidden lg:block rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                สูตรที่ใช้งานอยู่
              </div>
              <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2.5">
                {activeTool.formula}
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {activeTool.subtitle}
              </p>
            </div>
          </aside>

          {/* Right Unified Calculator Workspace */}
          <main className="lg:col-span-9">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
              {/* Workspace Top Strip */}
              <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 bg-zinc-50/70 dark:bg-zinc-950/40">
                <div className="flex items-center gap-2.5">
                  <activeTool.icon className={`size-4 ${activeTool.accent}`} />
                  <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-50">
                    {activeTool.title}
                  </h2>
                </div>
                <Badge
                  variant="outline"
                  className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400"
                >
                  {activeTool.formula}
                </Badge>
              </div>

              {/* ==================== TOOL 1: OHM'S LAW & POWER ==================== */}
              {activeTab === "ohm" && (
                <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800">
                  {/* Inputs */}
                  <div className="md:col-span-6 p-5 sm:p-6 space-y-5">
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        เลือกคู่ค่าที่ทราบ (2 ค่า)
                      </Label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: "V-R", label: "V และ R" },
                            { id: "V-I", label: "V และ I" },
                            { id: "I-R", label: "I และ R" },
                            { id: "V-P", label: "V และ P" },
                            { id: "I-P", label: "I และ P" },
                            { id: "R-P", label: "R และ P" },
                          ] as { id: OhmPairKey; label: string }[]
                        ).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setOhmPair(p.id)}
                            className={`h-9 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                              ohmPair === p.id
                                ? "bg-amber-500 text-zinc-950 border-amber-500"
                                : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600"
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3.5">
                      {ohmPair.includes("V") && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                            แรงดันไฟฟ้า V
                          </Label>
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              value={ohmV}
                              onChange={(e) => setOhmV(e.target.value)}
                              className="h-11 rounded-xl font-mono text-base font-bold bg-zinc-50 dark:bg-zinc-950"
                            />
                            <span className="h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 flex items-center font-mono text-xs font-bold text-zinc-500 shrink-0">
                              V
                            </span>
                          </div>
                        </div>
                      )}

                      {ohmPair.includes("I") && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                            กระแสไฟฟ้า I
                          </Label>
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              value={ohmI}
                              onChange={(e) => setOhmI(e.target.value)}
                              className="h-11 rounded-xl font-mono text-base font-bold bg-zinc-50 dark:bg-zinc-950"
                            />
                            <select
                              value={ohmIUnit}
                              onChange={(e) =>
                                setOhmIUnit(Number(e.target.value) as CurrentUnit)
                              }
                              className="h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 font-mono text-xs font-bold cursor-pointer"
                            >
                              <option value={0.001}>mA</option>
                              <option value={1}>A</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {ohmPair.includes("R") && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                            ความต้านทาน R
                          </Label>
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              value={ohmR}
                              onChange={(e) => setOhmR(e.target.value)}
                              className="h-11 rounded-xl font-mono text-base font-bold bg-zinc-50 dark:bg-zinc-950"
                            />
                            <select
                              value={ohmRUnit}
                              onChange={(e) =>
                                setOhmRUnit(
                                  Number(e.target.value) as ResistanceUnit
                                )
                              }
                              className="h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 font-mono text-xs font-bold cursor-pointer"
                            >
                              <option value={1}>Ω</option>
                              <option value={1000}>kΩ</option>
                              <option value={1000000}>MΩ</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {ohmPair.includes("P") && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                            กำลังไฟฟ้า P
                          </Label>
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              value={ohmP}
                              onChange={(e) => setOhmP(e.target.value)}
                              className="h-11 rounded-xl font-mono text-base font-bold bg-zinc-50 dark:bg-zinc-950"
                            />
                            <span className="h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 flex items-center font-mono text-xs font-bold text-zinc-500 shrink-0">
                              W
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Outputs */}
                  <div className="md:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-5 bg-zinc-50/40 dark:bg-zinc-950/25">
                    {!ohmResult ? (
                      <div className="flex-1 flex items-center justify-center text-xs text-zinc-500 py-10">
                        กรอกค่าที่มากกว่า 0 ทั้ง 2 ช่องเพื่อดูผลลัพธ์
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                            <div className="text-[11px] font-medium text-zinc-500">
                              แรงดัน (V)
                            </div>
                            <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
                              {formatVoltage(ohmResult.v)}
                            </div>
                          </div>

                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                            <div className="text-[11px] font-medium text-zinc-500">
                              กระแส (I)
                            </div>
                            <div className="text-xl font-black font-mono text-sky-600 dark:text-sky-400 mt-1">
                              {formatCurrent(ohmResult.i)}
                            </div>
                          </div>

                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                            <div className="text-[11px] font-medium text-zinc-500">
                              ความต้านทาน (R)
                            </div>
                            <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                              {formatValue(ohmResult.r)}
                            </div>
                          </div>

                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                            <div className="text-[11px] font-medium text-zinc-500">
                              กำลังไฟฟ้า (P)
                            </div>
                            <div className="text-xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1">
                              {formatPower(ohmResult.p)}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 flex items-center justify-between gap-3 text-xs">
                          <span className="text-zinc-500">
                            ขนาดวัตต์ R แนะนำ (เผื่อ 2×)
                          </span>
                          <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                            {ohmResult.recommendedWatt}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TOOL 2: SERIES & PARALLEL ==================== */}
              {activeTab === "series-parallel" && (
                <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800">
                  {/* Resistor Inputs */}
                  <div className="md:col-span-5 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        รายการตัวต้านทาน ({spResistors.length}/8)
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={addSpResistor}
                        disabled={spResistors.length >= 8}
                        className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1 cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                        <span>เพิ่ม R</span>
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {spResistors.map((item, idx) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <span className="w-7 text-xs font-mono font-bold text-zinc-500 shrink-0">
                            R{idx + 1}
                          </span>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            value={item.value}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSpResistors((prev) =>
                                prev.map((r) =>
                                  r.id === item.id ? { ...r, value: val } : r
                                )
                              );
                            }}
                            className="h-9 rounded-lg font-mono font-bold text-sm bg-zinc-50 dark:bg-zinc-950"
                          />
                          <select
                            value={item.unit}
                            onChange={(e) => {
                              const unit = Number(
                                e.target.value
                              ) as ResistanceUnit;
                              setSpResistors((prev) =>
                                prev.map((r) =>
                                  r.id === item.id ? { ...r, unit } : r
                                )
                              );
                            }}
                            className="h-9 px-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 font-mono text-xs font-bold cursor-pointer shrink-0"
                          >
                            <option value={1}>Ω</option>
                            <option value={1000}>kΩ</option>
                            <option value={1000000}>MΩ</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeSpResistor(item.id)}
                            disabled={spResistors.length <= 2}
                            className="size-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer shrink-0 transition-colors"
                            aria-label="ลบตัวต้านทาน"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Outputs */}
                  <div className="md:col-span-7 p-5 sm:p-6 bg-zinc-50/40 dark:bg-zinc-950/25 space-y-4">
                    {!spResult ? (
                      <div className="py-12 text-center text-xs text-zinc-500">
                        กรอกค่าความต้านทานที่มากกว่า 0 อย่างน้อย 1 ตัว
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
                              อนุกรม (Series)
                            </span>
                            <span className="text-2xl font-black font-mono text-zinc-950 dark:text-zinc-50">
                              {formatValue(spResult.seriesOhms)}
                            </span>
                          </div>
                          {spResult.seriesE24 && (
                            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                                <span>ค่ามาตรฐาน E24 ใกล้สุด</span>
                                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                  {formatValue(spResult.seriesE24.ohms)}
                                </span>
                              </div>
                              <ResistorPreview
                                colors={spResult.seriesE24.bands}
                                showBandLabels
                              />
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              ขนาน (Parallel)
                            </span>
                            <span className="text-2xl font-black font-mono text-zinc-950 dark:text-zinc-50">
                              {formatValue(spResult.parallelOhms)}
                            </span>
                          </div>
                          {spResult.parallelE24 && (
                            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                                <span>ค่ามาตรฐาน E24 ใกล้สุด</span>
                                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                  {formatValue(spResult.parallelE24.ohms)}
                                </span>
                              </div>
                              <ResistorPreview
                                colors={spResult.parallelE24.bands}
                                showBandLabels
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TOOL 3: LED SERIES RESISTOR ==================== */}
              {activeTab === "led" && (
                <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800">
                  {/* Inputs */}
                  <div className="md:col-span-5 p-5 sm:p-6 space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                          แหล่งจ่าย Vs (V)
                        </Label>
                        <div className="flex gap-1">
                          {["3.3", "5", "9", "12"].map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setLedSupplyV(v)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border cursor-pointer ${
                                ledSupplyV === v
                                  ? "bg-emerald-500 text-zinc-950 border-emerald-500"
                                  : "bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                              }`}
                            >
                              {v}V
                            </button>
                          ))}
                        </div>
                      </div>
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        value={ledSupplyV}
                        onChange={(e) => setLedSupplyV(e.target.value)}
                        className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                        สีหลอด / แรงดันตกคร่อม Vf (V)
                      </Label>
                      <div className="grid grid-cols-5 gap-1">
                        {LED_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setLedVf(String(preset.vf))}
                            className={`flex flex-col items-center gap-1 rounded-lg border py-1.5 text-[10px] font-semibold cursor-pointer ${
                              parseFloat(ledVf) === preset.vf
                                ? "border-emerald-500 bg-emerald-500/10 text-zinc-900 dark:text-zinc-100"
                                : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-500"
                            }`}
                          >
                            <span
                              className="size-2.5 rounded-full border border-black/20"
                              style={{ backgroundColor: preset.color }}
                            />
                            <span>{preset.name}</span>
                          </button>
                        ))}
                      </div>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        value={ledVf}
                        onChange={(e) => setLedVf(e.target.value)}
                        className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                          กระแส If (mA)
                        </Label>
                        <Input
                          type="number"
                          step="1"
                          min="1"
                          value={ledCurrentMa}
                          onChange={(e) => setLedCurrentMa(e.target.value)}
                          className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                          จำนวน LED อนุกรม
                        </Label>
                        <Input
                          type="number"
                          step="1"
                          min="1"
                          max="10"
                          value={ledCount}
                          onChange={(e) => setLedCount(e.target.value)}
                          className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Outputs */}
                  <div className="md:col-span-7 p-5 sm:p-6 bg-zinc-50/40 dark:bg-zinc-950/25 space-y-4">
                    {!ledResult.valid ? (
                      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-3 text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="size-5 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="text-sm font-bold">
                            ไม่สามารถคำนวณได้
                          </div>
                          <p className="text-xs leading-relaxed">
                            {ledResult.error}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                            <div className="text-[10px] text-zinc-500">
                              R คำนวณได้
                            </div>
                            <div className="text-lg font-black font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                              {formatValue(ledResult.exactOhms)}
                            </div>
                          </div>

                          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.07] p-3">
                            <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              E24 แนะนำ
                            </div>
                            <div className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {ledResult.standardE24
                                ? formatValue(ledResult.standardE24.ohms)
                                : formatValue(ledResult.exactOhms)}
                            </div>
                          </div>

                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                            <div className="text-[10px] text-zinc-500">
                              กระแสจริง
                            </div>
                            <div className="text-lg font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                              {ledResult.actualCurrentMa.toFixed(1)} mA
                            </div>
                          </div>
                        </div>

                        {ledResult.standardE24 && (
                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                                แถบสีตัวต้านทานที่แนะนำ (4 แถบ ±5%)
                              </span>
                              <span className="font-mono text-[11px] text-zinc-500">
                                P = {formatPower(ledResult.resistorPowerW)} •{" "}
                                {ledResult.recommendedWatt}
                              </span>
                            </div>
                            <ResistorPreview
                              colors={ledResult.standardE24.bands}
                              showBandLabels
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TOOL 4: VOLTAGE DIVIDER ==================== */}
              {activeTab === "divider" && (
                <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800">
                  {/* Inputs */}
                  <div className="md:col-span-5 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        พารามิเตอร์วงจร
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDivVin("12");
                          setDivR1("10");
                          setDivR1Unit(1000);
                          setDivR2("10");
                          setDivR2Unit(1000);
                        }}
                        className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="size-3" />
                        <span>รีเซ็ต</span>
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                          แรงดันขาเข้า Vin (V)
                        </Label>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          value={divVin}
                          onChange={(e) => setDivVin(e.target.value)}
                          className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                          ตัวต้านทานด้านบน R₁
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            value={divR1}
                            onChange={(e) => setDivR1(e.target.value)}
                            className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                          />
                          <select
                            value={divR1Unit}
                            onChange={(e) =>
                              setDivR1Unit(
                                Number(e.target.value) as ResistanceUnit
                              )
                            }
                            className="h-10 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 font-mono text-xs font-bold cursor-pointer"
                          >
                            <option value={1}>Ω</option>
                            <option value={1000}>kΩ</option>
                            <option value={1000000}>MΩ</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                          ตัวต้านทานด้านล่าง R₂
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            value={divR2}
                            onChange={(e) => setDivR2(e.target.value)}
                            className="h-10 rounded-xl font-mono font-bold bg-zinc-50 dark:bg-zinc-950"
                          />
                          <select
                            value={divR2Unit}
                            onChange={(e) =>
                              setDivR2Unit(
                                Number(e.target.value) as ResistanceUnit
                              )
                            }
                            className="h-10 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950 font-mono text-xs font-bold cursor-pointer"
                          >
                            <option value={1}>Ω</option>
                            <option value={1000}>kΩ</option>
                            <option value={1000000}>MΩ</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Schematic + Output */}
                  <div className="md:col-span-7 p-5 sm:p-6 bg-zinc-50/40 dark:bg-zinc-950/25">
                    {!dividerResult ? (
                      <div className="py-12 text-center text-xs text-zinc-500">
                        กรอกค่า Vin, R₁ และ R₂ ที่มากกว่า 0
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 flex items-center justify-center">
                          <svg
                            viewBox="0 0 180 210"
                            className="w-36 h-44 text-zinc-800 dark:text-zinc-200"
                          >
                            <circle cx="70" cy="22" r="4" fill="#f59e0b" />
                            <text
                              x="82"
                              y="26"
                              className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono font-bold"
                            >
                              Vin = {divVin}V
                            </text>
                            <line
                              x1="70"
                              y1="26"
                              x2="70"
                              y2="46"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <rect
                              x="56"
                              y="46"
                              width="28"
                              height="44"
                              rx="5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <text
                              x="18"
                              y="72"
                              className="fill-current text-[11px] font-mono font-bold"
                            >
                              R₁
                            </text>
                            <line
                              x1="70"
                              y1="90"
                              x2="70"
                              y2="122"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <line
                              x1="70"
                              y1="106"
                              x2="112"
                              y2="106"
                              stroke="#6366f1"
                              strokeWidth="2"
                            />
                            <circle cx="70" cy="106" r="3.5" fill="#6366f1" />
                            <circle cx="116" cy="106" r="4" fill="#6366f1" />
                            <text
                              x="124"
                              y="102"
                              className="fill-indigo-600 dark:fill-indigo-400 text-[10px] font-mono font-bold"
                            >
                              Vout
                            </text>
                            <text
                              x="124"
                              y="116"
                              className="fill-indigo-600 dark:fill-indigo-400 text-[11px] font-mono font-bold"
                            >
                              {formatVoltage(dividerResult.vout)}
                            </text>
                            <rect
                              x="56"
                              y="122"
                              width="28"
                              height="44"
                              rx="5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <text
                              x="18"
                              y="148"
                              className="fill-current text-[11px] font-mono font-bold"
                            >
                              R₂
                            </text>
                            <line
                              x1="70"
                              y1="166"
                              x2="70"
                              y2="184"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <line
                              x1="54"
                              y1="184"
                              x2="86"
                              y2="184"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <line
                              x1="60"
                              y1="190"
                              x2="80"
                              y2="190"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <line
                              x1="65"
                              y1="196"
                              x2="75"
                              y2="196"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                        </div>

                        <div className="sm:col-span-7 space-y-2.5">
                          <div className="rounded-xl border border-indigo-500/35 bg-indigo-500/[0.07] p-4">
                            <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                              แรงดันขาออก (Vout)
                            </div>
                            <div className="text-3xl font-black font-mono text-zinc-950 dark:text-zinc-50 mt-0.5">
                              {formatVoltage(dividerResult.vout)}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                              {dividerResult.ratioPercent.toFixed(1)}% ของ Vin
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                              <div className="text-[10px] text-zinc-500">
                                กระแสรวม (I)
                              </div>
                              <div className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                                {formatCurrent(dividerResult.currentA)}
                              </div>
                            </div>
                            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                              <div className="text-[10px] text-zinc-500">
                                กำลังรวม (P)
                              </div>
                              <div className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                                {formatPower(dividerResult.totalPowerW)}
                              </div>
                            </div>
                            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                              <div className="text-[10px] text-zinc-500">
                                กำลังบน R₁
                              </div>
                              <div className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                                {formatPower(dividerResult.powerR1W)}
                              </div>
                            </div>
                            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                              <div className="text-[10px] text-zinc-500">
                                กำลังบน R₂
                              </div>
                              <div className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                                {formatPower(dividerResult.powerR2W)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
