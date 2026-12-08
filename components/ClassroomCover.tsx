import React from "react";

interface CoverPalette {
  gradientClass: string;
  glowColor: string;
  traceColor: string;
  waveColor: string;
  nodeColor: string;
  resistorStroke: string;
}

const COVER_PALETTES: CoverPalette[] = [
  {
    gradientClass: "from-zinc-900 via-indigo-950 to-zinc-950",
    glowColor: "#6366f1",
    traceColor: "#818cf8",
    waveColor: "#34d399",
    nodeColor: "#fbbf24",
    resistorStroke: "#6366f1",
  },
  {
    gradientClass: "from-zinc-900 via-sky-950 to-zinc-950",
    glowColor: "#0ea5e9",
    traceColor: "#38bdf8",
    waveColor: "#a78bfa",
    nodeColor: "#fbbf24",
    resistorStroke: "#0ea5e9",
  },
  {
    gradientClass: "from-zinc-900 via-emerald-950 to-zinc-950",
    glowColor: "#10b981",
    traceColor: "#34d399",
    waveColor: "#38bdf8",
    nodeColor: "#fbbf24",
    resistorStroke: "#10b981",
  },
  {
    gradientClass: "from-zinc-900 via-violet-950 to-zinc-950",
    glowColor: "#8b5cf6",
    traceColor: "#a78bfa",
    waveColor: "#34d399",
    nodeColor: "#f59e0b",
    resistorStroke: "#8b5cf6",
  },
  {
    gradientClass: "from-zinc-900 via-amber-950/90 to-zinc-950",
    glowColor: "#f59e0b",
    traceColor: "#fbbf24",
    waveColor: "#38bdf8",
    nodeColor: "#34d399",
    resistorStroke: "#f59e0b",
  },
];

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getClassroomCoverPalette(seed: string): CoverPalette {
  return COVER_PALETTES[hashSeed(seed) % COVER_PALETTES.length];
}

export function ClassroomCoverArtwork({
  seed,
  compact = false,
}: {
  seed: string;
  compact?: boolean;
}) {
  const palette = getClassroomCoverPalette(seed);
  const gradId = `cr-glow-${hashSeed(seed)}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 200"
      className={
        compact
          ? "pointer-events-none absolute right-0 top-0 h-full w-auto opacity-30 group-hover:opacity-45 transition-opacity select-none"
          : "pointer-events-none absolute right-0 top-0 h-full w-auto opacity-25 sm:opacity-35 select-none"
      }
      fill="none"
    >
      <circle cx="340" cy="45" r="78" fill={`url(#${gradId})`} />
      {/* Circuit traces */}
      <path
        d="M40 155 H130 L155 130 H230 M190 130 V90 L215 65 H310 M265 155 H360"
        stroke={palette.traceColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="130" cy="155" r="4" fill={palette.traceColor} />
      <circle cx="230" cy="130" r="4" fill={palette.nodeColor} />
      <circle cx="310" cy="65" r="4" fill={palette.waveColor} />
      {/* Stylized Resistor */}
      <rect
        x="245"
        y="102"
        width="110"
        height="36"
        rx="14"
        fill="#27272a"
        stroke={palette.resistorStroke}
        strokeWidth="2"
      />
      <rect x="266" y="103" width="9" height="34" fill="#f59e0b" />
      <rect x="284" y="103" width="9" height="34" fill="#8b5cf6" />
      <rect x="302" y="103" width="9" height="34" fill="#ef4444" />
      <rect x="328" y="103" width="9" height="34" fill="#eab308" />
      <line x1="215" y1="120" x2="245" y2="120" stroke="#94a3b8" strokeWidth="3" />
      <line x1="355" y1="120" x2="390" y2="120" stroke="#94a3b8" strokeWidth="3" />
      {/* Oscilloscope sine wave */}
      <path
        d="M120 55 Q140 20 160 55 T200 55 T240 55"
        stroke={palette.waveColor}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <defs>
        <radialGradient
          id={gradId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(340 45) rotate(90) scale(78)"
        >
          <stop stopColor={palette.glowColor} stopOpacity="0.6" />
          <stop offset="1" stopColor={palette.glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}
