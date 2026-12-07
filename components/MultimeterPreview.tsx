"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, X, ZoomIn } from "lucide-react";
import {
  MULTIMETER_DIAL_GEOMETRY,
  MultimeterRange,
  computeMultimeterNeedleAngle,
} from "@/lib/multimeter";
import { cn } from "@/lib/utils";

interface MultimeterPreviewProps {
  range: MultimeterRange;
  pointerValue: number;
  onLoad?: () => void;
  interactive?: boolean;
}

interface DialTickMark {
  rangeName?: string;
  label: string;
  angle: number; // clockwise deg from top (12 o'clock = 0)
  color: string;
  activeBg?: string;
  radiusOffset?: number;
}

// Standard analog multimeter rotary dial layout (23 evenly spaced stops ~15.65 deg apart)
const ROTARY_DIAL_ITEMS: DialTickMark[] = [
  // Top Yellow: DCV NULL
  { label: "±25", angle: -6.5, color: "#facc15" },
  { label: "±5", angle: 9.0, color: "#facc15" },

  // Top-Right Red: ACV ~
  { label: "750", angle: 24.6, color: "#f87171" },
  { rangeName: "ACV 250", label: "250", angle: 40.3, color: "#f87171" },
  { rangeName: "ACV 50", label: "50", angle: 56.0, color: "#f87171" },
  { rangeName: "ACV 10", label: "10", angle: 71.6, color: "#f87171" },

  // Right: C / OFF
  { label: "C(µF)", angle: 87.3, color: "#d4d4d8", radiusOffset: 84 },
  { label: "OFF", angle: 103.0, color: "#a1a1aa", radiusOffset: 82 },

  // Bottom-Right Amber: Ω
  { rangeName: "Ω x1k", label: "×1k", angle: 118.6, color: "#fbbf24" },
  { label: "×100", angle: 134.3, color: "#fbbf24" },
  { rangeName: "Ω x10", label: "×10", angle: 150.0, color: "#fbbf24" },
  { rangeName: "Ω x1", label: "×1", angle: 165.6, color: "#fbbf24" },

  // Bottom-Left White: DCA / DCmA
  { rangeName: "DCmA 250", label: "0.25", angle: -178.7, color: "#f4f4f5" },
  { rangeName: "DCmA 25", label: "25m", angle: -163.0, color: "#f4f4f5" },
  { rangeName: "DCmA 2.5", label: "2.5m", angle: -147.4, color: "#f4f4f5" },
  { label: "50µ", angle: -131.7, color: "#f4f4f5" },

  // Left-Top White: DCV ⎓
  { label: "0.1", angle: -116.1, color: "#f4f4f5" },
  { label: "0.25", angle: -100.4, color: "#f4f4f5" },
  { label: "2.5", angle: -84.8, color: "#f4f4f5" },
  { rangeName: "DCV 10", label: "10", angle: -69.1, color: "#f4f4f5" },
  { rangeName: "DCV 50", label: "50", angle: -53.5, color: "#f4f4f5" },
  { rangeName: "DCV 250", label: "250", angle: -37.8, color: "#f4f4f5" },
  { label: "1000", angle: -22.2, color: "#f4f4f5", radiusOffset: 83 },
];

