"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GraduationCap } from "lucide-react";

interface TeacherRequestTriggerProps {
  children?: React.ReactNode;
  className?: string;
  defaultName?: string;
  defaultEmail?: string;
  variant?: "default" | "outline" | "ghost" | "link";
  size?: "default" | "sm" | "lg";
}

export function TeacherRequestTrigger({
  children,
  className,
  variant = "outline",
  size = "sm",
}: TeacherRequestTriggerProps) {
  if (variant === "link") {
    return (
      <Link
        href="/teacher-request"
        className={
          className ||
          "text-indigo-500 hover:text-indigo-400 font-semibold hover:underline cursor-pointer"
        }
      >
        {children || "ขอเปิดสิทธิ์ผู้สอน"}
      </Link>
    );
  }

  return (
    <Link href="/teacher-request" className="inline-block w-full sm:w-auto">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
      >
        {children || (
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap className="size-3.5" />
            <span>ขอเปิดสิทธิ์ผู้สอน</span>
          </span>
        )}
      </Button>
    </Link>
  );
}
