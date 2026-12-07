"use client";

import React, { useEffect, useState } from "react";
import { Delete, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";

/** Hook that tracks whether the viewport is below Tailwind `lg` (< 1024px). */
export function useIsMobileViewport() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isMobile;
}

interface AnswerKeypadProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  useNativeKeyboard: boolean;
  onToggleNativeKeyboard: () => void;
}

export default function AnswerKeypad({
  value,
  onChange,
  disabled = false,
  useNativeKeyboard,
  onToggleNativeKeyboard,
}: AnswerKeypadProps) {
  const handleKey = (key: string) => {
    if (disabled) return;

    if (key === "CLEAR") {
      onChange("");
      return;
    }
    if (key === "BACK") {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === "k" || key === "M") {
      if (!value) return;
      if (value.endsWith(key)) {
        onChange(value.slice(0, -1));
        return;
      }
      if (value.endsWith("k") || value.endsWith("M")) {
        onChange(value.slice(0, -1) + key);
        return;
      }
      onChange(value + key);
      return;
    }
    if (key === ".") {
      if (value.includes(".") || value.endsWith("k") || value.endsWith("M")) {
        return;
      }
      onChange(value ? `${value}.` : "0.");
      return;
    }

    // Digits / 00: if unit suffix is already attached, insert digits before suffix
    if (value.endsWith("k") || value.endsWith("M")) {
      const suffix = value.slice(-1);
      const base = value.slice(0, -1);
      onChange(base + key + suffix);
      return;
    }

    onChange(value + key);
  };

  if (useNativeKeyboard) {
    return (
      <div className="lg:hidden flex justify-end">
        <button
          type="button"
          onClick={onToggleNativeKeyboard}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer py-1"
        >
          <Keyboard className="size-3.5" />
          <span>กลับไปใช้แป้นตัวเลขในจอ</span>
        </button>
      </div>
    );
  }

  const keyBtnClass =
    "h-11 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-[0.96] font-mono font-bold text-base text-zinc-900 dark:text-zinc-100 shadow-xs transition-all cursor-pointer select-none disabled:opacity-50";

  return (
    <div className="lg:hidden space-y-2 pt-1 select-none">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-500 dark:text-zinc-400 font-medium">
          แป้นตัวเลขในจอ (ไม่ต้องเปิดคีย์บอร์ด)
        </span>
        <button
          type="button"
          onClick={onToggleNativeKeyboard}
          className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium cursor-pointer"
        >
          <Keyboard className="size-3" />
          <span>คีย์บอร์ดเครื่อง</span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-950/70 p-2">
        {/* Row 1 */}
        {["7", "8", "9"].map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => handleKey(d)}
            className={keyBtnClass}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || !value}
          onClick={() => handleKey("BACK")}
          aria-label="ลบตัวอักษรล่าสุด"
          className={cn(
            keyBtnClass,
            "flex items-center justify-center bg-red-500/10 dark:bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-500/20"
          )}
        >
          <Delete className="size-4.5" />
        </button>

        {/* Row 2 */}
        {["4", "5", "6"].map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => handleKey(d)}
            className={keyBtnClass}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || !value}
          onClick={() => handleKey("k")}
          className={cn(
            keyBtnClass,
            "flex flex-col items-center justify-center leading-none border-amber-500/30",
            value.endsWith("k")
              ? "bg-amber-500 text-zinc-950 border-amber-500"
              : "bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
          )}
        >
          <span className="text-sm font-black">k</span>
          <span className="text-[9px] font-sans opacity-80">พัน</span>
        </button>

        {/* Row 3 */}
        {["1", "2", "3"].map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => handleKey(d)}
            className={keyBtnClass}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || !value}
          onClick={() => handleKey("M")}
          className={cn(
            keyBtnClass,
            "flex flex-col items-center justify-center leading-none border-emerald-500/30",
            value.endsWith("M")
              ? "bg-emerald-500 text-zinc-950 border-emerald-500"
              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
          )}
        >
          <span className="text-sm font-black">M</span>
          <span className="text-[9px] font-sans opacity-80">ล้าน</span>
        </button>

        {/* Row 4 */}
        <button
          type="button"
          disabled={disabled || !value}
          onClick={() => handleKey("CLEAR")}
          className={cn(
            keyBtnClass,
            "text-xs font-sans font-bold text-zinc-500 dark:text-zinc-400"
          )}
        >
          ล้าง
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleKey("0")}
          className={keyBtnClass}
        >
          0
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleKey(".")}
          className={keyBtnClass}
        >
          .
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleKey("00")}
          className={cn(keyBtnClass, "text-sm")}
        >
          00
        </button>
      </div>
    </div>
  );
}
