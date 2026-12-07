"use client";

import React, { useEffect, useState, useRef } from "react";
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
}

export default function MultimeterPreview({ range, pointerValue, onLoad }: MultimeterPreviewProps) {
  const [mounted, setMounted] = useState(false);
  const onLoadRef = useRef(onLoad);

  useEffect(() => {
    onLoadRef.current = onLoad;
  }, [onLoad]);

  useEffect(() => {
    setMounted(true);
    if (onLoadRef.current) {
      // Simulate loading for animation/ux if image doesn't fire load event quickly
      const t = setTimeout(() => onLoadRef.current?.(), 800);
      return () => clearTimeout(t);
    }
  }, [pointerValue, range]);

  const angle = computeMultimeterNeedleAngle(range, pointerValue);

  if (!mounted) return null;

  return (
    <div className="relative w-full max-w-sm mx-auto bg-zinc-100 rounded-lg shadow-inner overflow-hidden border-4 border-zinc-300">
      <div className="p-4 flex flex-col items-center">
        {/* Multimeter face/glass */}
        <div
          className="relative w-full bg-white rounded-t-3xl rounded-b-xl border border-zinc-200 shadow-sm overflow-hidden mt-2"
          style={{ aspectRatio: "600 / 335" }}
        >

          {/* Background Image */}
          <img
            src="/multimeter_bg.jpg"
            alt="Multimeter Scale"
            className="relative z-0 block w-full h-auto pointer-events-none select-none"
            onLoad={onLoad}
          />

          {/* Calibrated Needle rotating around true dial arc center */}
          <div
            className="absolute w-[2px] bg-red-500 origin-bottom z-10 transition-transform duration-1000 ease-out shadow-[0_0_2px_rgba(0,0,0,0.5)]"
            style={{
              left: `${MULTIMETER_DIAL_GEOMETRY.pivotLeftPct}%`,
              bottom: `${MULTIMETER_DIAL_GEOMETRY.pivotBottomPct}%`,
              height: `${MULTIMETER_DIAL_GEOMETRY.needleHeightPct}%`,
              transform: `translateX(-50%) rotate(${angle}deg)`,
            }}
          >
            {/* Needle tip */}
            <div className="absolute -top-1 -left-[1px] w-[4px] h-4 bg-red-600" style={{ clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)' }} />
          </div>
        </div>

        {/* Selected Range Display */}
        <div className="mt-4 w-full bg-zinc-100 dark:bg-zinc-800 px-4 py-2 rounded-xl text-center border-2 border-zinc-300 dark:border-zinc-700 shadow-md">
          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest mb-0.5">ย่านวัด</div>
          <div className={cn(
            "text-xl font-black font-mono",
            range.type === "OHM" ? "text-blue-400" : "text-emerald-400"
          )}>
            {range.name}
          </div>
        </div>

      </div>
    </div>
  );
}
