import React from "react";
import { BADGES } from "@/lib/gamification";
import { cn } from "@/lib/utils";

interface BadgeIconProps {
  badgeId: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  locked?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BadgeIconProps["size"]>, string> = {
  xs: "size-4",
  sm: "size-6",
  md: "size-10",
  lg: "size-12",
  xl: "size-16",
};

export function BadgeIcon({
  badgeId,
  size = "md",
  locked = false,
  className,
}: BadgeIconProps) {
  const config = BADGES[badgeId];
  if (!config) return null;

  return (
    <img
      src={config.image}
      alt={config.nameTh}
      draggable={false}
      className={cn(
        "object-contain select-none shrink-0 transition-transform",
        SIZE_CLASSES[size],
        locked
          ? "grayscale opacity-45"
          : "drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]",
        className
      )}
    />
  );
}
