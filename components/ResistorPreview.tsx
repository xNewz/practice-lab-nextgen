"use client";
import React, { useEffect, useId, useRef } from "react";
import { COLOR_MAP } from "@/lib/resistor";

const VIVID_BAND_HEX: Record<string, string> = {
  black: "#09090b",
  brown: "#7c2d12",
  red: "#dc2626",
  orange: "#f97316",
  yellow: "#facc15",
  green: "#16a34a",
  blue: "#2563eb",
  purple: "#7e22ce",
  gray: "#71717a",
  white: "#fafafa",
};

export default function ResistorPreview({
  colors,
  onLoad,
  showBandLabels = false,
}: {
  colors: string[];
  onLoad?: () => void;
  showBandLabels?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const is5Band = colors.length === 5;
  const onLoadRef = useRef(onLoad);

  useEffect(() => {
    onLoadRef.current = onLoad;
  }, [onLoad]);

  // Inline SVG renders synchronously without external image fetches;
  // notify consumers on the next tick so parent effects that reset loading state
  // (e.g. `setIsImageLoaded(false)` on question change) finish first.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onLoadRef.current?.();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [colors]);

  // 3D Ceramic Peanut Body centered at (400, 90), spanning x = 185..615 (width 430)
  const peanutPath = `
    M 185 38
    C 210 22, 268 22, 292 38
    L 508 38
    C 532 22, 590 22, 615 38
    C 638 56, 638 124, 615 142
    C 590 158, 532 158, 508 142
    L 292 142
    C 268 158, 210 158, 185 142
    C 162 124, 162 56, 185 38 Z
  `;

  // Band X centers & widths — wider gap before the tolerance band on the right
  const bandPositions = is5Band
    ? [244, 308, 372, 436, 538]
    : [250, 326, 402, 534];
  const bandWidth = is5Band ? 24 : 28;

  const clipId = `res-clip-${uid}`;
  const bodyGradId = `res-body-${uid}`;
  const highlightGradId = `res-hl-${uid}`;
  const leadGradId = `res-lead-${uid}`;
  const goldGradId = `res-gold-${uid}`;
  const silverGradId = `res-silver-${uid}`;
  const shadowFilterId = `res-shadow-${uid}`;

  const getBandFill = (color: string) => {
    if (color === "gold") return `url(#${goldGradId})`;
    if (color === "silver") return `url(#${silverGradId})`;
    return VIVID_BAND_HEX[color] || COLOR_MAP[color]?.hex || "#18181b";
  };

  return (
    <div className="relative mx-auto w-full max-w-[800px] select-none space-y-2.5">
      <div
        className="relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-zinc-100/90 to-zinc-200/60 dark:from-zinc-900/80 dark:to-zinc-950/90 backdrop-blur-sm border border-zinc-200/90 dark:border-zinc-800 shadow-xl transition-all duration-300 flex items-center justify-center"
        style={{ aspectRatio: "800/180" }}
      >
        <svg
          viewBox="0 0 800 180"
          className="w-full h-full block"
          role="img"
          aria-label={`ตัวต้านทาน ${is5Band ? "5 แถบสี" : "4 แถบสี"}`}
        >
          <defs>
            <clipPath id={clipId}>
              <path d={peanutPath} />
            </clipPath>

            {/* 3D Ceramic Body Material: Beige (4-band Carbon Film) / Blue (5-band Metal Film) */}
            {is5Band ? (
              <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d5d8f" />
                <stop offset="20%" stopColor="#67b4ea" />
                <stop offset="36%" stopColor="#a8dcff" />
                <stop offset="68%" stopColor="#2b7bb9" />
                <stop offset="100%" stopColor="#134168" />
              </linearGradient>
            ) : (
              <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c79558" />
                <stop offset="22%" stopColor="#f5d9b2" />
                <stop offset="38%" stopColor="#ffeccf" />
                <stop offset="68%" stopColor="#d9a568" />
                <stop offset="100%" stopColor="#8d5c2a" />
              </linearGradient>
            )}

            {/* Cylindrical Specular + Ambient Shadow Overlay (balanced so yellow/orange stay vivid) */}
            <linearGradient id={highlightGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(0,0,0,0.22)" />
              <stop offset="18%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="30%" stopColor="rgba(255,255,255,0.24)" />
              <stop offset="44%" stopColor="rgba(255,255,255,0.04)" />
              <stop offset="66%" stopColor="rgba(0,0,0,0)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.38)" />
            </linearGradient>

            {/* Chrome Metallic Axial Leads */}
            <linearGradient id={leadGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#71717a" />
              <stop offset="30%" stopColor="#f4f4f5" />
              <stop offset="52%" stopColor="#d4d4d8" />
              <stop offset="76%" stopColor="#a1a1aa" />
              <stop offset="100%" stopColor="#3f3f46" />
            </linearGradient>

            {/* Metallic Gold Band */}
            <linearGradient id={goldGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8c6b14" />
              <stop offset="26%" stopColor="#f7dc79" />
              <stop offset="40%" stopColor="#fff2b2" />
              <stop offset="70%" stopColor="#c99e26" />
              <stop offset="100%" stopColor="#6e5109" />
            </linearGradient>

            {/* Metallic Silver Band */}
            <linearGradient id={silverGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#71717a" />
              <stop offset="28%" stopColor="#f4f4f5" />
              <stop offset="42%" stopColor="#ffffff" />
              <stop offset="72%" stopColor="#a1a1aa" />
              <stop offset="100%" stopColor="#52525b" />
            </linearGradient>

            {/* Soft 3D Floating Shadow */}
            <filter id={shadowFilterId} x="-10%" y="-20%" width="120%" height="150%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="7"
                floodColor="#000000"
                floodOpacity="0.28"
              />
            </filter>
          </defs>

          {/* Axial Metallic Leads (Shadow + Chrome Wire) */}
          <rect
            x="24"
            y="84"
            width="752"
            height="18"
            rx="9"
            fill="rgba(0,0,0,0.20)"
            transform="translate(0, 6)"
          />
          <rect
            x="24"
            y="81"
            width="752"
            height="18"
            rx="9"
            fill={`url(#${leadGradId})`}
            stroke="rgba(63,63,70,0.5)"
            strokeWidth="1"
          />

          {/* 3D Ceramic Peanut Body + Clipped Color Bands */}
          <g filter={`url(#${shadowFilterId})`}>
            <path
              d={peanutPath}
              fill={`url(#${bodyGradId})`}
              stroke={is5Band ? "#0c2d4a" : "#78350f"}
              strokeWidth="2.2"
            />

            <g clipPath={`url(#${clipId})`}>
              {colors.map((color, idx) => {
                const centerX = bandPositions[idx];
                if (centerX === undefined) return null;
                const isEmpty = !color;
                return (
                  <rect
                    key={idx}
                    x={centerX - bandWidth / 2}
                    y="12"
                    width={bandWidth}
                    height="156"
                    fill={isEmpty ? "rgba(24,24,27,0.16)" : getBandFill(color)}
                    stroke={
                      isEmpty
                        ? "rgba(255,255,255,0.45)"
                        : color === "white"
                          ? "rgba(0,0,0,0.16)"
                          : color === "black"
                            ? "rgba(255,255,255,0.08)"
                            : "none"
                    }
                    strokeWidth={isEmpty ? "1.5" : "1"}
                    strokeDasharray={isEmpty ? "6 4" : undefined}
                    className="transition-all duration-300"
                  />
                );
              })}

              {/* Cylindrical Specular + Shadow Overlay wrapped over body & all bands */}
              <path d={peanutPath} fill={`url(#${highlightGradId})`} />

              {/* Subtle Top Glint Bar for Realistic Ceramic Gloss */}
              <rect
                x="180"
                y="54"
                width="440"
                height="9"
                rx="4.5"
                fill="rgba(255,255,255,0.10)"
              />
            </g>
          </g>
        </svg>
      </div>

      {showBandLabels && colors.length > 0 && (
        <div
          className={`grid gap-1.5 sm:gap-2 w-full ${
            is5Band ? "grid-cols-5" : "grid-cols-4"
          }`}
          aria-label="ลำดับสีแถบตัวต้านทานจากซ้ายไปขวา"
        >
          {colors.map((color, idx) => {
            const isEmpty = !color;
            const info = COLOR_MAP[color];
            const swatchColor =
              color === "gold"
                ? "#d4af37"
                : color === "silver"
                  ? "#cbd5e1"
                  : VIVID_BAND_HEX[color] || info?.hex || "#18181b";
            return (
              <div
                key={idx}
                className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/85 dark:bg-zinc-900/85 px-1.5 py-1.5 shadow-xs min-w-0"
              >
                <span className="text-[10px] leading-none text-zinc-500 dark:text-zinc-400 font-medium">
                  แถบ {idx + 1}
                </span>
                <div className="inline-flex items-center justify-center gap-1 min-w-0 max-w-full">
                  {isEmpty ? (
                    <span className="size-2.5 sm:size-3 rounded-full border border-dashed border-zinc-400 dark:border-zinc-600 shrink-0" />
                  ) : (
                    <span
                      className="size-2.5 sm:size-3 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                      style={{ backgroundColor: swatchColor }}
                    />
                  )}
                  <span
                    className={`text-[11px] sm:text-xs font-bold truncate ${
                      isEmpty
                        ? "text-zinc-400 dark:text-zinc-500 font-medium"
                        : "text-zinc-900 dark:text-zinc-100"
                    }`}
                  >
                    {isEmpty ? "—" : info?.nameTh || color}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
