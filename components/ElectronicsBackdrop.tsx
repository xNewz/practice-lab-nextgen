"use client";

import React, { useId } from "react";

interface ElectronicsBackdropProps {
  variant?: "hero" | "card" | "auth";
}

export default function ElectronicsBackdrop({
  variant = "hero",
}: ElectronicsBackdropProps) {
  const uid = useId().replace(/:/g, "");
  const patternId = `pcb-trace-${uid}`;
  const maskId = `pcb-mask-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Soft Ambient Lab Glows */}
      {variant === "hero" && (
        <>
          <div className="absolute -top-24 -left-24 size-[26rem] rounded-full bg-amber-500/10 dark:bg-amber-500/8 blur-[110px]" />
          <div className="absolute top-1/3 -right-20 size-[28rem] rounded-full bg-emerald-500/10 dark:bg-emerald-500/8 blur-[120px]" />
        </>
      )}
      {variant === "card" && (
        <>
          <div className="absolute -top-16 right-8 size-72 rounded-full bg-amber-500/10 dark:bg-amber-500/8 blur-[90px]" />
          <div className="absolute -bottom-16 left-8 size-72 rounded-full bg-emerald-500/10 dark:bg-emerald-500/8 blur-[90px]" />
        </>
      )}
      {variant === "auth" && (
        <>
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[26rem] rounded-full bg-indigo-500/10 dark:bg-indigo-500/10 blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 size-72 rounded-full bg-amber-500/8 blur-[110px]" />
        </>
      )}

      {/* PCB Circuit Traces + Solder Pads Pattern */}
      <svg
        className="absolute inset-0 h-full w-full text-zinc-700 dark:text-zinc-300 opacity-[0.07] dark:opacity-[0.09]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={patternId}
            width="160"
            height="160"
            patternUnits="userSpaceOnUse"
          >
            {/* 45-degree PCB routing traces */}
            <path
              d="M0 32 H44 L64 52 H112 M16 112 H56 L84 84 H136 L152 100 H160"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M32 0 V24 L52 44 M96 0 V40 L76 60 V120 L92 136 V160"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Schematic Resistor Zigzag Symbol */}
            <path
              d="M112 52 L117 45 L123 59 L129 45 L135 59 L140 52 H160"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* PCB Solder Pads & Vias */}
            <circle cx="16" cy="112" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="64" cy="52" r="2.2" fill="currentColor" />
            <circle cx="96" cy="40" r="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="136" cy="84" r="2.2" fill="currentColor" />
            <circle cx="52" cy="44" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="76" cy="120" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </pattern>

          <radialGradient id={maskId} cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0.25" />
          </radialGradient>
        </defs>

        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Hero-only Analog Multimeter Dial Arc & Oscilloscope Signal Watermark */}
      {variant === "hero" && (
        <>
          {/* Faint Analog Meter Dial Arc (behind showcase on right) */}
          <svg
            viewBox="0 0 420 240"
            className="hidden lg:block absolute -top-8 right-0 w-[520px] h-auto text-amber-500/20 dark:text-amber-400/12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M40 210 A170 170 0 0 1 380 210"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 6"
            />
            <path
              d="M72 210 A138 138 0 0 1 348 210"
              stroke="currentColor"
              strokeWidth="1"
            />
            {/* Dial needle hint */}
            <line
              x1="210"
              y1="210"
              x2="296"
              y2="92"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="210" cy="210" r="6" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          {/* Subtle Dual-Channel Oscilloscope Sine Wave along bottom */}
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-20 sm:h-24 opacity-40 dark:opacity-30"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0 72 C 120 20, 240 120, 360 72 C 480 20, 600 120, 720 72 C 840 20, 960 120, 1080 72 C 1200 20, 1320 120, 1440 72"
              className="stroke-amber-500/25 dark:stroke-amber-400/20"
              strokeWidth="1.5"
            />
            <path
              d="M0 84 C 140 125, 280 40, 420 84 C 560 125, 700 40, 840 84 C 980 125, 1120 40, 1260 84 C 1350 112, 1400 72, 1440 84"
              className="stroke-emerald-500/20 dark:stroke-emerald-400/15"
              strokeWidth="1.25"
              strokeDasharray="5 5"
            />
          </svg>
        </>
      )}
    </div>
  );
}
