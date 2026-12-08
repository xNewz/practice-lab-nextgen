"use client";

import React, { useEffect, useState } from "react";
import {
  COLOR_MAP,
  digits,
  multipliers,
  tolerances,
} from "@/lib/resistor";
import { RotateCcw } from "lucide-react";

const SWATCH_HEX: Record<string, string> = {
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
  gold: "#d4af37",
  silver: "#cbd5e1",
};

interface ResistorBandPickerProps {
  bandCount: 4 | 5;
  selectedBands: string[];
  onChange: (bands: string[]) => void;
  questionKey?: string | number;
}

export default function ResistorBandPicker({
  bandCount,
  selectedBands,
  onChange,
  questionKey,
}: ResistorBandPickerProps) {
  const [activeBand, setActiveBand] = useState(0);

  // Reset active band pointer whenever the question changes
  useEffect(() => {
    setActiveBand(0);
  }, [questionKey, bandCount]);

  const bandLabels =
    bandCount === 5
      ? [
          { short: "แถบ 1", role: "หลักที่ 1" },
          { short: "แถบ 2", role: "หลักที่ 2" },
          { short: "แถบ 3", role: "หลักที่ 3" },
          { short: "แถบ 4", role: "ตัวคูณ" },
          { short: "แถบ 5", role: "คลาดเคลื่อน" },
        ]
      : [
          { short: "แถบ 1", role: "หลักที่ 1" },
          { short: "แถบ 2", role: "หลักที่ 2" },
          { short: "แถบ 3", role: "ตัวคูณ" },
          { short: "แถบ 4", role: "คลาดเคลื่อน" },
        ];

  const getAllowedColors = (bandIdx: number): readonly string[] => {
    if (bandIdx === 0) return digits.slice(1); // First digit cannot be black
    if (bandCount === 5) {
      if (bandIdx === 1 || bandIdx === 2) return digits;
      if (bandIdx === 3) return multipliers;
      return tolerances;
    } else {
      if (bandIdx === 1) return digits;
      if (bandIdx === 2) return multipliers;
      return tolerances;
    }
  };

  const allowedColors = getAllowedColors(activeBand);

  const handleSelectColor = (color: string) => {
    const next = Array.from({ length: bandCount }, (_, idx) =>
      idx === activeBand ? color : selectedBands[idx] || ""
    );
    onChange(next);

    // Auto-advance to the next band for fast, smooth selection
    if (activeBand < bandCount - 1) {
      setActiveBand(activeBand + 1);
    }
  };

  const handleReset = () => {
    onChange(Array(bandCount).fill(""));
    setActiveBand(0);
  };

  return (
    <div className="space-y-3">
      {/* Band Stepper Tabs */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          เลือกตำแหน่งแถบสี ({bandLabels[activeBand]?.short}:{" "}
          <span className="text-indigo-600 dark:text-indigo-400">
            {bandLabels[activeBand]?.role}
          </span>
          )
        </span>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer transition-colors"
        >
          <RotateCcw className="size-3" />
          <span>ล้างสี</span>
        </button>
      </div>

      <div
        className={`grid gap-1.5 ${
          bandCount === 5 ? "grid-cols-5" : "grid-cols-4"
        }`}
      >
        {bandLabels.map((meta, idx) => {
          const picked = selectedBands[idx] || "";
          const info = COLOR_MAP[picked];
          const isActive = activeBand === idx;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveBand(idx)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-center transition-all cursor-pointer min-w-0 ${
                isActive
                  ? "border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/40 shadow-xs"
                  : picked
                    ? "border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/80 hover:border-zinc-400 dark:hover:border-zinc-600"
                    : "border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-950/40 hover:border-zinc-400"
              }`}
            >
              <span
                className={`text-[10px] font-semibold leading-none ${
                  isActive
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {meta.short}
              </span>
              <div className="inline-flex items-center justify-center gap-1 min-w-0 max-w-full">
                {picked ? (
                  <span
                    className="size-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                    style={{
                      backgroundColor: SWATCH_HEX[picked] || info?.hex || "#000",
                    }}
                  />
                ) : (
                  <span className="size-2.5 rounded-full border border-dashed border-zinc-400 dark:border-zinc-600 shrink-0" />
                )}
                <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {picked ? info?.nameTh || picked : "เลือก"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Color Swatch Palette for Active Band */}
      <div
        className={`grid gap-2 pt-1 ${
          allowedColors.length <= 2 ? "grid-cols-2" : "grid-cols-3"
        }`}
      >
        {allowedColors.map((color) => {
          const info = COLOR_MAP[color];
          const isSelected = selectedBands[activeBand] === color;
          return (
            <button
              key={color}
              type="button"
              onClick={() => handleSelectColor(color)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                isSelected
                  ? "border-indigo-500 bg-indigo-500/15 ring-1 ring-indigo-500/40"
                  : "border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/70 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
              }`}
            >
              <span
                className="size-4 rounded-full border border-black/20 dark:border-white/25 shrink-0 shadow-xs"
                style={{
                  backgroundColor: SWATCH_HEX[color] || info?.hex || "#000",
                }}
              />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                {info?.nameTh || color}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
