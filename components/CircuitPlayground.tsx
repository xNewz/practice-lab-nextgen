"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BatteryCharging,
  Cpu,
  Flame,
  Gauge,
  Lightbulb,
  MousePointer2,
  Play,
  Plus,
  Power,
  RotateCw,
  Square,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Unplug,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MultimeterPreview from "@/components/MultimeterPreview";
import { COLOR_MAP } from "@/lib/resistor";
import { MultimeterRange, multimeterRanges } from "@/lib/multimeter";
import {
  JumperWire,
  LedColor,
  Orientation,
  PlacedComponent,
  getBreadboardBus,
  solveCircuit,
} from "@/lib/circuitSolver";
import { cn } from "@/lib/utils";

type ToolMode =
  | "select"
  | "wire"
  | "place-resistor"
  | "place-led"
  | "place-switch"
  | "place-power"
  | "probe-red"
  | "probe-black";

const WIRE_COLORS: { id: string; hex: string; label: string }[] = [
  { id: "red", hex: "#ef4444", label: "แดง" },
  { id: "black", hex: "#27272a", label: "ดำ" },
  { id: "amber", hex: "#f59e0b", label: "เหลือง/ส้ม" },
  { id: "emerald", hex: "#10b981", label: "เขียว" },
  { id: "sky", hex: "#0ea5e9", label: "ฟ้า" },
  { id: "violet", hex: "#8b5cf6", label: "ม่วง" },
];

const RESISTOR_PRESETS = [
  { label: "10 Ω", val: 10 },
  { label: "100 Ω", val: 100 },
  { label: "220 Ω", val: 220 },
  { label: "330 Ω", val: 330 },
  { label: "470 Ω", val: 470 },
  { label: "1 kΩ", val: 1000 },
  { label: "2.2 kΩ", val: 2200 },
  { label: "4.7 kΩ", val: 4700 },
  { label: "10 kΩ", val: 10000 },
  { label: "100 kΩ", val: 100000 },
];

const VOLTAGE_PRESETS = [1.5, 3, 5, 9, 12, 24];

const LED_HEX: Record<LedColor, { core: string; glow: string; label: string }> = {
  red: { core: "#ef4444", glow: "rgba(239,68,68,0.75)", label: "แดง" },
  amber: { core: "#f59e0b", glow: "rgba(245,158,11,0.75)", label: "เหลือง/ส้ม" },
  green: { core: "#22c55e", glow: "rgba(34,197,94,0.75)", label: "เขียว" },
  blue: { core: "#3b82f6", glow: "rgba(59,130,246,0.75)", label: "น้ำเงิน" },
};

const DIGIT_COLOR_KEYS = [
  "black",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "gray",
  "white",
];

function resistanceTo4Bands(ohms: number): [string, string, string, string] {
  const safe = Math.max(1, ohms);
  const exp = Math.floor(Math.log10(safe));
  const multPow = Math.max(-2, Math.min(7, exp - 1));
  const sig = Math.round(safe / Math.pow(10, multPow));
  const clamped = Math.max(10, Math.min(99, sig));
  const d1 = Math.floor(clamped / 10);
  const d2 = clamped % 10;
  const multKey =
    multPow === -2
      ? "silver"
      : multPow === -1
      ? "gold"
      : DIGIT_COLOR_KEYS[multPow] || "black";
  return [
    DIGIT_COLOR_KEYS[d1] || "brown",
    DIGIT_COLOR_KEYS[d2] || "black",
    multKey,
    "gold",
  ];
}

function formatOhmsShort(ohms: number): string {
  if (ohms >= 1_000_000) return `${Number((ohms / 1_000_000).toFixed(2))} MΩ`;
  if (ohms >= 1_000) return `${Number((ohms / 1_000).toFixed(2))} kΩ`;
  return `${Number(ohms.toFixed(1))} Ω`;
}

// ─── Breadboard Geometry Helpers ─────────────────────────────────────────────
const TOP_ROWS = ["a", "b", "c", "d", "e"] as const;
const BOT_ROWS = ["f", "g", "h", "i", "j"] as const;
const COLS = Array.from({ length: 30 }, (_, i) => i + 1);

function getHoleCoords(holeId: string): { x: number; y: number } | null {
  const xForCol = (col: number) => 56 + (col - 1) * 28;

  if (holeId.startsWith("TR+-")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 32 };
  }
  if (holeId.startsWith("TR--")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 54 };
  }
  if (holeId.startsWith("BR+-")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 324 };
  }
  if (holeId.startsWith("BR--")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 346 };
  }

  const parts = holeId.split("-");
  if (parts.length !== 3) return null;
  const [side, colStr, row] = parts;
  const col = parseInt(colStr, 10);
  if (isNaN(col) || col < 1 || col > 30) return null;

  if (side === "T") {
    const rIdx = TOP_ROWS.indexOf(row as (typeof TOP_ROWS)[number]);
    if (rIdx === -1) return null;
    return { x: xForCol(col), y: 94 + rIdx * 20 };
  }
  if (side === "B") {
    const rIdx = BOT_ROWS.indexOf(row as (typeof BOT_ROWS)[number]);
    if (rIdx === -1) return null;
    return { x: xForCol(col), y: 216 + rIdx * 20 };
  }
  return null;
}

function parseHoleId(holeId: string) {
  if (holeId.startsWith("TR+-") || holeId.startsWith("TR--") || holeId.startsWith("BR+-") || holeId.startsWith("BR--")) {
    const prefix = holeId.slice(0, 3);
    const col = parseInt(holeId.slice(4), 10);
    return { kind: "rail" as const, prefix, col };
  }
  const [side, colStr, row] = holeId.split("-");
  return {
    kind: "strip" as const,
    side: side as "T" | "B",
    col: parseInt(colStr, 10),
    row,
  };
}

