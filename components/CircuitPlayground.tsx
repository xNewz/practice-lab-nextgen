"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Cpu,
  Flame,
  Gauge,
  MousePointer2,
  Play,
  RotateCw,
  Square,
  Tag,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Unplug,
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

// ─── Breadboard Geometry Helpers (2.5D Workbench Canvas: 1070 × 440) ────────
const TOP_ROWS = ["a", "b", "c", "d", "e"] as const;
const BOT_ROWS = ["f", "g", "h", "i", "j"] as const;
const COLS = Array.from({ length: 30 }, (_, i) => i + 1);
const BOARD_LEFT = 154;
const BOARD_WIDTH = 896;

function getHoleCoords(holeId: string): { x: number; y: number } | null {
  const xForCol = (col: number) => 196 + (col - 1) * 28;

  if (holeId.startsWith("TR+-")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 48 };
  }
  if (holeId.startsWith("TR--")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 70 };
  }
  if (holeId.startsWith("BR+-")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 342 };
  }
  if (holeId.startsWith("BR--")) {
    const col = parseInt(holeId.slice(4), 10);
    return { x: xForCol(col), y: 364 };
  }

  const parts = holeId.split("-");
  if (parts.length !== 3) return null;
  const [side, colStr, row] = parts;
  const col = parseInt(colStr, 10);
  if (isNaN(col) || col < 1 || col > 30) return null;

  if (side === "T") {
    const rIdx = TOP_ROWS.indexOf(row as (typeof TOP_ROWS)[number]);
    if (rIdx === -1) return null;
    return { x: xForCol(col), y: 112 + rIdx * 20 };
  }
  if (side === "B") {
    const rIdx = BOT_ROWS.indexOf(row as (typeof BOT_ROWS)[number]);
    if (rIdx === -1) return null;
    return { x: xForCol(col), y: 236 + rIdx * 20 };
  }
  return null;
}

const ROW_TRACKS: { y: number; makeId: (col: number) => string }[] = [
  { y: 48, makeId: (c) => `TR+-${c}` },
  { y: 70, makeId: (c) => `TR--${c}` },
  ...TOP_ROWS.map((r, i) => ({ y: 112 + i * 20, makeId: (c: number) => `T-${c}-${r}` })),
  ...BOT_ROWS.map((r, i) => ({ y: 236 + i * 20, makeId: (c: number) => `B-${c}-${r}` })),
  { y: 342, makeId: (c) => `BR+-${c}` },
  { y: 364, makeId: (c) => `BR--${c}` },
];

