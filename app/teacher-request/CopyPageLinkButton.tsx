"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Link2 } from "lucide-react";

export default function CopyPageLinkButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      className="h-9 px-3.5 rounded-xl border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-950/70 text-xs font-semibold gap-1.5 cursor-pointer shrink-0"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-emerald-500" />
          <span className="text-emerald-600 dark:text-emerald-400">
            คัดลอกลิงก์แล้ว
          </span>
        </>
      ) : (
        <>
          <Link2 className="size-3.5 text-indigo-500" />
          <span>คัดลอกลิงก์แบบฟอร์ม</span>
        </>
      )}
    </Button>
  );
}