export default function MultimeterPreview({
  range,
  pointerValue,
  onLoad,
  interactive = true,
}: MultimeterPreviewProps) {
  const uid = useId().replace(/:/g, "");
  const wellGradId = `dial-well-${uid}`;
  const knobGradId = `knob-bar-${uid}`;
  const [mounted, setMounted] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [showMobileDial, setShowMobileDial] = useState(false);
  const onLoadRef = useRef(onLoad);

  useEffect(() => {
    onLoadRef.current = onLoad;
  }, [onLoad]);

  useEffect(() => {
    setMounted(true);
    if (onLoadRef.current) {
      const t = setTimeout(() => onLoadRef.current?.(), 500);
      return () => clearTimeout(t);
    }
  }, [pointerValue, range]);

  useEffect(() => {
    if (!isZoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isZoomOpen]);

  const angle = computeMultimeterNeedleAngle(range, pointerValue);
  const activeKnobItem = ROTARY_DIAL_ITEMS.find(
    (item) => item.rangeName === range.name
  );
  const knobAngle = activeKnobItem ? activeKnobItem.angle : 114;

  const rangeColorClass =
    range.type === "OHM"
      ? "text-amber-400"
      : range.type === "ACV"
      ? "text-red-400"
      : "text-emerald-400";

  const renderScaleFace = (zoomed: boolean) => (
    <div
      className="relative w-full bg-white overflow-hidden"
      style={{ aspectRatio: "600 / 335" }}
    >
      <img
        src="/multimeter_bg.jpg"
        alt="Practice-Lab Analog Multimeter Scale"
        className="relative z-0 block w-full h-auto pointer-events-none select-none"
        onLoad={zoomed ? undefined : onLoad}
      />

      {/* Authentic Single Red Pointer Needle */}
      <div
        className={cn(
          "absolute bg-red-600 origin-bottom z-10 transition-transform duration-1000 ease-out shadow-[0_0_2px_rgba(0,0,0,0.35)]",
          zoomed ? "w-[2.5px] sm:w-[3px]" : "w-[2px]"
        )}
        style={{
          left: `${MULTIMETER_DIAL_GEOMETRY.pivotLeftPct}%`,
          bottom: `${MULTIMETER_DIAL_GEOMETRY.pivotBottomPct}%`,
          height: `${MULTIMETER_DIAL_GEOMETRY.needleHeightPct}%`,
          transform: `translateX(-50%) rotate(${angle}deg)`,
        }}
      >
        <div
          className={cn(
            "absolute -top-0.5 bg-red-600",
            zoomed
              ? "-left-[1px] w-[4.5px] h-5 sm:h-6"
              : "-left-[0.5px] w-[3px] h-4"
          )}
          style={{
            clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
          }}
        />
      </div>
    </div>
  );

  if (!mounted) return null;

  return (
    <>
      <div className="relative w-full max-w-[390px] mx-auto select-none">
        {/* Molded Practice-Lab PL-360 Charcoal Chassis */}
        <div className="relative rounded-2xl sm:rounded-[20px] bg-gradient-to-b from-[#3b4048] via-[#2c3037] to-[#23262c] p-2 sm:p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.18)] border border-[#191b20]">
          {/* Top Protective Rubber Lug */}
          <div className="hidden sm:block mx-auto -mt-4 mb-2 w-24 h-1.5 rounded-t-md bg-[#2f333b] border-x border-t border-[#4b515c]/50" />

          {/* ── Upper Acrylic Meter Window ── */}
          <div className="relative rounded-xl bg-[#202328] p-1 sm:p-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] border border-[#494e58]/40">
            <div className="relative rounded-lg bg-white overflow-hidden shadow-inner border border-zinc-300">
              {/* Subtle Glass Reflection Sheen */}
              <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-br from-white/30 via-transparent to-black/[0.04]" />

              {/* Zoom Scale Trigger Overlay */}
              {interactive ? (
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  className="group relative block w-full text-left cursor-zoom-in focus:outline-none"
                  title="คลิกเพื่อขยายดูสเกลเต็มจอ"
                >
                  {renderScaleFace(false)}
                  <span className="absolute top-1.5 right-1.5 z-30 inline-flex items-center gap-1 rounded-lg bg-zinc-950/80 hover:bg-zinc-950 text-white px-2 py-1 text-[10px] font-bold shadow-md backdrop-blur-xs transition-transform group-hover:scale-105">
                    <ZoomIn className="size-3 text-amber-400" />
                    <span>ขยายสเกล</span>
                  </span>
                </button>
              ) : (
                renderScaleFace(false)
              )}

              {/* Lower Practice-Lab Nameplate (Desktop & expanded mobile view) */}
              <div
                className={cn(
                  "relative z-10 bg-white px-2.5 pt-0.5 pb-2 grid-cols-[1fr_auto_1fr] items-end gap-1.5 border-t border-zinc-100",
                  showMobileDial ? "grid" : "hidden sm:grid"
                )}
              >
              {/* Left Specs */}
              <div className="text-[8px] sm:text-[9px] leading-tight text-zinc-700 font-sans pb-0.5">
                <div className="font-black text-[10px] sm:text-[11px] tracking-tight text-amber-600">
                  Practice-Lab
                </div>
                <div className="font-bold text-zinc-800 tracking-tight">
                  ANALOG METER
                </div>
                <div className="font-extrabold text-zinc-900">PL-360 LAB</div>
                <div className="text-[7px] text-zinc-500 font-mono">
                  20KΩ/V DC · 9KΩ/V AC
                </div>
              </div>

              {/* Center Ribbed Translucent Cover + Zero-Adjust Screw */}
              <div className="relative w-24 sm:w-28 h-12 rounded-t-md border border-zinc-300/90 bg-zinc-100/80 shadow-inner flex flex-col items-center justify-between pt-1 pb-1 overflow-hidden">
                {/* Horizontal ribbed texture */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-45"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(180deg, rgba(161,161,170,0.45) 0px, rgba(161,161,170,0.45) 1px, transparent 1px, transparent 3px)",
                  }}
                />
                <span className="relative z-10 text-[6.5px] font-bold tracking-wider text-zinc-500 uppercase">
                  SHOCK PROOF METER
                </span>
                {/* Slotted Zero-Corrector Screw */}
                <div className="relative z-10 size-5 rounded-full bg-gradient-to-b from-zinc-600 to-zinc-800 border border-zinc-900 shadow-md flex items-center justify-center">
                  <div className="w-3.5 h-[2px] bg-zinc-950/90 -rotate-12 rounded-full shadow-[0_1px_0_rgba(255,255,255,0.2)]" />
                </div>
              </div>

              {/* Right Protection Icons */}
              <div className="flex flex-col items-end justify-end gap-1 pb-0.5 pr-4 sm:pr-5">
                <div className="flex items-center gap-1">
                  <span className="px-1 py-0.5 rounded-[2px] border border-zinc-400 text-[6px] font-bold text-zinc-600">
                    SHOCK PROOF
                  </span>
                  <span className="px-1 py-0.5 rounded-[2px] bg-zinc-800 text-white text-[6px] font-bold">
                    LAB
                  </span>
                </div>
                <div className="px-1.5 py-0.5 rounded-[2px] border border-amber-500/60 text-[6px] font-bold text-amber-700">
                  OVERLOAD PROTECTION
                </div>
              </div>
            </div>
          </div>

          {/* Knurled 0Ω ADJ Thumbwheel Dial (bottom-right of meter bezel) */}
          <div
            title="ปุ่มปรับศูนย์โอห์ม (0Ω ADJ)"
            className={cn(
              "absolute -bottom-3 right-3 z-30 size-9 sm:size-10 rounded-full bg-gradient-to-b from-[#454a54] to-[#23262c] border-2 border-[#181a1f] shadow-[0_4px_10px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.25)] items-center justify-center",
              showMobileDial ? "flex" : "hidden sm:flex"
            )}
          >
            <div className="size-6 rounded-full border border-dashed border-zinc-500/60 bg-[#2a2e35]" />
          </div>
        </div>

        {/* ── Lower Control Panel + Rotating Selector Dial ── */}
        <div className="mt-2 sm:mt-3 rounded-xl bg-[#272a30] border border-[#3e434d]/70 p-2 sm:p-3 shadow-[inset_0_1px_4px_rgba(0,0,0,0.5)]">
          <svg
            viewBox="0 0 320 228"
            className={cn(
              "w-full h-auto overflow-visible mb-2",
              showMobileDial ? "block" : "hidden sm:block"
            )}
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id={wellGradId} cx="50%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#1e2025" />
                <stop offset="100%" stopColor="#2b2f37" />
              </radialGradient>
              <linearGradient id={knobGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4b515c" />
                <stop offset="50%" stopColor="#31353d" />
                <stop offset="100%" stopColor="#1f2228" />
              </linearGradient>
            </defs>

            {/* Section Border Frames */}
            {/* DCV Left-Top Frame */}
            <path
              d="M 10 14 H 104 M 10 14 V 150 H 38"
              fill="none"
              stroke="#a1a1aa"
              strokeWidth="0.9"
              opacity="0.65"
            />
            <text
              x="16"
              y="32"
              fill="#f4f4f5"
              fontSize="11"
              fontWeight="800"
              fontFamily="monospace"
            >
              DCV⎓
            </text>

            {/* ACV Top-Right Frame */}
            <text
              x="214"
              y="32"
              fill="#f87171"
              fontSize="11"
              fontWeight="800"
              fontFamily="monospace"
            >
              ACV~
            </text>

            {/* DCA Bottom-Left Frame */}
            <path
              d="M 10 156 V 214 H 95"
              fill="none"
              stroke="#a1a1aa"
              strokeWidth="0.9"
              opacity="0.65"
            />
            <text
              x="16"
              y="206"
              fill="#f4f4f5"
              fontSize="11"
              fontWeight="800"
              fontFamily="monospace"
            >
              DCA⎓
            </text>

            {/* OHM Bottom-Right */}
            <text
              x="232"
              y="206"
              fill="#fbbf24"
              fontSize="12"
              fontWeight="800"
              fontFamily="monospace"
            >
              Ω
            </text>

            {/* 0Ω ADJ & Probe Diagram on Right */}
            <text
              x="266"
              y="24"
              fill="#fbbf24"
              fontSize="9.5"
              fontWeight="800"
              fontFamily="monospace"
            >
              0ΩADJ
            </text>
            <g transform="translate(264, 42)" opacity="0.85">
              {/* Black Probe */}
              <text x="6" y="8" fill="#d4d4d8" fontSize="9" fontWeight="700">
                −
              </text>
              <rect
                x="5"
                y="14"
                width="7"
                height="48"
                rx="2"
                fill="none"
                stroke="#d4d4d8"
                strokeWidth="1"
              />
              <line x1="8.5" y1="62" x2="8.5" y2="76" stroke="#d4d4d8" strokeWidth="1.2" />
              {/* Red Probe */}
              <text x="27" y="8" fill="#f87171" fontSize="9" fontWeight="700">
                +
              </text>
              <rect
                x="26"
                y="14"
                width="7"
                height="48"
                rx="2"
                fill="none"
                stroke="#f87171"
                strokeWidth="1"
              />
              <line x1="29.5" y1="62" x2="29.5" y2="76" stroke="#f87171" strokeWidth="1.2" />
            </g>

            {/* Caution Specs Bottom-Right */}
            <text x="262" y="182" fill="#a1a1aa" fontSize="7.5" fontWeight="700">
              MAX
            </text>
            <text x="262" y="193" fill="#d4d4d8" fontSize="7" fontFamily="monospace">
              DC 1000V
            </text>
            <text x="262" y="203" fill="#d4d4d8" fontSize="7" fontFamily="monospace">
              AC 750V
            </text>

            {/* ── Rotary Scale Markings Around Center (cx=142, cy=114) ── */}
            <g>
              {ROTARY_DIAL_ITEMS.map((item) => {
                const rad = ((item.angle - 90) * Math.PI) / 180;
                const rTick1 = 56;
                const rTick2 = 62;
                const rLabel = item.radiusOffset ?? 79;
                const x1 = Number((142 + rTick1 * Math.cos(rad)).toFixed(2));
                const y1 = Number((114 + rTick1 * Math.sin(rad)).toFixed(2));
                const x2 = Number((142 + rTick2 * Math.cos(rad)).toFixed(2));
                const y2 = Number((114 + rTick2 * Math.sin(rad)).toFixed(2));
                const lx = Number((142 + rLabel * Math.cos(rad)).toFixed(2));
                const ly = Number((114 + rLabel * Math.sin(rad)).toFixed(2));
                const isActive = item.rangeName === range.name;

                return (
                  <g key={`${item.label}-${item.angle}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isActive ? "#10b981" : item.color}
                      strokeWidth={isActive ? "2.4" : "1.2"}
                      strokeLinecap="round"
                    />
                    {isActive && (
                      <circle
                        cx={lx}
                        cy={ly}
                        r="11.5"
                        fill="rgba(16, 185, 129, 0.2)"
                        stroke="#10b981"
                        strokeWidth="1.2"
                      />
                    )}
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isActive ? "#34d399" : item.color}
                      fontSize={isActive ? "9.2" : "7.8"}
                      fontWeight={isActive ? "900" : "700"}
                      fontFamily="monospace"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}

              {/* Center Dial Bezel Ring */}
              <circle
                cx="142"
                cy="114"
                r="54"
                fill={`url(#${wellGradId})`}
                stroke="#181a1f"
                strokeWidth="2.5"
              />
              <circle
                cx="142"
                cy="114"
                r="50"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />

              {/* Rotating Molded Selector Knob Bar */}
              <g
                style={{
                  transform: `rotate(${knobAngle}deg)`,
                  transformOrigin: "142px 114px",
                  transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {/* Knob shadow */}
                <circle cx="142" cy="116" r="42" fill="rgba(0,0,0,0.35)" />
                {/* Circular knob base */}
                <circle
                  cx="142"
                  cy="114"
                  r="41"
                  fill="#292d35"
                  stroke="#494f5b"
                  strokeWidth="1.2"
                />
                {/* Raised selector handle bar (pointing UP to 12 o'clock at angle 0) */}
                <rect
                  x="130"
                  y="73"
                  width="24"
                  height="82"
                  rx="7"
                  fill={`url(#${knobGradId})`}
                  stroke="#525866"
                  strokeWidth="1"
                />
                {/* White index pointer notch at tip */}
                <polygon
                  points="142,75 137,85 147,85"
                  fill="#f4f4f5"
                />
              </g>
            </g>
          </svg>

          {/* Compact High-Legibility Range Bar (Primary on Mobile) */}
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#1d2025] border border-[#363a44] px-3 py-2 text-xs font-mono">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] text-zinc-400 uppercase tracking-wider shrink-0">
                ย่านวัด
              </span>
              <span className={cn("font-black tracking-wide truncate", rangeColorClass)}>
                {range.name}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowMobileDial((v) => !v)}
              className="sm:hidden inline-flex items-center gap-1 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2 py-1 text-[10px] font-sans font-semibold text-zinc-200 shrink-0 cursor-pointer"
            >
              <span>{showMobileDial ? "ซ่อนปุ่มหมุน" : "ดูปุ่มหมุน"}</span>
              {showMobileDial ? (
                <ChevronUp className="size-3" />
              ) : (
                <ChevronDown className="size-3" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>

      {/* Fullscreen High-Detail Scale Lightbox */}
      {isZoomOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm animate-in fade-in"
            role="dialog"
            aria-modal="true"
            aria-label="ขยายหน้าปัดสเกลมัลติมิเตอร์"
            onClick={() => setIsZoomOpen(false)}
          >
            <div
              className="w-full max-w-3xl rounded-2xl bg-zinc-900 border border-zinc-700 p-3 sm:p-5 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-mono">
                  <span className="text-zinc-400">ย่านวัดที่ตั้ง:</span>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-700 font-black",
                      rangeColorClass
                    )}
                  >
                    {range.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <X className="size-4" />
                  <span>ปิด</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl bg-white border-2 border-zinc-300 shadow-inner">
                <div className="min-w-[540px] sm:min-w-0">
                  {renderScaleFace(true)}
                </div>
              </div>

              <p className="text-center text-[11px] text-zinc-400">
                บนมือถือสามารถเลื่อนซ้าย-ขวาหรือจีบนิ้วเพื่อซูมดูขีดสเกลย่อยได้ · แตะพื้นที่ว่างเพื่อปิด
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
