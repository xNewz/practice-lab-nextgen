"use client";

import Link from "next/link";
import { ArrowLeft, Home, ZapOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-4 overflow-hidden relative">
      <ElectronicsBackdrop variant="auth" />

      <div className="max-w-lg w-full text-center space-y-6 relative z-10 animate-fade-in-up">

        <div className="space-y-3">
          <div className="inline-flex items-center justify-center gap-3">
            <div className="p-3 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
              <ZapOff className="size-7 text-amber-500" />
            </div>
            <h1 className="text-6xl sm:text-7xl font-black font-mono tracking-tight text-zinc-950 dark:text-zinc-50 select-none">
              404
            </h1>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            ไม่พบหน้าที่คุณค้นหา
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            ขออภัย หน้าเว็บที่คุณพยายามเข้าถึงอาจถูกย้าย ลบออก หรือพิมพ์ URL ไม่ถูกต้อง
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto h-11 px-6 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-bold text-sm rounded-xl gap-2 cursor-pointer">
              <Home className="size-4" />
              <span>กลับหน้าหลัก</span>
            </Button>
          </Link>

          <Button
            variant="outline"
            className="w-full sm:w-auto h-11 px-5 bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-semibold text-sm rounded-xl gap-2 cursor-pointer"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="size-4" />
            <span>ย้อนกลับ</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