function findNearestHole(svgX: number, svgY: number): string {
  const col = Math.max(1, Math.min(30, Math.round((svgX - 196) / 28) + 1));
  let bestTrack = ROW_TRACKS[2];
  let bestDist = Infinity;
  for (const track of ROW_TRACKS) {
    const d = Math.abs(svgY - track.y);
    if (d < bestDist) {
      bestDist = d;
      bestTrack = track;
    }
  }
  return bestTrack.makeId(col);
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

function ToolModelThumb({ kind }: { kind: ToolMode }) {
  if (kind === "select") {
    return (
      <div className="w-8 h-6 rounded-md bg-zinc-900/10 dark:bg-zinc-800/80 flex items-center justify-center shrink-0">
        <MousePointer2 className="size-3.5" />
      </div>
    );
  }

  if (kind === "wire") {
    return (
      <svg viewBox="0 0 42 26" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="6" y1="22" x2="6" y2="17" stroke="#d4d4d8" strokeWidth="2" strokeLinecap="round" />
        <line x1="36" y1="22" x2="36" y2="17" stroke="#d4d4d8" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M 6 17 Q 21 1 36 17"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M 6 17 Q 21 1 36 17"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <rect x="3.5" y="14" width="5" height="4.5" rx="1" fill="#18181b" />
        <rect x="33.5" y="14" width="5" height="4.5" rx="1" fill="#18181b" />
      </svg>
    );
  }

  if (kind === "place-resistor") {
    return (
      <svg viewBox="0 0 44 26" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="3" y1="13" x2="41" y2="13" stroke="#a1a1aa" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M 10 7 C 14 5.5, 16 5.5, 18 7.5 L 26 7.5 C 28 5.5, 30 5.5, 34 7 C 36 9.5, 36 16.5, 34 19 C 30 20.5, 28 20.5, 26 18.5 L 18 18.5 C 16 20.5, 14 20.5, 10 19 C 8 16.5, 8 9.5, 10 7 Z"
          fill="#e2b377"
          stroke="#78350f"
          strokeWidth="0.9"
        />
        <rect x="12.5" y="6.8" width="3" height="12.4" fill="#ea580c" rx="0.5" />
        <rect x="17.5" y="7.4" width="3" height="11.2" fill="#ea580c" rx="0.5" />
        <rect x="22.5" y="7.4" width="3" height="11.2" fill="#78350f" rx="0.5" />
        <rect x="28.5" y="6.8" width="2.8" height="12.4" fill="#eab308" rx="0.5" />
      </svg>
    );
  }

  if (kind === "place-led") {
    return (
      <svg viewBox="0 0 34 28" className="w-8 h-6 shrink-0" aria-hidden="true">
        <line x1="13" y1="26" x2="13" y2="17" stroke="#d4d4d8" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="21" y1="24.5" x2="21" y2="17" stroke="#a1a1aa" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="17" cy="17.5" rx="8.5" ry="2.8" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
        <path
          d="M 10 17 L 10 9.5 A 7 8 0 0 1 24 9.5 L 24 17 Z"
          fill="#ef4444"
          fillOpacity="0.88"
          stroke="#7f1d1d"
          strokeWidth="0.8"
        />
        <path
          d="M 12.5 14 L 12.5 9.5 A 4.5 5 0 0 1 16 4.8"
          fill="none"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === "place-switch") {
    return (
      <svg viewBox="0 0 42 26" className="w-10 h-6 shrink-0" aria-hidden="true">
        <line x1="4" y1="13" x2="38" y2="13" stroke="#a1a1aa" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="8" y="5" width="26" height="16" rx="3" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="1" />
        <rect x="11.5" y="8.5" width="19" height="9" rx="1.8" fill="#18181b" />
        <rect x="20.5" y="6.5" width="9" height="13" rx="2" fill="#10b981" stroke="#fff" strokeWidth="0.6" />
        <line x1="25" y1="8.5" x2="25" y2="17.5" stroke="rgba(0,0,0,0.45)" strokeWidth="1.1" />
      </svg>
    );
  }

  if (kind === "place-power") {
    return (
      <svg viewBox="0 0 32 28" className="w-8 h-6 shrink-0" aria-hidden="true">
        <circle cx="12" cy="4.5" r="2.2" fill="#d4d4d8" stroke="#52525b" strokeWidth="0.8" />
        <circle cx="20" cy="4.5" r="2.2" fill="#d4d4d8" stroke="#52525b" strokeWidth="0.8" />
        <rect x="7" y="6" width="18" height="6.5" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="0.8" />
        <rect x="7" y="11" width="18" height="14.5" rx="2" fill="#18181b" stroke="#3f3f46" strokeWidth="0.8" />
        <text x="16" y="20.5" textAnchor="middle" fill="#34d399" fontSize="6.5" fontWeight="900" fontFamily="monospace">
          9V
        </text>
      </svg>
    );
  }

  // probe-red / probe-black
  const isRed = kind === "probe-red";
  return (
    <svg viewBox="0 0 32 26" className="w-8 h-6 shrink-0" aria-hidden="true">
      <line x1="6" y1="23" x2="13" y2="15" stroke="#d4d4d8" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M 11 14 L 22 3 L 26 7 L 15 18 Z"
        fill={isRed ? "#ef4444" : "#27272a"}
        stroke={isRed ? "#991b1b" : "#52525b"}
        strokeWidth="0.9"
      />
      <circle cx="24" cy="5" r="2.6" fill={isRed ? "#dc2626" : "#18181b"} stroke="#fff" strokeWidth="0.7" />
    </svg>
  );
}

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
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [activeDrag, setActiveDrag] = useState<{
    kind: string;
    targetId?: string;
    snapHoles: string[];
    dx?: number;
    dy?: number;
  } | null>(null);
  const [viewPan, setViewPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [viewZoom, setViewZoom] = useState<number>(1);
  const [batteryPositions, setBatteryPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  type DragSession =
    | {
        kind: "comp-body";
        compId: string;
        compType: PlacedComponent["type"];
        startClientX: number;
        startClientY: number;
        startSvgX: number;
        startSvgY: number;
        origAx: number;
        origAy: number;
        origBx: number;
        origBy: number;
        pendingA: string;
        pendingB: string;
        hasMoved: boolean;
      }
    | {
        kind: "wire-body";
        wireId: string;
        startClientX: number;
        startClientY: number;
        startSvgX: number;
        startSvgY: number;
        origAx: number;
        origAy: number;
        origBx: number;
        origBy: number;
        pendingFrom: string;
        pendingTo: string;
        hasMoved: boolean;
      }
    | {
        kind: "battery";
        compId: string;
        startClientX: number;
        startClientY: number;
        startSvgX: number;
        startSvgY: number;
        origBx: number;
        origBy: number;
        hasMoved: boolean;
      }
    | {
        kind: "canvas-pan";
        startClientX: number;
        startClientY: number;
        origPanX: number;
        origPanY: number;
        scaleX: number;
        scaleY: number;
        hasMoved: boolean;
      }
    | {
        kind: "comp-pin";
        compId: string;
        pinKey: "pinA" | "pinB";
        otherPinHole: string;
        startClientX: number;
        startClientY: number;
        hasMoved: boolean;
      }
    | {
        kind: "wire-end";
        wireId: string;
        endKey: "from" | "to";
        otherHole: string;
        startClientX: number;
        startClientY: number;
        hasMoved: boolean;
      }
    | {
        kind: "probe";
        probe: "red" | "black";
        startClientX: number;
        startClientY: number;
        hasMoved: boolean;
      };

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);

  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const mapped = pt.matrixTransform(ctm.inverse());
    return { x: mapped.x, y: mapped.y };
  }, []);

  useEffect(() => {
    if (!activeDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const s = dragRef.current;
      if (!s) return;
      const distMoved = Math.hypot(
        e.clientX - s.startClientX,
        e.clientY - s.startClientY
      );
      if (!s.hasMoved && distMoved < 4) return;
      s.hasMoved = true;

      if (s.kind === "canvas-pan") {
        const dx = (e.clientX - s.startClientX) * s.scaleX;
        const dy = (e.clientY - s.startClientY) * s.scaleY;
        setViewPan({
          x: Math.max(-420, Math.min(420, s.origPanX - dx)),
          y: Math.max(-260, Math.min(260, s.origPanY - dy)),
        });
        return;
      }

      const svgPt = clientToSvg(e.clientX, e.clientY);
      if (!svgPt) return;

      if (s.kind === "battery") {
        const dx = svgPt.x - s.startSvgX;
        const dy = svgPt.y - s.startSvgY;
        const nextX = Math.max(-220, Math.min(1020, s.origBx + dx));
        const nextY = Math.max(-120, Math.min(340, s.origBy + dy));
        setBatteryPositions((prev) => ({
          ...prev,
          [s.compId]: { x: nextX, y: nextY },
        }));
        setActiveDrag({ kind: "battery", targetId: s.compId, snapHoles: [] });
        setStatusNotice("กำลังย้ายตำแหน่งแบตเตอรี่ 9V อย่างอิสระ");
      } else if (s.kind === "comp-body") {
        const dx = svgPt.x - s.startSvgX;
        const dy = svgPt.y - s.startSvgY;
        const nextA = findNearestHole(s.origAx + dx, s.origAy + dy);
        const pA = getHoleCoords(nextA);
        if (pA) {
          const deltaX = pA.x - s.origAx;
          const deltaY = pA.y - s.origAy;
          const nextB = findNearestHole(s.origBx + deltaX, s.origBy + deltaY);
          if (nextA !== nextB) {
            s.pendingA = nextA;
            s.pendingB = nextB;
          }
        }
        setActiveDrag({
          kind: s.kind,
          targetId: s.compId,
          snapHoles: [s.pendingA, s.pendingB],
          dx,
          dy,
        });
        setStatusNotice(`ปล่อยเพื่อวางที่ ${s.pendingA} ↔ ${s.pendingB}`);
      } else if (s.kind === "wire-body") {
        const dx = svgPt.x - s.startSvgX;
        const dy = svgPt.y - s.startSvgY;
        const nextFrom = findNearestHole(s.origAx + dx, s.origAy + dy);
        const pA = getHoleCoords(nextFrom);
        if (pA) {
          const deltaX = pA.x - s.origAx;
          const deltaY = pA.y - s.origAy;
          const nextTo = findNearestHole(s.origBx + deltaX, s.origBy + deltaY);
          if (nextFrom !== nextTo) {
            s.pendingFrom = nextFrom;
            s.pendingTo = nextTo;
          }
        }
        setActiveDrag({
          kind: s.kind,
          targetId: s.wireId,
          snapHoles: [s.pendingFrom, s.pendingTo],
          dx,
          dy,
        });
        setStatusNotice(`ปล่อยเพื่อวางสายไฟที่ ${s.pendingFrom} ↔ ${s.pendingTo}`);
      } else if (s.kind === "comp-pin") {
        const nextHole = findNearestHole(svgPt.x, svgPt.y);
        if (nextHole === s.otherPinHole) return;
        setComponents((prev) =>
          prev.map((c) =>
            c.id === s.compId ? { ...c, [s.pinKey]: nextHole } : c
          )
        );
        setActiveDrag({
          kind: s.kind,
          targetId: s.compId,
          snapHoles: [nextHole],
        });
        setStatusNotice(`ย้ายขาอุปกรณ์ไปที่ ${nextHole}`);
      } else if (s.kind === "wire-end") {
        const nextHole = findNearestHole(svgPt.x, svgPt.y);
        if (nextHole === s.otherHole) return;
        setWires((prev) =>
          prev.map((w) =>
            w.id === s.wireId ? { ...w, [s.endKey]: nextHole } : w
          )
        );
        setActiveDrag({
          kind: s.kind,
          targetId: s.wireId,
          snapHoles: [nextHole],
        });
        setStatusNotice(`ย้ายปลายสายไฟไปที่ ${nextHole}`);
      } else if (s.kind === "probe") {
        const nextHole = findNearestHole(svgPt.x, svgPt.y);
        if (s.probe === "red") {
          setProbeRedHole(nextHole);
          setStatusNotice(`สายวัดสีแดง (+) ที่จุด ${nextHole}`);
        } else {
          setProbeBlackHole(nextHole);
          setStatusNotice(`สายวัดสีดำ (−) ที่จุด ${nextHole}`);
        }
        setActiveDrag({ kind: s.kind, snapHoles: [nextHole] });
      }
    };

    const handlePointerUp = () => {
      const s = dragRef.current;
      dragRef.current = null;
      setActiveDrag(null);
      if (!s) return;

      if (s.hasMoved && s.kind === "comp-body") {
        if (s.pendingA && s.pendingB && s.pendingA !== s.pendingB) {
          setComponents((prev) =>
            prev.map((c) =>
              c.id === s.compId
                ? { ...c, pinA: s.pendingA, pinB: s.pendingB }
                : c
            )
          );
          setStatusNotice(`วางอุปกรณ์ที่ ${s.pendingA} ↔ ${s.pendingB} แล้ว`);
        }
      } else if (s.hasMoved && s.kind === "wire-body") {
        if (s.pendingFrom && s.pendingTo && s.pendingFrom !== s.pendingTo) {
          setWires((prev) =>
            prev.map((w) =>
              w.id === s.wireId
                ? { ...w, from: s.pendingFrom, to: s.pendingTo }
                : w
            )
          );
          setStatusNotice(`วางสายไฟที่ ${s.pendingFrom} ↔ ${s.pendingTo} แล้ว`);
        }
      } else if (!s.hasMoved && s.kind === "comp-body" && s.compType === "switch") {
        setComponents((prev) =>
          prev.map((item) =>
            item.id === s.compId ? { ...item, isClosed: !item.isClosed } : item
          )
        );
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [activeDrag !== null, clientToSvg]);

  const startCompBodyDrag = (
    e: React.PointerEvent,
    comp: PlacedComponent
  ) => {
    e.stopPropagation();
    setSelectedId(comp.id);
    setTool("select");
    const p1 = getHoleCoords(comp.pinA);
    const p2 = getHoleCoords(comp.pinB);
    const svgPt = clientToSvg(e.clientX, e.clientY);
    if (!p1 || !p2 || !svgPt) return;

    dragRef.current = {
      kind: "comp-body",
      compId: comp.id,
      compType: comp.type,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startSvgX: svgPt.x,
      startSvgY: svgPt.y,
      origAx: p1.x,
      origAy: p1.y,
      origBx: p2.x,
      origBy: p2.y,
      pendingA: comp.pinA,
      pendingB: comp.pinB,
      hasMoved: false,
    };
    setActiveDrag({
      kind: "comp-body",
      targetId: comp.id,
      snapHoles: [comp.pinA, comp.pinB],
      dx: 0,
      dy: 0,
    });
  };

  const startBatteryDrag = (
    e: React.PointerEvent,
    comp: PlacedComponent,
    bx: number,
    by: number
  ) => {
    e.stopPropagation();
    setSelectedId(comp.id);
    setTool("select");
    const svgPt = clientToSvg(e.clientX, e.clientY);
    if (!svgPt) return;

    dragRef.current = {
      kind: "battery",
      compId: comp.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startSvgX: svgPt.x,
      startSvgY: svgPt.y,
      origBx: bx,
      origBy: by,
      hasMoved: false,
    };
    setActiveDrag({ kind: "battery", targetId: comp.id, snapHoles: [] });
  };

  const startWireBodyDrag = (e: React.PointerEvent, wire: JumperWire) => {
    e.stopPropagation();
    setSelectedId(wire.id);
    setTool("select");
    const p1 = getHoleCoords(wire.from);
    const p2 = getHoleCoords(wire.to);
    const svgPt = clientToSvg(e.clientX, e.clientY);
    if (!p1 || !p2 || !svgPt) return;

    dragRef.current = {
      kind: "wire-body",
      wireId: wire.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startSvgX: svgPt.x,
      startSvgY: svgPt.y,
      origAx: p1.x,
      origAy: p1.y,
      origBx: p2.x,
      origBy: p2.y,
      pendingFrom: wire.from,
      pendingTo: wire.to,
      hasMoved: false,
    };
    setActiveDrag({
      kind: "wire-body",
      targetId: wire.id,
      snapHoles: [wire.from, wire.to],
      dx: 0,
      dy: 0,
    });
  };

  const startCanvasPan = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const vbW = 1070 / viewZoom;
    const vbH = 440 / viewZoom;

    dragRef.current = {
      kind: "canvas-pan",
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: viewPan.x,
      origPanY: viewPan.y,
      scaleX: vbW / rect.width,
      scaleY: vbH / rect.height,
      hasMoved: false,
    };
    setActiveDrag({ kind: "canvas-pan", snapHoles: [] });
  };

  const startCompPinDrag = (
    e: React.PointerEvent,
    comp: PlacedComponent,
    pinKey: "pinA" | "pinB"
  ) => {
    e.stopPropagation();
    setSelectedId(comp.id);
    setTool("select");
    const otherPinHole = pinKey === "pinA" ? comp.pinB : comp.pinA;
    dragRef.current = {
      kind: "comp-pin",
      compId: comp.id,
      pinKey,
      otherPinHole,
      startClientX: e.clientX,
      startClientY: e.clientY,
      hasMoved: false,
    };
    setActiveDrag({ kind: "comp-pin", targetId: comp.id, snapHoles: [comp[pinKey]] });
  };

  const startWireDrag = (
    e: React.PointerEvent,
    wire: JumperWire,
    endKey: "from" | "to"
  ) => {
    e.stopPropagation();
    setSelectedId(wire.id);
    setTool("select");
    dragRef.current = {
      kind: "wire-end",
      wireId: wire.id,
      endKey,
      otherHole: endKey === "from" ? wire.to : wire.from,
      startClientX: e.clientX,
      startClientY: e.clientY,
      hasMoved: false,
    };
    setActiveDrag({ kind: "wire-end", targetId: wire.id, snapHoles: [wire[endKey]] });
  };

  const startProbeDrag = (e: React.PointerEvent, probe: "red" | "black") => {
    e.stopPropagation();
    setTool("select");
    const curHole = probe === "red" ? probeRedHole : probeBlackHole;
    dragRef.current = {
      kind: "probe",
      probe,
      startClientX: e.clientX,
      startClientY: e.clientY,
      hasMoved: false,
    };
    setActiveDrag({ kind: "probe", snapHoles: curHole ? [curHole] : [] });
  };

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

  const burntLeds = useMemo(
    () =>
      isSimulating
        ? components
            .filter((c) => c.type === "led" && simResult.ledStates[c.id]?.isBurnt)
            .map((c) => ({
              id: c.id,
              currentMa: simResult.ledStates[c.id].currentMa,
            }))
        : [],
    [components, simResult.ledStates, isSimulating]
  );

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

          {/* Interactive Visual Component Model Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80">
            {[
              { id: "select" as const, label: "เลือก / แก้ไข" },
              { id: "wire" as const, label: "สายจัมเปอร์" },
              { id: "place-resistor" as const, label: "ตัวต้านทาน" },
              { id: "place-led" as const, label: "หลอด LED" },
              { id: "place-switch" as const, label: "สวิตช์" },
              { id: "place-power" as const, label: "ถ่าน 9V DC" },
            ].map((btn) => {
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
                    "inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
                    active
                      ? "bg-amber-500 text-zinc-950 border-amber-500 font-bold shadow-xs"
                      : "bg-white dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  )}
                >
                  <ToolModelThumb kind={btn.id} />
                  <span>{btn.label}</span>
                </button>
              );
            })}

            <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 mx-1 hidden sm:block" />

            {/* Probe Placement Tools */}
            <button
              type="button"
              onClick={() => setTool("probe-red")}
              className={cn(
                "inline-flex items-center gap-1.5 pl-2 pr-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                tool === "probe-red"
                  ? "bg-red-600 text-white border-red-600 shadow-xs"
                  : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/20"
              )}
            >
              <ToolModelThumb kind="probe-red" />
              <span>สายแดง (+)</span>
            </button>
            <button
              type="button"
              onClick={() => setTool("probe-black")}
              className={cn(
                "inline-flex items-center gap-1.5 pl-2 pr-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                tool === "probe-black"
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-900 shadow-xs"
                  : "bg-zinc-200/70 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-700"
              )}
            >
              <ToolModelThumb kind="probe-black" />
              <span>สายดำ (−)</span>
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

        {burntLeds.length > 0 && !simResult.shortCircuitAlert && (
          <div className="rounded-xl border border-orange-500/50 bg-linear-to-r from-red-500/15 via-orange-500/15 to-amber-500/10 p-3.5 text-xs sm:text-sm text-red-700 dark:text-orange-200 flex items-center gap-2.5 font-semibold shadow-xs">
            <Flame className="size-5 shrink-0 text-orange-500 animate-pulse" />
            <span>
              หลอด LED ไหม้ / ขาด! กระแสไหล{" "}
              <strong className="font-mono text-red-600 dark:text-red-300">
                {burntLeds[0].currentMa.toFixed(1)} mA
              </strong>{" "}
              (เกินพิกัดสูงสุด 30 mA) — เพิ่มค่าตัวต้านทานอนุกรม (เช่น 220Ω–470Ω) หรือปรับแรงดันลง
            </span>
          </div>
        )}

        {statusNotice && !simResult.shortCircuitAlert && burntLeds.length === 0 && (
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
            {/* Active Tool Hint & 2.5D View Controls */}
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
                  : "ลากตัวอุปกรณ์ ขาอุปกรณ์ ปลายสายไฟ หรือหัวโพรบมิเตอร์เพื่อย้ายตำแหน่งได้ทันที · คลิกสวิตช์เพื่อเปิด/ปิด"}
              </span>
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowLabels((l) => !l)}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer",
                    showLabels
                      ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100"
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                  )}
                >
                  <Tag className="size-3" />
                  <span>ป้ายชื่อ</span>
                </button>
                <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300 pl-1">
                  I = {simResult.totalCurrentMa.toFixed(1)} mA
                </span>
              </div>
            </div>

            {/* Free-Pan & Zoom Interactive Workbench */}
            <div className="relative rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[radial-gradient(ellipse_at_top,#e5e7eb_0%,#d4d4d8_100%)] dark:bg-[radial-gradient(ellipse_at_top,#1e293b_0%,#09090b_100%)] p-2 sm:p-4 shadow-inner overflow-hidden">
              {/* Floating Pan & Zoom Controls */}
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-xl border border-zinc-300/80 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md px-1.5 py-1 shadow-md text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() =>
                    setViewZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)))
                  }
                  className="px-2 py-0.5 rounded-lg hover:bg-zinc-200/80 dark:hover:bg-zinc-800 font-bold cursor-pointer"
                  title="ซูมออก"
                >
                  −
                </button>
                <span className="px-1.5 text-zinc-600 dark:text-zinc-300 min-w-[42px] text-center">
                  {Math.round(viewZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setViewZoom((z) => Math.min(2.0, +(z + 0.15).toFixed(2)))
                  }
                  className="px-2 py-0.5 rounded-lg hover:bg-zinc-200/80 dark:hover:bg-zinc-800 font-bold cursor-pointer"
                  title="ซูมเข้า"
                >
                  +
                </button>
                {(viewZoom !== 1 || viewPan.x !== 0 || viewPan.y !== 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewZoom(1);
                      setViewPan({ x: 0, y: 0 });
                    }}
                    className="ml-0.5 px-2 py-0.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-[10px] font-sans font-semibold cursor-pointer"
                  >
                    รีเซ็ต
                  </button>
                )}
              </div>

              <svg
                ref={svgRef}
                viewBox={`${viewPan.x + (1070 - 1070 / viewZoom) / 2} ${viewPan.y + (440 - 440 / viewZoom) / 2} ${1070 / viewZoom} ${440 / viewZoom}`}
                className={`w-full h-[360px] sm:h-[440px] lg:h-[470px] select-none overflow-visible touch-none ${
                  activeDrag?.kind === "canvas-pan"
                    ? "cursor-grabbing"
                    : "cursor-grab"
                }`}
                onPointerDown={startCanvasPan}
                xmlns="http://www.w3.org/2000/svg"
              >
                  <defs>
                    {/* Workbench & Component Shadows */}
                    <filter id="boardShadow" x="-5%" y="-5%" width="110%" height="125%">
                      <feDropShadow dx="0" dy="16" stdDeviation="12" floodColor="#000000" floodOpacity="0.42" />
                    </filter>
                    <filter id="compShadow" x="-25%" y="-25%" width="150%" height="175%">
                      <feDropShadow dx="1.5" dy="4.5" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.34" />
                    </filter>
                    <filter id="ledBloom" x="-80%" y="-80%" width="260%" height="260%">
                      <feGaussianBlur stdDeviation="8" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    {/* 3D Breadboard Surface & Trench */}
                    <linearGradient id="boardSurfaceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fcfaf4" />
                      <stop offset="65%" stopColor="#f4f0e6" />
                      <stop offset="100%" stopColor="#e8e3d5" />
                    </linearGradient>
                    <linearGradient id="boardFrontWallGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#cfc9b9" />
                      <stop offset="60%" stopColor="#b5ae9c" />
                      <stop offset="100%" stopColor="#948d7b" />
                    </linearGradient>
                    <linearGradient id="dipTrenchGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#aaa393" />
                      <stop offset="28%" stopColor="#d8d3c4" />
                      <stop offset="78%" stopColor="#e9e5d8" />
                      <stop offset="100%" stopColor="#faf7ef" />
                    </linearGradient>

                    {/* 3D Resistor Ceramic Body */}
                    <linearGradient id="resCeramicGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#c79558" />
                      <stop offset="22%" stopColor="#f5d9b2" />
                      <stop offset="38%" stopColor="#ffeccf" />
                      <stop offset="68%" stopColor="#d9a568" />
                      <stop offset="100%" stopColor="#8d5c2a" />
                    </linearGradient>
                    <linearGradient id="resBandHighlight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(0,0,0,0.18)" />
                      <stop offset="28%" stopColor="rgba(255,255,255,0.34)" />
                      <stop offset="62%" stopColor="rgba(0,0,0,0)" />
                      <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
                    </linearGradient>

                    {/* Chrome Metallic Leads & Steel Casing */}
                    <linearGradient id="metalLeadGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#71717a" />
                      <stop offset="35%" stopColor="#f4f4f5" />
                      <stop offset="70%" stopColor="#a1a1aa" />
                      <stop offset="100%" stopColor="#3f3f46" />
                    </linearGradient>
                    <linearGradient id="steelCasingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#e4e4e7" />
                      <stop offset="45%" stopColor="#a1a1aa" />
                      <stop offset="100%" stopColor="#71717a" />
                    </linearGradient>

                    {/* 3D 9V Battery Materials */}
                    <linearGradient id="batteryBlackGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#18181b" />
                      <stop offset="30%" stopColor="#3f3f46" />
                      <stop offset="75%" stopColor="#18181b" />
                      <stop offset="100%" stopColor="#09090b" />
                    </linearGradient>
                    <linearGradient id="batteryCopperGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#b45309" />
                      <stop offset="32%" stopColor="#fbbf24" />
                      <stop offset="68%" stopColor="#d97706" />
                      <stop offset="100%" stopColor="#78350f" />
                    </linearGradient>

                    {/* Probe Handles */}
                    <linearGradient id="probeRedGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#991b1b" />
                      <stop offset="35%" stopColor="#f87171" />
                      <stop offset="100%" stopColor="#b91c1c" />
                    </linearGradient>
                    <linearGradient id="probeBlackGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#09090b" />
                      <stop offset="35%" stopColor="#52525b" />
                      <stop offset="100%" stopColor="#18181b" />
                    </linearGradient>
                  </defs>

                  {/* ─── Subtle Lab Mat Grid Pattern around Board ─── */}
                  <g opacity="0.16" pointerEvents="none">
                    {Array.from({ length: 22 }, (_, i) => (
                      <line
                        key={`gx-${i}`}
                        x1={i * 50}
                        y1="0"
                        x2={i * 50}
                        y2="440"
                        stroke="#71717a"
                        strokeWidth="0.6"
                      />
                    ))}
                    {Array.from({ length: 9 }, (_, i) => (
                      <line
                        key={`gy-${i}`}
                        x1="0"
                        y1={i * 50}
                        x2="1070"
                        y2={i * 50}
                        stroke="#71717a"
                        strokeWidth="0.6"
                      />
                    ))}
                  </g>

                  {/* ─── 2.5D Molded Breadboard Chassis (With 3D Front Skirt Thickness) ─── */}
                  <g filter="url(#boardShadow)">
                    {/* Extruded 3D Front Plastic Edge */}
                    <rect
                      x={BOARD_LEFT}
                      y="38"
                      width={BOARD_WIDTH}
                      height="366"
                      rx="16"
                      fill="url(#boardFrontWallGrad)"
                      stroke="#8a8474"
                      strokeWidth="1.5"
                    />
                    {/* Top Molded Breadboard Face */}
                    <rect
                      x={BOARD_LEFT}
                      y="24"
                      width={BOARD_WIDTH}
                      height="364"
                      rx="15"
                      fill="url(#boardSurfaceGrad)"
                      stroke="#d5d0c3"
                      strokeWidth="1.5"
                    />
                  </g>

                  {/* Inner Plastic Rim Highlight */}
                  <rect
                    x={BOARD_LEFT + 2}
                    y="26"
                    width={BOARD_WIDTH - 4}
                    height="360"
                    rx="13"
                    fill="none"
                    stroke="rgba(255,255,255,0.8)"
                    strokeWidth="1.2"
                    pointerEvents="none"
                  />

                  {/* Interlocking Breadboard Side Notch Tabs (MB-102 Detail) */}
                  {[125, 290].map((ny) => (
                    <rect
                      key={`lnotch-${ny}`}
                      x={BOARD_LEFT - 5}
                      y={ny}
                      width="7"
                      height="24"
                      rx="2"
                      fill="#e4dfd1"
                      stroke="#b5ae9c"
                      strokeWidth="1"
                    />
                  ))}
                  {[125, 290].map((ny) => (
                    <rect
                      key={`rnotch-${ny}`}
                      x={BOARD_LEFT + BOARD_WIDTH - 2}
                      y={ny}
                      width="7"
                      height="24"
                      rx="2"
                      fill="#e4dfd1"
                      stroke="#b5ae9c"
                      strokeWidth="1"
                    />
                  ))}

                  {/* Center DIP Gap Groove (3D Recessed Trench) */}
                  <rect
                    x={BOARD_LEFT + 12}
                    y="202"
                    width={BOARD_WIDTH - 24}
                    height="20"
                    rx="4"
                    fill="url(#dipTrenchGrad)"
                    stroke="#c2bca9"
                    strokeWidth="1"
                  />

                  {/* Power Rail Lines (+ Red, - Blue) */}
                  <line x1="182" y1="37" x2="1024" y2="37" stroke="#ef4444" strokeWidth="2.2" opacity="0.88" />
                  <line x1="182" y1="81" x2="1024" y2="81" stroke="#3b82f6" strokeWidth="2.2" opacity="0.88" />
                  <line x1="182" y1="331" x2="1024" y2="331" stroke="#ef4444" strokeWidth="2.2" opacity="0.88" />
                  <line x1="182" y1="375" x2="1024" y2="375" stroke="#3b82f6" strokeWidth="2.2" opacity="0.88" />

                  <text x="167" y="52" fill="#ef4444" fontSize="13" fontWeight="900" fontFamily="monospace">+</text>
                  <text x="167" y="74" fill="#3b82f6" fontSize="14" fontWeight="900" fontFamily="monospace">−</text>
                  <text x="167" y="346" fill="#ef4444" fontSize="13" fontWeight="900" fontFamily="monospace">+</text>
                  <text x="167" y="368" fill="#3b82f6" fontSize="14" fontWeight="900" fontFamily="monospace">−</text>

                  {/* Row Labels */}
                  {TOP_ROWS.map((r, i) => (
                    <text
                      key={`tr-${r}`}
                      x="170"
                      y={116 + i * 20}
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
                      x="170"
                      y={240 + i * 20}
                      fill="#71717a"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {r}
                    </text>
                  ))}

                  {/* Column Numbers (1..30) */}
                  {COLS.map((c) => (
                    <g key={`col-${c}`}>
                      <text
                        x={196 + (c - 1) * 28}
                        y="97"
                        textAnchor="middle"
                        fill={c === 1 || c % 5 === 0 ? "#3f3f46" : "#a1a1aa"}
                        fontSize="9"
                        fontWeight={c === 1 || c % 5 === 0 ? "800" : "600"}
                        fontFamily="monospace"
                      >
                        {c}
                      </text>
                      <text
                        x={196 + (c - 1) * 28}
                        y="328"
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

                  {/* Breadboard Sunken 3D Holes + Conductive Bus Highlight */}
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
                            r="8"
                            fill="rgba(16, 185, 129, 0.22)"
                            stroke="#10b981"
                            strokeWidth="1.5"
                          />
                        )}
                        {isWireOrigin && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="9"
                            fill="rgba(245, 158, 11, 0.25)"
                            stroke="#f59e0b"
                            strokeWidth="2"
                          />
                        )}
                        {/* Chamfered outer plastic bezel */}
                        <rect
                          x={pt.x - 4.4}
                          y={pt.y - 4.4}
                          width="8.8"
                          height="8.8"
                          rx="1.8"
                          fill="#d6d0c0"
                        />
                        {/* Deep sunken contact cavity */}
                        <rect
                          x={pt.x - 3.4}
                          y={pt.y - 3.4}
                          width="6.8"
                          height="6.8"
                          rx="1.2"
                          fill="#18181b"
                        />
                        {/* Subtle bronze clip glint inside hole */}
                        <rect
                          x={pt.x - 1.8}
                          y={pt.y + 1}
                          width="3.6"
                          height="1.2"
                          rx="0.5"
                          fill="#78716c"
                          opacity="0.7"
                        />
                        {/* Larger touch/click hit area */}
                        <circle cx={pt.x} cy={pt.y} r="10.5" fill="transparent" />
                      </g>
                    );
                  })}

                  <g pointerEvents={tool === "select" ? "auto" : "none"}>
                  {/* 3D Arched Jumper Wires (With Board Cast Shadow + Tubular Specular Shine) */}
                  {wires.map((w) => {
                    const p1 = getHoleCoords(w.from);
                    const p2 = getHoleCoords(w.to);
                    if (!p1 || !p2) return null;
                    const mx = (p1.x + p2.x) / 2;
                    const arch = Math.min(54, Math.max(22, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.24));
                    const my = Math.min(p1.y, p2.y) - arch;
                    const wirePath = `M ${p1.x} ${p1.y - 3} Q ${mx} ${my} ${p2.x} ${p2.y - 3}`;
                    const shadowPath = `M ${p1.x} ${p1.y + 3} Q ${mx + 3} ${my + 16} ${p2.x} ${p2.y + 3}`;
                    const isSel = selectedId === w.id;
                    const isWireDragging =
                      activeDrag?.kind === "wire-body" &&
                      activeDrag.targetId === w.id;
                    const wireTransform = isWireDragging
                      ? `translate(${activeDrag.dx || 0}, ${activeDrag.dy || 0})`
                      : undefined;

                    return (
                      <g
                        key={w.id}
                        transform={wireTransform}
                        className="cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => startWireBodyDrag(e, w)}
                      >
                        {/* Ground shadow on breadboard */}
                        <path
                          d={shadowPath}
                          fill="none"
                          stroke="rgba(0,0,0,0.22)"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                        {/* Selection glow outline */}
                        {isSel && (
                          <path
                            d={wirePath}
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="8.5"
                            strokeLinecap="round"
                            opacity="0.85"
                          />
                        )}
                        {/* Insulated cable body */}
                        <path
                          d={wirePath}
                          fill="none"
                          stroke={w.color}
                          strokeWidth="5"
                          strokeLinecap="round"
                        />
                        {/* 3D Cylindrical white highlight ridge */}
                        <path
                          d={wirePath}
                          fill="none"
                          stroke="rgba(255,255,255,0.38)"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                        {/* DuPont insulation boots + metallic tinned pins entering sockets (Draggable endpoints!) */}
                        <line x1={p1.x} y1={p1.y} x2={p1.x} y2={p1.y - 4} stroke="#d4d4d8" strokeWidth="2.4" strokeLinecap="round" />
                        <line x1={p2.x} y1={p2.y} x2={p2.x} y2={p2.y - 4} stroke="#d4d4d8" strokeWidth="2.4" strokeLinecap="round" />
                        <circle
                          cx={p1.x}
                          cy={p1.y - 4}
                          r={isSel ? 6 : 4}
                          fill={w.color}
                          stroke={isSel ? "#f59e0b" : "#fff"}
                          strokeWidth={isSel ? "2" : "1"}
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={(e) => startWireDrag(e, w, "from")}
                        />
                        <circle
                          cx={p2.x}
                          cy={p2.y - 4}
                          r={isSel ? 6 : 4}
                          fill={w.color}
                          stroke={isSel ? "#f59e0b" : "#fff"}
                          strokeWidth={isSel ? "2" : "1"}
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={(e) => startWireDrag(e, w, "to")}
                        />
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
                        strokeWidth="3.5"
                        strokeDasharray="6 4"
                        pointerEvents="none"
                      />
                    );
                  })()}

                  {/* Placed 2.5D Realistic Electronic Components */}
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
                    const isCompDragging =
                      activeDrag?.kind === "comp-body" &&
                      activeDrag.targetId === comp.id;
                    const compDragTransform = isCompDragging
                      ? `translate(${activeDrag.dx || 0}, ${activeDrag.dy || 0})`
                      : undefined;

                    // 1. 3D 9V BATTERY / EXTERNAL DC POWER SUPPLY (Freely Draggable Anywhere!)
                    if (comp.type === "power") {
                      const customPos = batteryPositions[comp.id];
                      const parsedA = parseHoleId(comp.pinA);
                      const useLeftDock =
                        Boolean(customPos) ||
                        (parsedA.kind === "rail"
                          ? parsedA.col <= 8
                          : parsedA.col <= 6);

                      if (useLeftDock) {
                        const bx = customPos?.x ?? 18;
                        const by = customPos?.y ?? 92;
                        const wireArchY = Math.min(by - 28, p1.y - 36);
                        return (
                          <g
                            key={comp.id}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) =>
                              startBatteryDrag(e, comp, bx, by)
                            }
                          >
                            {/* Arched Red (+) & Black (−) Battery Snap Wires */}
                            <path
                              d={`M ${bx + 36} ${by + 18} C ${bx + 36} ${wireArchY + 2}, ${p1.x - 24} ${wireArchY}, ${p1.x} ${p1.y - 3}`}
                              fill="none"
                              stroke="rgba(0,0,0,0.22)"
                              strokeWidth="5.5"
                              strokeLinecap="round"
                            />
                            <path
                              d={`M ${bx + 36} ${by + 16} C ${bx + 36} ${wireArchY}, ${p1.x - 24} ${wireArchY - 2}, ${p1.x} ${p1.y - 3}`}
                              fill="none"
                              stroke="#ef4444"
                              strokeWidth="4.2"
                              strokeLinecap="round"
                            />
                            <path
                              d={`M ${bx + 76} ${by + 18} C ${bx + 90} ${wireArchY + 10}, ${p2.x - 26} ${wireArchY + 10}, ${p2.x} ${p2.y - 3}`}
                              fill="none"
                              stroke="rgba(0,0,0,0.22)"
                              strokeWidth="5.5"
                              strokeLinecap="round"
                            />
                            <path
                              d={`M ${bx + 76} ${by + 16} C ${bx + 90} ${wireArchY + 8}, ${p2.x - 26} ${wireArchY + 8}, ${p2.x} ${p2.y - 3}`}
                              fill="none"
                              stroke="#18181b"
                              strokeWidth="4.2"
                              strokeLinecap="round"
                            />

                            {/* 3D Standing 9V Battery Housing */}
                            <g filter="url(#compShadow)">
                              {/* Right 3D Side Bevel Face */}
                              <rect
                                x={bx + 96}
                                y={by + 28}
                                width="12"
                                height="224"
                                rx="4"
                                fill="#09090b"
                              />
                              {/* Copper Top Collar */}
                              <rect
                                x={bx}
                                y={by + 20}
                                width="102"
                                height="56"
                                rx="8"
                                fill="url(#batteryCopperGrad)"
                                stroke={isSel ? "#f59e0b" : "#78350f"}
                                strokeWidth={isSel ? "2.6" : "1.2"}
                              />
                              {/* Matte Black Lower Body */}
                              <rect
                                x={bx}
                                y={by + 70}
                                width="102"
                                height="184"
                                rx="8"
                                fill="url(#batteryBlackGrad)"
                                stroke={isSel ? "#f59e0b" : "#27272a"}
                                strokeWidth={isSel ? "2.6" : "1.2"}
                              />
                              {/* Top Snap Header Plate */}
                              <rect
                                x={bx + 10}
                                y={by + 12}
                                width="82"
                                height="12"
                                rx="4"
                                fill="#27272a"
                              />
                              {/* Positive (+) Male Snap & Negative (−) Female Snap */}
                              <circle cx={bx + 34} cy={by + 14} r="9" fill="url(#metalLeadGrad)" stroke="#52525b" strokeWidth="1" />
                              <circle cx={bx + 34} cy={by + 14} r="4.5" fill="#dc2626" />
                              <polygon
                                points={`${bx + 74},${by + 5} ${bx + 83},${by + 10} ${bx + 83},${by + 19} ${bx + 74},${by + 24} ${bx + 65},${by + 19} ${bx + 65},${by + 10}`}
                                fill="url(#metalLeadGrad)"
                                stroke="#52525b"
                                strokeWidth="1"
                              />
                              {/* Polarity Icons on Copper Top */}
                              <text x={bx + 24} y={by + 52} fill="#fff" fontSize="15" fontWeight="900" fontFamily="monospace">+</text>
                              <text x={bx + 70} y={by + 52} fill="#18181b" fontSize="16" fontWeight="900" fontFamily="monospace">−</text>

                              {/* Battery Voltage Badge */}
                              <rect
                                x={bx + 12}
                                y={by + 112}
                                width="78"
                                height="62"
                                rx="7"
                                fill="#09090b"
                                stroke="#3f3f46"
                                strokeWidth="1.2"
                              />
                              <text
                                x={bx + 51}
                                y={by + 139}
                                textAnchor="middle"
                                fill={isSimulating ? "#34d399" : "#a1a1aa"}
                                fontSize="20"
                                fontWeight="900"
                                fontFamily="monospace"
                              >
                                {comp.voltage ?? 9}V
                              </text>
                              <text
                                x={bx + 51}
                                y={by + 158}
                                textAnchor="middle"
                                fill="#d4d4d8"
                                fontSize="9.5"
                                fontWeight="700"
                                fontFamily="monospace"
                              >
                                DC SUPPLY
                              </text>

                              {/* Active Power LED */}
                              <circle
                                cx={bx + 51}
                                cy={by + 206}
                                r="5"
                                fill={isSimulating ? "#10b981" : "#52525b"}
                              />
                              <text
                                x={bx + 51}
                                y={by + 226}
                                textAnchor="middle"
                                fill="#a1a1aa"
                                fontSize="8.5"
                                fontWeight="700"
                                fontFamily="monospace"
                              >
                                {isSimulating ? "POWER ON" : "STANDBY"}
                              </text>
                            </g>

                            {/* Socket Pins (Draggable) */}
                            <circle
                              cx={p1.x}
                              cy={p1.y - 3}
                              r={isSel ? 6 : 4.5}
                              fill="#ef4444"
                              stroke={isSel ? "#f59e0b" : "#fff"}
                              strokeWidth={isSel ? "2" : "1.1"}
                              className="cursor-grab active:cursor-grabbing"
                              onPointerDown={(e) => startCompPinDrag(e, comp, "pinA")}
                            />
                            <circle
                              cx={p2.x}
                              cy={p2.y - 3}
                              r={isSel ? 6 : 4.5}
                              fill="#18181b"
                              stroke={isSel ? "#f59e0b" : "#fff"}
                              strokeWidth={isSel ? "2" : "1.1"}
                              className="cursor-grab active:cursor-grabbing"
                              onPointerDown={(e) => startCompPinDrag(e, comp, "pinB")}
                            />
                          </g>
                        );
                      }

                      // Fallback 3D Compact Floating Power Pod placed above holes so sockets stay visible
                      const podY = Math.max(36, Math.min(p1.y, p2.y) - 42);
                      return (
                        <g
                          key={comp.id}
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={(e) => startCompBodyDrag(e, comp)}
                        >
                          <path
                            d={`M ${p1.x} ${p1.y} Q ${p1.x} ${podY + 14} ${cx - 18} ${podY + 10}`}
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="3.6"
                            strokeLinecap="round"
                          />
                          <path
                            d={`M ${p2.x} ${p2.y} Q ${p2.x} ${podY + 14} ${cx + 18} ${podY + 10}`}
                            fill="none"
                            stroke="#18181b"
                            strokeWidth="3.6"
                            strokeLinecap="round"
                          />
                          <g filter="url(#compShadow)">
                            <rect
                              x={cx - 38}
                              y={podY - 14}
                              width="76"
                              height="28"
                              rx="7"
                              fill="url(#batteryBlackGrad)"
                              stroke={isSel ? "#f59e0b" : "#d97706"}
                              strokeWidth={isSel ? "2.4" : "1.5"}
                            />
                            <rect x={cx - 38} y={podY - 14} width="14" height="28" rx="5" fill="url(#batteryCopperGrad)" />
                            <text
                              x={cx + 6}
                              y={podY + 4}
                              textAnchor="middle"
                              fill={isSimulating ? "#34d399" : "#a1a1aa"}
                              fontSize="11"
                              fontWeight="900"
                              fontFamily="monospace"
                            >
                              +{comp.voltage ?? 9}V DC
                            </text>
                          </g>
                          <circle
                            cx={p1.x}
                            cy={p1.y}
                            r={isSel ? 6 : 4.2}
                            fill="#ef4444"
                            stroke={isSel ? "#f59e0b" : "#fff"}
                            strokeWidth={isSel ? "2" : "1"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinA")}
                          />
                          <circle
                            cx={p2.x}
                            cy={p2.y}
                            r={isSel ? 6 : 4.2}
                            fill="#18181b"
                            stroke={isSel ? "#f59e0b" : "#fff"}
                            strokeWidth={isSel ? "2" : "1"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinB")}
                          />
                        </g>
                      );
                    }

                    // 2. 3D CERAMIC PEANUT RESISTOR (Dynamic 4-Band Color Code + Cylindrical Specular!)
                    if (comp.type === "resistor") {
                      const bands = resistanceTo4Bands(comp.resistance ?? 330);
                      const bodyLen = Math.min(62, Math.max(46, dist * 0.64));
                      const hb = bodyLen / 2;
                      const peanutPath = `
                        M ${-hb} -9.5
                        C ${-hb + 9} -11.5, ${-hb * 0.45} -11.5, ${-hb * 0.3} -8.5
                        L ${hb * 0.3} -8.5
                        C ${hb * 0.45} -11.5, ${hb - 9} -11.5, ${hb} -9.5
                        C ${hb + 3.5} -6, ${hb + 3.5} 6, ${hb} 9.5
                        C ${hb - 9} 11.5, ${hb * 0.45} 11.5, ${hb * 0.3} 8.5
                        L ${-hb * 0.3} 8.5
                        C ${-hb * 0.45} 11.5, ${-hb + 9} 11.5, ${-hb} 9.5
                        C ${-hb - 3.5} 6, ${-hb - 3.5} -6, ${-hb} -9.5 Z
                      `;
                      const clipId = `res-clip-${comp.id}`;

                      return (
                        <g
                          key={comp.id}
                          transform={compDragTransform}
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={(e) => startCompBodyDrag(e, comp)}
                        >
                          <defs>
                            <clipPath id={clipId}>
                              <path d={peanutPath} />
                            </clipPath>
                          </defs>

                          {/* Bent 3D Chrome Leads descending into holes */}
                          <path
                            d={`M ${p1.x} ${p1.y} L ${p1.x} ${p1.y - 7} L ${p2.x} ${p2.y - 7} L ${p2.x} ${p2.y}`}
                            fill="none"
                            stroke="rgba(0,0,0,0.22)"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="translate(1, 3)"
                          />
                          <path
                            d={`M ${p1.x} ${p1.y} L ${p1.x} ${p1.y - 7} L ${p2.x} ${p2.y - 7} L ${p2.x} ${p2.y}`}
                            fill="none"
                            stroke="url(#metalLeadGrad)"
                            strokeWidth="3.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />

                          {/* Peanut Ceramic Body Floating Above Board */}
                          <g
                            transform={`translate(${cx}, ${cy - 7}) rotate(${angleDeg})`}
                            filter="url(#compShadow)"
                          >
                            <path
                              d={peanutPath}
                              fill="url(#resCeramicGrad)"
                              stroke={isSel ? "#f59e0b" : "#78350f"}
                              strokeWidth={isSel ? "2.4" : "1.1"}
                            />
                            {/* 4 Color Bands clipped cleanly to 3D ceramic silhouette */}
                            <g clipPath={`url(#${clipId})`}>
                              {[-0.31, -0.11, 0.09, 0.31].map((posRatio, bIdx) => (
                                <rect
                                  key={bIdx}
                                  x={posRatio * bodyLen - 2.6}
                                  y="-13"
                                  width="5.2"
                                  height="26"
                                  fill={COLOR_MAP[bands[bIdx]]?.hex || "#000"}
                                />
                              ))}
                              {/* Cylindrical Specular + Shadow Overlay over the bands */}
                              <path d={peanutPath} fill="url(#resBandHighlight)" />
                            </g>
                          </g>

                          {/* Metallic socket contact rings (Draggable resistor legs!) */}
                          <circle
                            cx={p1.x}
                            cy={p1.y}
                            r={isSel ? 6 : 4}
                            fill="#d4d4d8"
                            stroke={isSel ? "#f59e0b" : "#3f3f46"}
                            strokeWidth={isSel ? "2" : "1"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinA")}
                          />
                          <circle
                            cx={p2.x}
                            cy={p2.y}
                            r={isSel ? 6 : 4}
                            fill="#d4d4d8"
                            stroke={isSel ? "#f59e0b" : "#3f3f46"}
                            strokeWidth={isSel ? "2" : "1"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinB")}
                          />

                          {/* Floating Crisp Label Tag */}
                          {(showLabels || isSel) && (
                            <g transform={`translate(${cx}, ${cy - 26})`} pointerEvents="none">
                              <rect
                                x="-24"
                                y="-9"
                                width="48"
                                height="15"
                                rx="4"
                                fill={isSel ? "#f59e0b" : "rgba(24,24,27,0.86)"}
                              />
                              <text
                                x="0"
                                y="1.5"
                                textAnchor="middle"
                                fill={isSel ? "#09090b" : "#fef3c7"}
                                fontSize="8.5"
                                fontWeight="800"
                                fontFamily="monospace"
                              >
                                {formatOhmsShort(comp.resistance ?? 330)}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    }

                    // 3. 3D UPRIGHT BULLET-DOME LED (With Internal Anvil, Specular Gloss & Volumetric Glow!)
                    if (comp.type === "led") {
                      const ledStyle = LED_HEX[comp.ledColor || "red"];
                      const evalState = simResult.ledStates[comp.id];
                      const glowing = Boolean(evalState && evalState.brightness > 0 && isSimulating);
                      const burnt = Boolean(evalState?.isBurnt && isSimulating);
                      const ledTopY = cy - 22;

                      return (
                        <g
                          key={comp.id}
                          transform={compDragTransform}
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={(e) => startCompBodyDrag(e, comp)}
                        >
                          {/* Anode (+) longer bent lead & Cathode (−) lead rising up to LED skirt */}
                          <path
                            d={`M ${p1.x} ${p1.y} L ${p1.x} ${p1.y - 6} Q ${p1.x} ${cy - 10} ${cx - 5} ${ledTopY + 12}`}
                            fill="none"
                            stroke="url(#metalLeadGrad)"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                          <path
                            d={`M ${p2.x} ${p2.y} L ${p2.x} ${p2.y - 6} Q ${p2.x} ${cy - 10} ${cx + 5} ${ledTopY + 12}`}
                            fill="none"
                            stroke="url(#metalLeadGrad)"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />

                          {/* Cast Oval Shadow on Breadboard */}
                          <ellipse
                            cx={cx + 2}
                            cy={cy + 1}
                            rx="14"
                            ry="6.5"
                            fill="rgba(0,0,0,0.28)"
                          />

                          {/* Volumetric Light Bloom when Lit */}
                          {glowing && (
                            <g filter="url(#ledBloom)" pointerEvents="none">
                              <circle
                                cx={cx}
                                cy={ledTopY}
                                r={20 + evalState.brightness * 18}
                                fill={ledStyle.glow}
                                opacity={0.48 + evalState.brightness * 0.4}
                              />
                            </g>
                          )}

                          {/* 3D Upright Epoxy Bullet Dome */}
                          <g filter="url(#compShadow)">
                            {/* Bottom Epoxy Rim / Collar Skirt */}
                            <ellipse
                              cx={cx}
                              cy={ledTopY + 12}
                              rx="13.5"
                              ry="5.2"
                              fill={burnt ? "#18181b" : ledStyle.core}
                              fillOpacity={burnt ? 0.95 : glowing ? 0.95 : 0.68}
                              stroke={isSel ? "#f59e0b" : "#18181b"}
                              strokeWidth={isSel ? "2.4" : "1.1"}
                            />
                            {/* Bullet Dome Body */}
                            <path
                              d={`M ${cx - 11.5} ${ledTopY + 11} L ${cx - 11.5} ${ledTopY - 3} A 11.5 13 0 0 1 ${cx + 11.5} ${ledTopY - 3} L ${cx + 11.5} ${ledTopY + 11} A 11.5 4.2 0 0 1 ${cx - 11.5} ${ledTopY + 11} Z`}
                              fill={burnt ? "#27272a" : ledStyle.core}
                              fillOpacity={burnt ? 0.94 : glowing ? 0.92 : 0.52}
                              stroke={isSel ? "#f59e0b" : "#18181b"}
                              strokeWidth={isSel ? "2.4" : "1.1"}
                            />
                            {/* Internal Anode/Cathode Metallic Lead Frame inside Translucent Dome */}
                            {!burnt && (
                              <g opacity={glowing ? 0.9 : 0.55}>
                                <polygon
                                  points={`${cx - 6},${ledTopY + 10} ${cx - 2},${ledTopY + 10} ${cx - 2},${ledTopY} ${cx - 7},${ledTopY - 3}`}
                                  fill="#e4e4e7"
                                />
                                <polygon
                                  points={`${cx + 2},${ledTopY + 10} ${cx + 6},${ledTopY + 10} ${cx + 7},${ledTopY - 4} ${cx + 1},${ledTopY - 1}`}
                                  fill="#d4d4d8"
                                />
                              </g>
                            )}
                            {/* Bright Hotspot Core when Glowing */}
                            {glowing && (
                              <ellipse
                                cx={cx}
                                cy={ledTopY}
                                rx="6"
                                ry="7"
                                fill="#ffffff"
                                opacity={0.35 + evalState.brightness * 0.55}
                              />
                            )}
                            {/* Curved Glass Specular Reflection */}
                            {!burnt && (
                              <path
                                d={`M ${cx - 7.5} ${ledTopY + 6} L ${cx - 7.5} ${ledTopY - 2} A 7.5 8.5 0 0 1 ${cx - 1} ${ledTopY - 11}`}
                                fill="none"
                                stroke="rgba(255,255,255,0.75)"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                              />
                            )}
                            {/* Dramatic Tinkercad-style Explosion Starburst, Smoke Puffs & High-Contrast Burn Badge */}
                            {burnt && (
                              <g pointerEvents="none">
                                {/* Hot fiery overload glow */}
                                <circle
                                  cx={cx}
                                  cy={ledTopY}
                                  r="24"
                                  fill="rgba(239, 68, 68, 0.35)"
                                  className="animate-pulse"
                                />
                                {/* Rising Smoke Clouds */}
                                <circle cx={cx - 8} cy={ledTopY - 19} r="6.5" fill="#52525b" opacity="0.65" />
                                <circle cx={cx + 5} cy={ledTopY - 23} r="8" fill="#3f3f46" opacity="0.6" />
                                <circle cx={cx - 1} cy={ledTopY - 30} r="6" fill="#71717a" opacity="0.45" />

                                {/* Jagged Orange-Red Explosion Starburst */}
                                <polygon
                                  points={`${cx},${ledTopY - 18} ${cx + 5},${ledTopY - 7} ${cx + 16},${ledTopY - 11} ${cx + 9},${ledTopY} ${cx + 18},${ledTopY + 8} ${cx + 5},${ledTopY + 6} ${cx + 1},${ledTopY + 15} ${cx - 5},${ledTopY + 6} ${cx - 17},${ledTopY + 9} ${cx - 9},${ledTopY} ${cx - 16},${ledTopY - 11} ${cx - 5},${ledTopY - 7}`}
                                  fill="#f97316"
                                  stroke="#ef4444"
                                  strokeWidth="1.2"
                                />
                                {/* Inner Yellow Spark Flash */}
                                <polygon
                                  points={`${cx},${ledTopY - 11} ${cx + 3},${ledTopY - 4} ${cx + 10},${ledTopY - 6} ${cx + 5},${ledTopY} ${cx + 10},${ledTopY + 5} ${cx + 3},${ledTopY + 3} ${cx},${ledTopY + 9} ${cx - 3},${ledTopY + 3} ${cx - 10},${ledTopY + 5} ${cx - 5},${ledTopY} ${cx - 10},${ledTopY - 6} ${cx - 3},${ledTopY - 4}`}
                                  fill="#fde047"
                                />
                                {/* Charred Dome Cracks */}
                                <path
                                  d={`M ${cx - 6} ${ledTopY - 7} L ${cx + 1} ${ledTopY - 1} L ${cx - 3} ${ledTopY + 4} L ${cx + 5} ${ledTopY + 9}`}
                                  fill="none"
                                  stroke="#18181b"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                />
                                {/* Bold Red BURN! + Current Pill Badge */}
                                <g transform={`translate(${cx}, ${ledTopY - 36})`}>
                                  <rect
                                    x="-44"
                                    y="-10"
                                    width="88"
                                    height="18"
                                    rx="6"
                                    fill="#dc2626"
                                    stroke="#fef08a"
                                    strokeWidth="1.5"
                                  />
                                  <text
                                    x="0"
                                    y="2.2"
                                    textAnchor="middle"
                                    fill="#ffffff"
                                    fontSize="9.5"
                                    fontWeight="900"
                                    fontFamily="monospace"
                                  >
                                    BURN! {evalState.currentMa.toFixed(0)}mA
                                  </text>
                                </g>
                              </g>
                            )}
                          </g>

                          {/* Anode (+) / Cathode (−) Pin Rings (Draggable individual legs) */}
                          <circle
                            cx={p1.x}
                            cy={p1.y}
                            r={isSel ? 6 : 4}
                            fill="#ef4444"
                            stroke={isSel ? "#f59e0b" : "#fff"}
                            strokeWidth={isSel ? "2" : "0.9"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinA")}
                          />
                          <circle
                            cx={p2.x}
                            cy={p2.y}
                            r={isSel ? 6 : 4}
                            fill="#52525b"
                            stroke={isSel ? "#f59e0b" : "#fff"}
                            strokeWidth={isSel ? "2" : "0.9"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinB")}
                          />

                          {(showLabels || isSel) && !burnt && (
                            <g transform={`translate(${cx}, ${ledTopY - 22})`} pointerEvents="none">
                              <rect x="-18" y="-8" width="36" height="14" rx="4" fill={isSel ? "#f59e0b" : "rgba(24,24,27,0.82)"} />
                              <text
                                x="0"
                                y="1.5"
                                textAnchor="middle"
                                fill={isSel ? "#09090b" : "#fff"}
                                fontSize="8"
                                fontWeight="800"
                                fontFamily="monospace"
                              >
                                LED{glowing ? " ★" : ""}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    }

                    // 4. 3D MECHANICAL SLIDE SWITCH (Click to toggle ON/OFF, or Drag to move!)
                    if (comp.type === "switch") {
                      const closed = Boolean(comp.isClosed);
                      return (
                        <g
                          key={comp.id}
                          transform={compDragTransform}
                          className="cursor-grab active:cursor-grabbing"
                          onPointerDown={(e) => startCompBodyDrag(e, comp)}
                        >
                          {/* Bent Chrome Pins */}
                          <path
                            d={`M ${p1.x} ${p1.y} L ${p1.x} ${p1.y - 6} L ${p2.x} ${p2.y - 6} L ${p2.x} ${p2.y}`}
                            fill="none"
                            stroke="url(#metalLeadGrad)"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />

                          <g
                            transform={`translate(${cx}, ${cy - 7}) rotate(${angleDeg})`}
                            filter="url(#compShadow)"
                          >
                            {/* 3D Side Skirt under Steel Housing */}
                            <rect
                              x="-25"
                              y="-11"
                              width="50"
                              height="27"
                              rx="5"
                              fill="#52525b"
                            />
                            {/* Brushed Steel Top Plate */}
                            <rect
                              x="-25"
                              y="-14"
                              width="50"
                              height="24"
                              rx="4.5"
                              fill="url(#steelCasingGrad)"
                              stroke={isSel ? "#f59e0b" : "#3f3f46"}
                              strokeWidth={isSel ? "2.4" : "1.2"}
                            />
                            {/* 4 Tiny Corner Crimp Rivets */}
                            {[
                              [-20, -10],
                              [20, -10],
                              [-20, 6],
                              [20, 6],
                            ].map(([rx, ry], idx) => (
                              <circle key={idx} cx={rx} cy={ry} r="1.4" fill="#52525b" />
                            ))}
                            {/* Recessed Black Track Slot */}
                            <rect
                              x="-17"
                              y="-8"
                              width="34"
                              height="12"
                              rx="2.5"
                              fill="#09090b"
                              stroke="#27272a"
                              strokeWidth="1"
                            />
                            {/* Status LED/Track Strip inside Slot */}
                            <rect
                              x={closed ? "-14" : "3"}
                              y="-4"
                              width="11"
                              height="4"
                              rx="1.5"
                              fill={closed ? "#10b981" : "#ef4444"}
                              opacity="0.85"
                            />
                            {/* Raised 3D Ribbed Slider Knob */}
                            <g transform={`translate(${closed ? 7 : -9}, -2)`}>
                              {/* 3D Knob Base Wall */}
                              <rect x="-8" y="-6" width="16" height="17" rx="2.5" fill="#18181b" />
                              {/* Knob Top Cap */}
                              <rect
                                x="-8"
                                y="-9"
                                width="16"
                                height="15"
                                rx="2.5"
                                fill={closed ? "#10b981" : "#e11d48"}
                                stroke="#fff"
                                strokeWidth="0.7"
                              />
                              {/* Grip Ridges */}
                              <line x1="-3.5" y1="-6.5" x2="-3.5" y2="3.5" stroke="rgba(0,0,0,0.45)" strokeWidth="1.3" />
                              <line x1="0" y1="-6.5" x2="0" y2="3.5" stroke="rgba(0,0,0,0.45)" strokeWidth="1.3" />
                              <line x1="3.5" y1="-6.5" x2="3.5" y2="3.5" stroke="rgba(0,0,0,0.45)" strokeWidth="1.3" />
                            </g>
                          </g>

                          <circle
                            cx={p1.x}
                            cy={p1.y}
                            r={isSel ? 6 : 4}
                            fill="#d4d4d8"
                            stroke={isSel ? "#f59e0b" : "#3f3f46"}
                            strokeWidth={isSel ? "2" : "1"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinA")}
                          />
                          <circle
                            cx={p2.x}
                            cy={p2.y}
                            r={isSel ? 6 : 4}
                            fill="#d4d4d8"
                            stroke={isSel ? "#f59e0b" : "#3f3f46"}
                            strokeWidth={isSel ? "2" : "1"}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => startCompPinDrag(e, comp, "pinB")}
                          />

                          {(showLabels || isSel) && (
                            <g transform={`translate(${cx}, ${cy - 30})`} pointerEvents="none">
                              <rect x="-24" y="-8" width="48" height="14" rx="4" fill={isSel ? "#f59e0b" : "rgba(24,24,27,0.84)"} />
                              <text
                                x="0"
                                y="1.5"
                                textAnchor="middle"
                                fill={isSel ? "#09090b" : closed ? "#34d399" : "#fca5a5"}
                                fontSize="8"
                                fontWeight="800"
                                fontFamily="monospace"
                              >
                                {closed ? "SW: ON" : "SW: OFF"}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    }

                    return null;
                  })}

                  {/* Active Drag Snap Highlight Rings */}
                  {activeDrag?.snapHoles.map((holeId, idx) => {
                    const sp = getHoleCoords(holeId);
                    if (!sp) return null;
                    return (
                      <circle
                        key={`snap-${holeId}-${idx}`}
                        cx={sp.x}
                        cy={sp.y}
                        r="11"
                        fill="rgba(245, 158, 11, 0.25)"
                        stroke="#f59e0b"
                        strokeWidth="2.2"
                        pointerEvents="none"
                      />
                    );
                  })}

                  {/* Draggable Multimeter Red (+) & Black (−) Test Probes with Trailing Silicone Leads */}
                  {probeRedHole && (() => {
                    const pt = getHoleCoords(probeRedHole);
                    if (!pt) return null;
                    return (
                      <g
                        filter="url(#compShadow)"
                        className="cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => startProbeDrag(e, "red")}
                      >
                        <circle cx={pt.x + 18} cy={pt.y - 26} r="22" fill="transparent" />
                        {/* Contact Glow Ring */}
                        <circle cx={pt.x} cy={pt.y} r="7" fill="rgba(239,68,68,0.28)" stroke="#ef4444" strokeWidth="1.8" />
                        {/* Trailing Curved Silicone Cable going off to the right Meter */}
                        <path
                          d={`M ${pt.x + 28} ${pt.y - 46} Q ${pt.x + 85} ${pt.y - 78}, 1072 ${Math.max(40, pt.y - 25)}`}
                          fill="none"
                          stroke="#dc2626"
                          strokeWidth="3.6"
                          strokeLinecap="round"
                          opacity="0.88"
                          pointerEvents="none"
                        />
                        {/* Tapered Chrome Needle Tip entering socket */}
                        <line x1={pt.x} y1={pt.y} x2={pt.x + 11} y2={pt.y - 18} stroke="url(#metalLeadGrad)" strokeWidth="2.6" strokeLinecap="round" />
                        {/* Guard Collar */}
                        <circle cx={pt.x + 11} cy={pt.y - 18} r="4.2" fill="#991b1b" />
                        {/* 3D Red Probe Handle */}
                        <path
                          d={`M ${pt.x + 9} ${pt.y - 21} L ${pt.x + 26} ${pt.y - 48} L ${pt.x + 33} ${pt.y - 44} L ${pt.x + 15} ${pt.y - 17} Z`}
                          fill="url(#probeRedGrad)"
                          stroke="#7f1d1d"
                          strokeWidth="0.9"
                        />
                        <circle cx={pt.x + 29} cy={pt.y - 46} r="7.5" fill="#dc2626" stroke="#fff" strokeWidth="1.4" />
                        <text x={pt.x + 29} y={pt.y - 43} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">+</text>
                      </g>
                    );
                  })()}

                  {probeBlackHole && (() => {
                    const pt = getHoleCoords(probeBlackHole);
                    if (!pt) return null;
                    return (
                      <g
                        filter="url(#compShadow)"
                        className="cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => startProbeDrag(e, "black")}
                      >
                        <circle cx={pt.x - 18} cy={pt.y - 26} r="22" fill="transparent" />
                        <circle cx={pt.x} cy={pt.y} r="7" fill="rgba(24,24,27,0.28)" stroke="#27272a" strokeWidth="1.8" />
                        {/* Trailing Curved Silicone Cable going off to the right Meter */}
                        <path
                          d={`M ${pt.x - 28} ${pt.y - 46} Q ${pt.x + 40} ${pt.y - 95}, 1072 ${Math.min(410, pt.y + 15)}`}
                          fill="none"
                          stroke="#18181b"
                          strokeWidth="3.6"
                          strokeLinecap="round"
                          opacity="0.85"
                          pointerEvents="none"
                        />
                        {/* Tapered Chrome Needle Tip entering socket */}
                        <line x1={pt.x} y1={pt.y} x2={pt.x - 11} y2={pt.y - 18} stroke="url(#metalLeadGrad)" strokeWidth="2.6" strokeLinecap="round" />
                        <circle cx={pt.x - 11} cy={pt.y - 18} r="4.2" fill="#27272a" />
                        {/* 3D Black Probe Handle */}
                        <path
                          d={`M ${pt.x - 9} ${pt.y - 21} L ${pt.x - 26} ${pt.y - 48} L ${pt.x - 33} ${pt.y - 44} L ${pt.x - 15} ${pt.y - 17} Z`}
                          fill="url(#probeBlackGrad)"
                          stroke="#09090b"
                          strokeWidth="0.9"
                        />
                        <circle cx={pt.x - 29} cy={pt.y - 46} r="7.5" fill="#18181b" stroke="#fff" strokeWidth="1.4" />
                        <text x={pt.x - 29} y={pt.y - 43} textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="900">−</text>
                      </g>
                    );
                  })()}
                  </g>
                </svg>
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