function computePinBFromHole(
  pinA: string,
  orientation: Orientation,
  span: number
): string | null {
  const parsed = parseHoleId(pinA);
  if (parsed.kind === "rail") {
    const nextCol = parsed.col + span <= 30 ? parsed.col + span : parsed.col - span;
    if (nextCol < 1 || nextCol > 30) return null;
    return `${parsed.prefix}-${nextCol}`;
  }

  if (orientation === "horizontal") {
    const nextCol = parsed.col + span <= 30 ? parsed.col + span : parsed.col - span;
    if (nextCol < 1 || nextCol > 30) return null;
    return `${parsed.side}-${nextCol}-${parsed.row}`;
  }

  // Vertical placement: bridge across center DIP gap cleanly or step down rows
  if (parsed.side === "T") {
    return `B-${parsed.col}-g`;
  }
  return `T-${parsed.col}-d`;
}

// ─── Starter Presets ─────────────────────────────────────────────────────────
type PresetKey = "led-resistor" | "voltage-divider" | "parallel-ohm" | "blank";

interface PresetConfig {
  label: string;
  description: string;
  isSimulating: boolean;
  meterRangeName: string;
  probeRedHole: string | null;
  probeBlackHole: string | null;
  components: PlacedComponent[];
  wires: JumperWire[];
}

const PRESETS: Record<PresetKey, PresetConfig> = {
  "led-resistor": {
    label: "LED + ตัวต้านทาน 330Ω (9V)",
    description:
      "กดสวิตช์ ON/OFF ดูแสง LED หรือลองลดค่า R เหลือ 10Ω เพื่อสังเกตภาวะกระแสเกิน",
    isSimulating: true,
    meterRangeName: "DCV 10",
    probeRedHole: "T-12-a",
    probeBlackHole: "T-15-a",
    components: [
      {
        id: "pwr-1",
        type: "power",
        pinA: "TR+-1",
        pinB: "TR--2",
        orientation: "horizontal",
        voltage: 9,
      },
      {
        id: "sw-1",
        type: "switch",
        pinA: "T-4-b",
        pinB: "T-7-b",
        orientation: "horizontal",
        isClosed: true,
      },
      {
        id: "res-1",
        type: "resistor",
        pinA: "T-7-d",
        pinB: "T-12-d",
        orientation: "horizontal",
        resistance: 330,
      },
      {
        id: "led-1",
        type: "led",
        pinA: "T-12-c",
        pinB: "T-15-c",
        orientation: "horizontal",
        ledColor: "red",
      },
    ],
    wires: [
      { id: "w-1", from: "TR+-4", to: "T-4-a", color: "#ef4444" },
      { id: "w-2", from: "T-15-e", to: "TR--15", color: "#27272a" },
    ],
  },
  "voltage-divider": {
    label: "วงจรแบ่งแรงดัน (12V · 1kΩ + 2.2kΩ)",
    description:
      "วัดแรงดันตกคร่อม R2 (2.2kΩ) ได้ 8.25V บนหน้าปัด DCV 10 ตามสูตร Vout = Vin × R2/(R1+R2)",
    isSimulating: true,
    meterRangeName: "DCV 10",
    probeRedHole: "T-13-a",
    probeBlackHole: "T-19-a",
    components: [
      {
        id: "pwr-vd",
        type: "power",
        pinA: "TR+-1",
        pinB: "TR--2",
        orientation: "horizontal",
        voltage: 12,
      },
      {
        id: "res-r1",
        type: "resistor",
        pinA: "T-8-c",
        pinB: "T-13-c",
        orientation: "horizontal",
        resistance: 1000,
      },
      {
        id: "res-r2",
        type: "resistor",
        pinA: "T-13-d",
        pinB: "T-19-d",
        orientation: "horizontal",
        resistance: 2200,
      },
    ],
    wires: [
      { id: "w-vd1", from: "TR+-8", to: "T-8-a", color: "#ef4444" },
      { id: "w-vd2", from: "T-19-e", to: "TR--19", color: "#27272a" },
    ],
  },
  "parallel-ohm": {
    label: "วัดความต้านทานขนาน (1kΩ // 1kΩ)",
    description:
      "ปิดไฟ (Simulate OFF) แล้ววัด R รวมแบบขนานบนย่าน Ω x10 — เข็มจะชี้ที่ 50 (50 × 10 = 500Ω)",
    isSimulating: false,
    meterRangeName: "Ω x10",
    probeRedHole: "T-10-a",
    probeBlackHole: "T-16-a",
    components: [
      {
        id: "res-p1",
        type: "resistor",
        pinA: "T-10-c",
        pinB: "T-16-c",
        orientation: "horizontal",
        resistance: 1000,
      },
      {
        id: "res-p2",
        type: "resistor",
        pinA: "T-10-e",
        pinB: "T-16-e",
        orientation: "horizontal",
        resistance: 1000,
      },
    ],
    wires: [],
  },
  blank: {
    label: "กระดานเปล่า (เริ่มต้นใหม่)",
    description:
      "เลือกอุปกรณ์จากแถบด้านบนแล้วคลิกวางบน Breadboard เพื่อออกแบบวงจรเองได้เลย",
    isSimulating: true,
    meterRangeName: "DCV 50",
    probeRedHole: null,
    probeBlackHole: null,
    components: [
      {
        id: "pwr-blank",
        type: "power",
        pinA: "TR+-1",
        pinB: "TR--2",
        orientation: "horizontal",
        voltage: 9,
      },
    ],
    wires: [],
  },
};

const PLAYGROUND_RANGES = multimeterRanges.filter(
  (r) =>
    r.name === "DCV 10" ||
    r.name === "DCV 50" ||
    r.name === "DCV 250" ||
    r.name === "DCmA 2.5" ||
    r.name === "DCmA 25" ||
    r.name === "DCmA 250" ||
    r.name === "Ω x1" ||
    r.name === "Ω x10" ||
    r.name === "Ω x1k"
);

export default function CircuitPlayground() {
  const initial = PRESETS["led-resistor"];

  const [presetKey, setPresetKey] = useState<PresetKey>("led-resistor");
  const [components, setComponents] = useState<PlacedComponent[]>(
    initial.components
  );
  const [wires, setWires] = useState<JumperWire[]>(initial.wires);
  const [isSimulating, setIsSimulating] = useState<boolean>(
    initial.isSimulating
  );
  const [meterRange, setMeterRange] = useState<MultimeterRange>(
    () =>
      PLAYGROUND_RANGES.find((r) => r.name === initial.meterRangeName) ||
      PLAYGROUND_RANGES[0]
  );
  const [probeRedHole, setProbeRedHole] = useState<string | null>(
    initial.probeRedHole
  );
  const [probeBlackHole, setProbeBlackHole] = useState<string | null>(
    initial.probeBlackHole
  );

  // Interactive tool state
  const [tool, setTool] = useState<ToolMode>("select");
  const [wireColor, setWireColor] = useState<string>("#0ea5e9");
  const [placeOrientation, setPlaceOrientation] =
    useState<Orientation>("horizontal");
  const [wireStartHole, setWireStartHole] = useState<string | null>(null);
  const [hoveredHole, setHoveredHole] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>("res-1");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadPreset = (key: PresetKey) => {
    const p = PRESETS[key];
    setPresetKey(key);
    setComponents(p.components.map((c) => ({ ...c })));
    setWires(p.wires.map((w) => ({ ...w })));
    setIsSimulating(p.isSimulating);
    setMeterRange(
      PLAYGROUND_RANGES.find((r) => r.name === p.meterRangeName) ||
        PLAYGROUND_RANGES[0]
    );
    setProbeRedHole(p.probeRedHole);
    setProbeBlackHole(p.probeBlackHole);
    setWireStartHole(null);
    setSelectedId(p.components[0]?.id ?? null);
    setTool("select");
    setStatusNotice(p.description);
  };

  // Solve live circuit
  const simResult = useMemo(
    () =>
      solveCircuit(components, wires, {
        isSimulating,
        meterRange,
        probeRedHole,
        probeBlackHole,
      }),
    [components, wires, isSimulating, meterRange, probeRedHole, probeBlackHole]
  );

  const selectedComponent =
    components.find((c) => c.id === selectedId) || null;
  const selectedWire = wires.find((w) => w.id === selectedId) || null;

  const hoveredBus = hoveredHole ? getBreadboardBus(hoveredHole) : null;

  const handleHoleClick = (holeId: string) => {
    setStatusNotice(null);

    if (tool === "probe-red") {
      setProbeRedHole(holeId);
      setTool("select");
      setStatusNotice(`วางสายวัดสีแดง (+) ที่จุด ${holeId}`);
      return;
    }

    if (tool === "probe-black") {
      setProbeBlackHole(holeId);
      setTool("select");
      setStatusNotice(`วางสายวัดสีดำ (−) ที่จุด ${holeId}`);
      return;
    }

    if (tool === "wire") {
      if (!wireStartHole) {
        setWireStartHole(holeId);
        return;
      }
      if (wireStartHole === holeId) {
        setWireStartHole(null);
        return;
      }
      const newWire: JumperWire = {
        id: `wire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        from: wireStartHole,
        to: holeId,
        color: wireColor,
      };
      setWires((prev) => [...prev, newWire]);
      setWireStartHole(null);
      setSelectedId(newWire.id);
      return;
    }

    if (
      tool === "place-resistor" ||
      tool === "place-led" ||
      tool === "place-switch" ||
      tool === "place-power"
    ) {
      const span =
        tool === "place-resistor"
          ? 4
          : tool === "place-switch"
          ? 3
          : tool === "place-led"
          ? 2
          : 1;
      const pinB = computePinBFromHole(holeId, placeOrientation, span);
      if (!pinB) {
        setStatusNotice("ไม่พบจุดวางขาอีกฝั่ง กรุณาคลิกรูอื่นที่มีพื้นที่ว่าง");
        return;
      }

      const id = `comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let newComp: PlacedComponent;
      if (tool === "place-resistor") {
        newComp = {
          id,
          type: "resistor",
          pinA: holeId,
          pinB,
          orientation: placeOrientation,
          resistance: 330,
        };
      } else if (tool === "place-led") {
        newComp = {
          id,
          type: "led",
          pinA: holeId,
          pinB,
          orientation: placeOrientation,
          ledColor: "red",
        };
      } else if (tool === "place-switch") {
        newComp = {
          id,
          type: "switch",
          pinA: holeId,
          pinB,
          orientation: placeOrientation,
          isClosed: true,
        };
      } else {
        newComp = {
          id,
          type: "power",
          pinA: holeId,
          pinB,
          orientation: placeOrientation,
          voltage: 9,
        };
      }

      setComponents((prev) => [...prev, newComp]);
      setSelectedId(id);
      setTool("select");
      return;
    }
  };

  const updateSelectedComponent = (patch: Partial<PlacedComponent>) => {
    if (!selectedId) return;
    setComponents((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, ...patch } : c))
    );
  };

  const rotateSelectedComponent = () => {
    if (!selectedComponent) return;
    const nextOri: Orientation =
      selectedComponent.orientation === "horizontal"
        ? "vertical"
        : "horizontal";
    const span =
      selectedComponent.type === "resistor"
        ? 4
        : selectedComponent.type === "switch"
        ? 3
        : selectedComponent.type === "led"
        ? 2
        : 1;
    const nextPinB = computePinBFromHole(
      selectedComponent.pinA,
      nextOri,
      span
    );
    if (!nextPinB) return;
    updateSelectedComponent({ orientation: nextOri, pinB: nextPinB });
  };

  const flipSelectedPolarity = () => {
    if (!selectedComponent) return;
    updateSelectedComponent({
      pinA: selectedComponent.pinB,
      pinB: selectedComponent.pinA,
    });
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setComponents((prev) => prev.filter((c) => c.id !== selectedId));
    setWires((prev) => prev.filter((w) => w.id !== selectedId));
    setSelectedId(null);
  };

  const allHoles: string[] = useMemo(() => {
    const list: string[] = [];
    for (const c of COLS) list.push(`TR+-${c}`, `TR--${c}`);
    for (const r of TOP_ROWS) {
      for (const c of COLS) list.push(`T-${c}-${r}`);
    }
    for (const r of BOT_ROWS) {
      for (const c of COLS) list.push(`B-${c}-${r}`);
    }
    for (const c of COLS) list.push(`BR+-${c}`, `BR--${c}`);
    return list;
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Top Workbench Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/70 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold">
                <Cpu className="size-3.5" />
                <span>CIRCUIT PLAYGROUND</span>
              </div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                ห้องทดลองต่อวงจรบน Breadboard &amp; วัดค่าด้วยมัลติมิเตอร์
              </h1>
            </div>

            {/* Simulation & Presets Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => loadPreset(key)}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer",
                      presetKey === key
                        ? "bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100"
                        : "bg-zinc-100/80 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                    )}
                  >
                    {key === "led-resistor"
                      ? "LED + R"
                      : key === "voltage-divider"
                      ? "แบ่งแรงดัน"
                      : key === "parallel-ohm"
                      ? "ขนาน (Ω)"
                      : "กระดานเปล่า"}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                size="sm"
                onClick={() => setIsSimulating((s) => !s)}
                className={cn(
                  "h-8 px-3.5 rounded-lg text-xs font-bold gap-1.5 cursor-pointer transition-all",
                  isSimulating
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    : "bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200"
                )}
              >
                {isSimulating ? (
                  <>
                    <Square className="size-3 fill-current" />
                    <span>กำลังจ่ายไฟ (ON)</span>
                  </>
                ) : (
                  <>
                    <Play className="size-3 fill-current" />
                    <span>เริ่มจำลอง (OFF)</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Interactive Component Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80">
            {[
              { id: "select" as const, label: "เลือก / แก้ไข", icon: MousePointer2 },
              { id: "wire" as const, label: "ลากสายไฟ", icon: Zap },
              { id: "place-resistor" as const, label: "+ ตัวต้านทาน", icon: Plus },
              { id: "place-led" as const, label: "+ LED", icon: Lightbulb },
              { id: "place-switch" as const, label: "+ สวิตช์", icon: ToggleRight },
              { id: "place-power" as const, label: "+ แหล่งจ่าย DC", icon: BatteryCharging },
            ].map((btn) => {
              const Icon = btn.icon;
              const active = tool === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setTool(btn.id);
                    setWireStartHole(null);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
                    active
                      ? "bg-amber-500 text-zinc-950 border-amber-500 font-bold shadow-xs"
                      : "bg-white dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{btn.label}</span>
                </button>
              );
            })}

            <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 mx-1 hidden sm:block" />

            {/* Probe Placement Tools */}
            <button
              type="button"
              onClick={() => setTool("probe-red")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                tool === "probe-red"
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/20"
              )}
            >
              <span className="size-2.5 rounded-full bg-current" />
              <span>จิ้มสายแดง (+)</span>
            </button>
            <button
              type="button"
              onClick={() => setTool("probe-black")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                tool === "probe-black"
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-900"
                  : "bg-zinc-200/70 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-700"
              )}
            >
              <span className="size-2.5 rounded-full bg-current" />
              <span>จิ้มสายดำ (−)</span>
            </button>

            {/* Conditional sub-controls: Wire color or Place orientation */}
            {tool === "wire" && (
              <div className="flex items-center gap-1 ml-auto bg-zinc-100 dark:bg-zinc-950 px-2 py-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-500 mr-1">สีสาย:</span>
                {WIRE_COLORS.map((wc) => (
                  <button
                    key={wc.id}
                    type="button"
                    onClick={() => setWireColor(wc.hex)}
                    title={wc.label}
                    className={cn(
                      "size-4.5 rounded-full border-2 cursor-pointer transition-transform",
                      wireColor === wc.hex
                        ? "border-white dark:border-zinc-100 scale-115 ring-1 ring-zinc-900"
                        : "border-transparent opacity-75 hover:opacity-100"
                    )}
                    style={{ backgroundColor: wc.hex }}
                  />
                ))}
              </div>
            )}

            {(tool === "place-resistor" ||
              tool === "place-led" ||
              tool === "place-switch") && (
              <button
                type="button"
                onClick={() =>
                  setPlaceOrientation((o) =>
                    o === "horizontal" ? "vertical" : "horizontal"
                  )
                }
                className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold cursor-pointer"
              >
                <RotateCw className="size-3" />
                <span>
                  แนววาง: {placeOrientation === "horizontal" ? "แนวนอน" : "แนวตั้ง"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Alert Banners */}
        {simResult.shortCircuitAlert && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-center gap-2.5 font-semibold">
            <Flame className="size-4.5 shrink-0 text-red-500 animate-pulse" />
            <span>{simResult.shortCircuitAlert}</span>
          </div>
        )}

        {statusNotice && !simResult.shortCircuitAlert && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 px-3.5 py-2.5 text-xs text-zinc-600 dark:text-zinc-300 flex items-center justify-between gap-2">
            <span>{statusNotice}</span>
            {wireStartHole && (
              <button
                type="button"
                onClick={() => setWireStartHole(null)}
                className="text-red-500 font-bold hover:underline shrink-0 cursor-pointer"
              >
                ยกเลิกลากสาย
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT / CENTER: Interactive Breadboard + Component Inspector */}
          <div className="xl:col-span-8 space-y-4 min-w-0">
            {/* Active Tool Hint Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 px-1">
              <span>
                {tool === "wire"
                  ? wireStartHole
                    ? `เลือกจุดเริ่มต้น ${wireStartHole} แล้ว — แตะรูปลายทางเพื่อวางสายไฟ`
                    : "โหมดลากสาย: แตะรูที่ 1 และรูที่ 2 เพื่อเชื่อมต่อถึงกัน"
                  : tool === "probe-red"
                  ? "โหมดสายวัดแดง (+): แตะรูบน Breadboard ที่ต้องการวัด"
                  : tool === "probe-black"
                  ? "โหมดสายวัดดำ (−): แตะรูบน Breadboard ที่ต้องการอ้างอิง"
                  : tool.startsWith("place-")
                  ? "โหมดวางอุปกรณ์: แตะรูบน Breadboard เพื่อวางอุปกรณ์ (กดปุ่มแนววางเพื่อสลับ แนวนอน/แนวตั้ง)"
                  : "ชี้เมาส์ที่รูบน Breadboard เพื่อดูเส้นทางเชื่อมต่อภายใน · คลิกตัวอุปกรณ์เพื่อปรับค่า หรือคลิกสวิตช์เพื่อเปิด/ปิด"}
              </span>
              <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                กระแสรวม: {simResult.totalCurrentMa.toFixed(1)} mA
              </span>
            </div>

            {/* Scrollable Interactive SVG Breadboard */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-2 sm:p-4 shadow-sm overflow-x-auto">
              <div className="min-w-[780px]">
                <svg
                  viewBox="0 0 920 374"
                  className="w-full h-auto select-none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Breadboard Molded Plastic Body */}
                  <rect
                    x="14"
                    y="10"
                    width="892"
                    height="354"
                    rx="16"
                    fill="#f7f5ee"
                    stroke="#d6d3c9"
                    strokeWidth="2"
                  />
                  {/* Center DIP Gap Groove */}
                  <rect
                    x="26"
                    y="186"
                    width="868"
                    height="16"
                    rx="4"
                    fill="#e4e0d3"
                  />

                  {/* Power Rail Lines (+ Red, - Blue) */}
                  <line x1="42" y1="22" x2="882" y2="22" stroke="#ef4444" strokeWidth="2" opacity="0.85" />
                  <line x1="42" y1="64" x2="882" y2="64" stroke="#3b82f6" strokeWidth="2" opacity="0.85" />
                  <line x1="42" y1="314" x2="882" y2="314" stroke="#ef4444" strokeWidth="2" opacity="0.85" />
                  <line x1="42" y1="356" x2="882" y2="356" stroke="#3b82f6" strokeWidth="2" opacity="0.85" />

                  <text x="27" y="36" fill="#ef4444" fontSize="13" fontWeight="900" fontFamily="monospace">+</text>
                  <text x="27" y="58" fill="#3b82f6" fontSize="14" fontWeight="900" fontFamily="monospace">−</text>
                  <text x="27" y="328" fill="#ef4444" fontSize="13" fontWeight="900" fontFamily="monospace">+</text>
                  <text x="27" y="350" fill="#3b82f6" fontSize="14" fontWeight="900" fontFamily="monospace">−</text>

                  {/* Row Labels */}
                  {TOP_ROWS.map((r, i) => (
                    <text
                      key={`tr-${r}`}
                      x="30"
                      y={98 + i * 20}
                      fill="#71717a"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {r}
                    </text>
                  ))}
                  {BOT_ROWS.map((r, i) => (
                    <text
                      key={`br-${r}`}
                      x="30"
                      y={220 + i * 20}
                      fill="#71717a"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {r}
                    </text>
                  ))}

                  {/* Column Numbers (1..30, highlight every 5) */}
                  {COLS.map((c) => (
                    <g key={`col-${c}`}>
                      <text
                        x={56 + (c - 1) * 28}
                        y="80"
                        textAnchor="middle"
                        fill={c === 1 || c % 5 === 0 ? "#3f3f46" : "#a1a1aa"}
                        fontSize="9"
                        fontWeight={c === 1 || c % 5 === 0 ? "800" : "600"}
                        fontFamily="monospace"
                      >
                        {c}
                      </text>
                      <text
                        x={56 + (c - 1) * 28}
                        y="309"
                        textAnchor="middle"
                        fill={c === 1 || c % 5 === 0 ? "#3f3f46" : "#a1a1aa"}
                        fontSize="9"
                        fontWeight={c === 1 || c % 5 === 0 ? "800" : "600"}
                        fontFamily="monospace"
                      >
                        {c}
                      </text>
                    </g>
                  ))}

                  {/* Breadboard Holes + Conductive Bus Highlight */}
                  {allHoles.map((holeId) => {
                    const pt = getHoleCoords(holeId);
                    if (!pt) return null;
                    const bus = getBreadboardBus(holeId);
                    const isBusHighlighted = hoveredBus === bus;
                    const isWireOrigin = wireStartHole === holeId;

                    return (
                      <g
                        key={holeId}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredHole(holeId)}
                        onMouseLeave={() => setHoveredHole(null)}
                        onClick={() => handleHoleClick(holeId)}
                      >
                        {isBusHighlighted && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="7.5"
                            fill="rgba(16, 185, 129, 0.2)"
                            stroke="#10b981"
                            strokeWidth="1.3"
                          />
                        )}
                        {isWireOrigin && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="8.5"
                            fill="rgba(245, 158, 11, 0.25)"
                            stroke="#f59e0b"
                            strokeWidth="2"
                          />
                        )}
                        <rect
                          x={pt.x - 3.6}
                          y={pt.y - 3.6}
                          width="7.2"
                          height="7.2"
                          rx="1.6"
                          fill="#27272a"
                        />
                        {/* Invisible larger click target */}
                        <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                      </g>
                    );
                  })}

                  {/* Jumper Wires */}
                  {wires.map((w) => {
                    const p1 = getHoleCoords(w.from);
                    const p2 = getHoleCoords(w.to);
                    if (!p1 || !p2) return null;
                    const mx = (p1.x + p2.x) / 2;
                    const arch = Math.min(48, Math.max(18, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.22));
                    const my = Math.min(p1.y, p2.y) - arch;
                    const d = `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`;
                    const isSel = selectedId === w.id;

                    return (
                      <g
                        key={w.id}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(w.id);
                          setTool("select");
                        }}
                      >
                        <path
                          d={d}
                          fill="none"
                          stroke="rgba(0,0,0,0.18)"
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <path
                          d={d}
                          fill="none"
                          stroke={isSel ? "#f59e0b" : w.color}
                          strokeWidth={isSel ? "5.5" : "4.2"}
                          strokeLinecap="round"
                        />
                        <circle cx={p1.x} cy={p1.y} r="3.8" fill={w.color} stroke="#fff" strokeWidth="1" />
                        <circle cx={p2.x} cy={p2.y} r="3.8" fill={w.color} stroke="#fff" strokeWidth="1" />
                      </g>
                    );
                  })}

                  {/* Live Wire Preview Line */}
                  {tool === "wire" && wireStartHole && hoveredHole && (() => {
                    const p1 = getHoleCoords(wireStartHole);
                    const p2 = getHoleCoords(hoveredHole);
                    if (!p1 || !p2) return null;
                    return (
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={wireColor}
                        strokeWidth="3"
                        strokeDasharray="6 4"
                        pointerEvents="none"
                      />
                    );
                  })()}

                  {/* Placed Components */}
                  {components.map((comp) => {
                    const p1 = getHoleCoords(comp.pinA);
                    const p2 = getHoleCoords(comp.pinB);
                    if (!p1 || !p2) return null;
                    const cx = (p1.x + p2.x) / 2;
                    const cy = (p1.y + p2.y) / 2;
                    const angleDeg =
                      (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
                    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
                    const isSel = selectedId === comp.id;

                    // POWER SOURCE
                    if (comp.type === "power") {
                      return (
                        <g
                          key={comp.id}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(comp.id);
                            setTool("select");
                          }}
                        >
                          <line x1={p1.x} y1={p1.y} x2={p1.x} y2={p1.y - 14} stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                          <line x1={p2.x} y1={p2.y} x2={p2.x} y2={p2.y - 14} stroke="#18181b" strokeWidth="3.5" strokeLinecap="round" />
                          <rect
                            x={cx - 30}
                            y={cy - 22}
                            width="60"
                            height="22"
                            rx="6"
                            fill="#18181b"
                            stroke={isSel ? "#f59e0b" : "#52525b"}
                            strokeWidth={isSel ? "2.5" : "1.5"}
                          />
                          <text
                            x={cx}
                            y={cy - 8}
                            textAnchor="middle"
                            fill={isSimulating ? "#34d399" : "#a1a1aa"}
                            fontSize="10"
                            fontWeight="900"
                            fontFamily="monospace"
                          >
                            +{comp.voltage ?? 9}V DC
                          </text>
                          <circle cx={p1.x} cy={p1.y} r="4.2" fill="#ef4444" stroke="#fff" strokeWidth="1" />
                          <circle cx={p2.x} cy={p2.y} r="4.2" fill="#18181b" stroke="#fff" strokeWidth="1" />
                        </g>
                      );
                    }

                    // RESISTOR (Dynamic 4-Band Color Code!)
                    if (comp.type === "resistor") {
                      const bands = resistanceTo4Bands(comp.resistance ?? 330);
                      const bodyLen = Math.min(56, Math.max(38, dist * 0.62));
                      return (
                        <g
                          key={comp.id}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(comp.id);
                            setTool("select");
                          }}
                        >
                          <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}>
                            {/* Leads */}
                            <line
                              x1={-dist / 2}
                              y1="0"
                              x2={dist / 2}
                              y2="0"
                              stroke="#71717a"
                              strokeWidth="3"
                            />
                            {/* Resistor Ceramic Body */}
                            <rect
                              x={-bodyLen / 2}
                              y="-9"
                              width={bodyLen}
                              height="18"
                              rx="6"
                              fill="#e3bd87"
                              stroke={isSel ? "#f59e0b" : "#92400e"}
                              strokeWidth={isSel ? "2.4" : "1.2"}
                            />
                            {/* 4 Color Bands */}
                            {[-0.3, -0.1, 0.1, 0.3].map((posRatio, bIdx) => (
                              <rect
                                key={bIdx}
                                x={posRatio * bodyLen - 2.3}
                                y="-8.2"
                                width="4.6"
                                height="16.4"
                                rx="1"
                                fill={COLOR_MAP[bands[bIdx]]?.hex || "#000"}
                              />
                            ))}
                          </g>
                          <circle cx={p1.x} cy={p1.y} r="3.5" fill="#71717a" />
                          <circle cx={p2.x} cy={p2.y} r="3.5" fill="#71717a" />
                        </g>
                      );
                    }

                    // LED (With live glow & burnt warning!)
                    if (comp.type === "led") {
                      const ledStyle = LED_HEX[comp.ledColor || "red"];
                      const evalState = simResult.ledStates[comp.id];
                      const glowing = Boolean(evalState && evalState.brightness > 0 && isSimulating);
                      const burnt = Boolean(evalState?.isBurnt && isSimulating);

                      return (
                        <g
                          key={comp.id}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(comp.id);
                            setTool("select");
                          }}
                        >
                          {/* Anode (+) & Cathode (-) leads */}
                          <line x1={p1.x} y1={p1.y} x2={cx} y2={cy} stroke="#ef4444" strokeWidth="2.5" />
                          <line x1={p2.x} y1={p2.y} x2={cx} y2={cy} stroke="#71717a" strokeWidth="2.5" />

                          {/* Glow Halo when ON */}
                          {glowing && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={16 + evalState.brightness * 14}
                              fill={ledStyle.glow}
                              opacity={0.45 + evalState.brightness * 0.4}
                            />
                          )}

                          {/* LED Dome */}
                          <circle
                            cx={cx}
                            cy={cy}
                            r="11.5"
                            fill={burnt ? "#27272a" : ledStyle.core}
                            fillOpacity={burnt ? 1 : glowing ? 1 : 0.45}
                            stroke={isSel ? "#f59e0b" : "#18181b"}
                            strokeWidth={isSel ? "2.5" : "1.5"}
                          />
                          {/* Specular highlight */}
                          {!burnt && (
                            <circle cx={cx - 3.5} cy={cy - 3.5} r="3" fill="rgba(255,255,255,0.65)" />
                          )}
                          {/* Burnt warning icon */}
                          {burnt && (
                            <text
                              x={cx}
                              y={cy + 4}
                              textAnchor="middle"
                              fill="#ef4444"
                              fontSize="13"
                              fontWeight="900"
                            >
                              !
                            </text>
                          )}
                          <circle cx={p1.x} cy={p1.y} r="3.6" fill="#ef4444" />
                          <circle cx={p2.x} cy={p2.y} r="3.6" fill="#71717a" />
                        </g>
                      );
                    }

                    // SWITCH (Click directly on board to toggle!)
                    if (comp.type === "switch") {
                      const closed = Boolean(comp.isClosed);
                      return (
                        <g
                          key={comp.id}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(comp.id);
                            setTool("select");
                            setComponents((prev) =>
                              prev.map((item) =>
                                item.id === comp.id
                                  ? { ...item, isClosed: !item.isClosed }
                                  : item
                              )
                            );
                          }}
                        >
                          <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}>
                            <line
                              x1={-dist / 2}
                              y1="0"
                              x2={dist / 2}
                              y2="0"
                              stroke="#71717a"
                              strokeWidth="3"
                            />
                            <rect
                              x="-20"
                              y="-11"
                              width="40"
                              height="22"
                              rx="5"
                              fill="#27272a"
                              stroke={isSel ? "#f59e0b" : "#52525b"}
                              strokeWidth={isSel ? "2.4" : "1.5"}
                            />
                            {/* Sliding knob */}
                            <rect
                              x={closed ? "2" : "-14"}
                              y="-7"
                              width="12"
                              height="14"
                              rx="3"
                              fill={closed ? "#10b981" : "#ef4444"}
                            />
                          </g>
                          <circle cx={p1.x} cy={p1.y} r="3.5" fill="#71717a" />
                          <circle cx={p2.x} cy={p2.y} r="3.5" fill="#71717a" />
                        </g>
                      );
                    }

                    return null;
                  })}

                  {/* Multimeter Red (+) & Black (−) Probes */}
                  {probeRedHole && (() => {
                    const pt = getHoleCoords(probeRedHole);
                    if (!pt) return null;
                    return (
                      <g pointerEvents="none">
                        <circle cx={pt.x} cy={pt.y} r="7" fill="rgba(239,68,68,0.25)" stroke="#ef4444" strokeWidth="2" />
                        <path d={`M ${pt.x} ${pt.y} L ${pt.x + 14} ${pt.y - 26} L ${pt.x + 18} ${pt.y - 24} L ${pt.x + 2} ${pt.y}`} fill="#dc2626" />
                        <circle cx={pt.x + 16} cy={pt.y - 25} r="6.5" fill="#dc2626" stroke="#fff" strokeWidth="1.2" />
                        <text x={pt.x + 16} y={pt.y - 22} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">+</text>
                      </g>
                    );
                  })()}

                  {probeBlackHole && (() => {
                    const pt = getHoleCoords(probeBlackHole);
                    if (!pt) return null;
                    return (
                      <g pointerEvents="none">
                        <circle cx={pt.x} cy={pt.y} r="7" fill="rgba(24,24,27,0.25)" stroke="#18181b" strokeWidth="2" />
                        <path d={`M ${pt.x} ${pt.y} L ${pt.x - 14} ${pt.y - 26} L ${pt.x - 18} ${pt.y - 24} L ${pt.x - 2} ${pt.y}`} fill="#18181b" />
                        <circle cx={pt.x - 16} cy={pt.y - 25} r="6.5" fill="#18181b" stroke="#fff" strokeWidth="1.2" />
                        <text x={pt.x - 16} y={pt.y - 22} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">−</text>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            </div>

            {/* Selected Component / Wire Inspector */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4 shadow-xs">
              {selectedComponent ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[11px] uppercase">
                        {selectedComponent.type}
                      </Badge>
                      <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {selectedComponent.type === "resistor"
                          ? `ตัวต้านทาน ${formatOhmsShort(selectedComponent.resistance ?? 330)}`
                          : selectedComponent.type === "led"
                          ? `หลอด LED สี${LED_HEX[selectedComponent.ledColor || "red"].label}`
                          : selectedComponent.type === "power"
                          ? `แหล่งจ่ายไฟ +${selectedComponent.voltage ?? 9}V DC`
                          : `สวิตช์ (${selectedComponent.isClosed ? "ON / ปิดวงจร" : "OFF / เปิดวงจร"})`}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500">
                        ({selectedComponent.pinA} ↔ {selectedComponent.pinB})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {selectedComponent.type !== "power" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={rotateSelectedComponent}
                          className="h-8 px-2.5 text-xs gap-1 cursor-pointer"
                        >
                          <RotateCw className="size-3.5" />
                          <span>หมุนแนว</span>
                        </Button>
                      )}
                      {(selectedComponent.type === "led" ||
                        selectedComponent.type === "power") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={flipSelectedPolarity}
                          className="h-8 px-2.5 text-xs cursor-pointer"
                        >
                          สลับขั้ว +/−
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={deleteSelected}
                        className="h-8 px-2.5 text-xs text-red-500 hover:bg-red-500/10 gap-1 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        <span>ลบ</span>
                      </Button>
                    </div>
                  </div>

                  {/* Resistor Value Picker */}
                  {selectedComponent.type === "resistor" && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-xs text-zinc-500 mr-1">เปลี่ยนค่า Ω:</span>
                      {RESISTOR_PRESETS.map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          onClick={() =>
                            updateSelectedComponent({ resistance: p.val })
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-all",
                            selectedComponent.resistance === p.val
                              ? "bg-amber-500 text-zinc-950 border-amber-500 font-bold"
                              : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-600 dark:text-zinc-300"
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Power Supply Voltage Picker */}
                  {selectedComponent.type === "power" && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-xs text-zinc-500 mr-1">ปรับแรงดัน:</span>
                      {VOLTAGE_PRESETS.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => updateSelectedComponent({ voltage: v })}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-all",
                            selectedComponent.voltage === v
                              ? "bg-emerald-500 text-zinc-950 border-emerald-500 font-bold"
                              : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-600 dark:text-zinc-300"
                          )}
                        >
                          {v}V
                        </button>
                      ))}
                    </div>
                  )}

                  {/* LED Color & Current Feedback */}
                  {selectedComponent.type === "led" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-zinc-500 mr-1">สี LED:</span>
                        {(Object.keys(LED_HEX) as LedColor[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => updateSelectedComponent({ ledColor: c })}
                            className={cn(
                              "px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer flex items-center gap-1.5",
                              selectedComponent.ledColor === c
                                ? "border-zinc-950 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-800 font-bold"
                                : "border-zinc-200 dark:border-zinc-800 text-zinc-500"
                            )}
                          >
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: LED_HEX[c].core }}
                            />
                            {LED_HEX[c].label}
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-mono">
                        กระแสไหลผ่าน:{" "}
                        <strong
                          className={
                            simResult.ledStates[selectedComponent.id]?.isBurnt
                              ? "text-red-500"
                              : "text-emerald-500"
                          }
                        >
                          {(
                            simResult.ledStates[selectedComponent.id]?.currentMa ??
                            0
                          ).toFixed(1)}{" "}
                          mA
                        </strong>
                        {simResult.ledStates[selectedComponent.id]?.isBurnt &&
                          " (กระแสเกิน 30mA — LED ขาด!)"}
                      </span>
                    </div>
                  )}

                  {/* Switch Toggle */}
                  {selectedComponent.type === "switch" && (
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateSelectedComponent({
                            isClosed: !selectedComponent.isClosed,
                          })
                        }
                        className="h-8 px-3 text-xs gap-1.5 cursor-pointer"
                      >
                        {selectedComponent.isClosed ? (
                          <>
                            <ToggleRight className="size-4 text-emerald-500" />
                            <span>ปิดวงจรอยู่ (คลิกเพื่อตัดไฟ)</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="size-4 text-red-500" />
                            <span>เปิดวงจรอยู่ (คลิกเพื่อจ่ายไฟ)</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              ) : selectedWire ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs sm:text-sm">
                    <span
                      className="size-3.5 rounded-full border border-white/40"
                      style={{ backgroundColor: selectedWire.color }}
                    />
                    <span className="font-bold">สายไฟจัมเปอร์</span>
                    <span className="font-mono text-zinc-500">
                      ({selectedWire.from} → {selectedWire.to})
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={deleteSelected}
                    className="h-8 px-2.5 text-xs text-red-500 hover:bg-red-500/10 gap-1 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    <span>ลบสายไฟ</span>
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    คลิกเลือกตัวต้านทาน, LED, สวิตช์, แหล่งจ่าย หรือสายไฟบน Breadboard เพื่อปรับค่าหรือลบ
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => loadPreset("blank")}
                    className="h-7 px-2.5 text-xs text-zinc-500 hover:text-red-500 gap-1 cursor-pointer"
                  >
                    <Unplug className="size-3.5" />
                    <span>ล้างบอร์ด</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Live Calibrated Multimeter PL-360 + Probe Inspector */}
          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <Gauge className="size-4 text-amber-500" />
                  <span>มัลติมิเตอร์วัดวงจรจริง (PL-360)</span>
                </span>
                <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                  {simResult.meterReading.formatted}
                </span>
              </div>

              <MultimeterPreview
                range={meterRange}
                pointerValue={simResult.meterReading.pointerValue}
              />

              {/* Meter Range Selector Pills */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                  เลือกย่านวัดบนมิเตอร์
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PLAYGROUND_RANGES.map((r) => {
                    const active = meterRange.name === r.name;
                    return (
                      <button
                        key={r.name}
                        type="button"
                        onClick={() => setMeterRange(r)}
                        className={cn(
                          "py-1.5 rounded-lg border text-[11px] font-mono font-bold transition-all cursor-pointer",
                          active
                            ? r.type === "OHM"
                              ? "bg-amber-500 text-zinc-950 border-amber-500"
                              : "bg-emerald-600 text-white border-emerald-600"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                        )}
                      >
                        {r.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Probe Coordinates & Warning */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between font-mono">
                  <span className="text-red-500 font-semibold">
                    สายแดง (+): {probeRedHole || "ยังไม่แตะ"}
                  </span>
                  <span className="text-zinc-500 font-semibold">
                    สายดำ (−): {probeBlackHole || "ยังไม่แตะ"}
                  </span>
                </div>
                {simResult.meterReading.warningText && (
                  <div className="flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-300 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                    <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-amber-500" />
                    <span>{simResult.meterReading.warningText}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
