import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck, ArrowLeft, Mail, Lock, Database, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว (Privacy Policy) | Practice-Lab",
  description: "นโยบายความเป็นส่วนตัวและการคุ้มครองข้อมูลส่วนบุคคลของแพลตฟอร์ม Practice-Lab",
};

export default function PrivacyPolicyPage() {
  const lastUpdated = "7 ธันวาคม 2026";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 -ml-2 gap-1.5 cursor-pointer">
              <ArrowLeft className="size-4" />
              กลับหน้าหลัก
            </Button>
          </Link>
          <Link href="/terms" className="text-xs font-semibold text-indigo-500 hover:text-indigo-400 hover:underline">
            ข้อกำหนดการใช้งาน (Terms of Use) →
          </Link>
        </div>

        <div className="bg-white/80 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-sm space-y-8">
          <div className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 text-xs font-semibold">
              <ShieldCheck className="size-4" />
              <span>Privacy Policy</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              นโยบายความเป็นส่วนตัว (Privacy Policy)
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              แพลตฟอร์ม Practice-Lab (ptl.pargorn.com) • อัปเดตล่าสุด: {lastUpdated}
            </p>
          </div>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <UserCheck className="size-4 text-indigo-400" />
              1. ข้อมูลที่เราเก็บรวบรวม (Information We Collect)
            </h2>
            <p>
              เมื่อคุณสมัครสมาชิก เข้าสู่ระบบ หรือใช้งานแพลตฟอร์มการเรียนรู้ <strong>Practice-Lab</strong> เราอาจเก็บรวบรวมข้อมูลเท่าที่จำเป็นต่อการให้บริการทางการศึกษา ดังนี้:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>ข้อมูลบัญชีผู้ใช้:</strong> ชื่อ-นามสกุล, อีเมล, รูปโปรไฟล์ (กรณีเข้าสู่ระบบด้วย Google OAuth) และบทบาทผู้ใช้งาน (ผู้เรียน ผู้สอน หรือผู้ดูแลระบบ)
              </li>
              <li>
                <strong>ข้อมูลกิจกรรมการเรียนรู้:</strong> การเข้าร่วมห้องเรียน คำตอบแบบฝึกหัด คะแนนสอบ EXP เหรียญรางวัล (Badges) และสถิติความก้าวหน้า
              </li>
              <li>
                <strong>ข้อมูลความปลอดภัยและโหมดสอบ:</strong> บันทึกเหตุการณ์ระหว่างทำข้อสอบ (เช่น การสลับแท็บหรือออกจากโหมดเต็มจอในโหมดสอบ) และข้อมูล IP/Log สำหรับป้องกันการโจมตีหรือการเข้าใช้งานโดยมิชอบ
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Database className="size-4 text-emerald-400" />
              2. วัตถุประสงค์ในการใช้ข้อมูล (How We Use Your Data)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>ยืนยันตัวตนและรักษาความปลอดภัยของบัญชีผู้ใช้งาน (Authentication & Session Management)</li>
              <li>ให้บริการห้องเรียนออนไลน์ การตรวจให้คะแนนอัตโนมัติ และการแจ้งเตือนงานที่ได้รับมอบหมายทางอีเมล</li>
              <li>แสดงผลคะแนนและประวัติการทำแบบฝึกหัดแก่ผู้เรียนและผู้สอนในห้องเรียนที่เกี่ยวข้อง</li>
              <li>ป้องกันการทุจริตระหว่างการสอบและรักษาเสถียรภาพและความปลอดภัยของระบบ</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Lock className="size-4 text-sky-400" />
              3. การใช้ข้อมูล Google OAuth และการจัดเก็บข้อมูล (Google User Data & Storage)
            </h2>
            <p>
              หากคุณเลือกเข้าสู่ระบบด้วย <strong>Google</strong> ระบบจะขอเข้าถึงเฉพาะข้อมูลโปรไฟล์พื้นฐาน (ชื่อ อีเมล และรูปโปรไฟล์) เพื่อสร้างหรือเชื่อมต่อบัญชีของคุณเท่านั้น เรา<strong>ไม่</strong>นำข้อมูลของคุณไปขาย แลกเปลี่ยน หรือเปิดเผยต่อบุคคลภายนอกเพื่อวัตถุประสงค์ทางการตลาด
            </p>
            <p>
              ข้อมูลและรหัสเซสชันถูกจัดเก็บอย่างปลอดภัยบนโครงสร้างพื้นฐานของ <strong>Supabase (PostgreSQL & Auth)</strong> พร้อมการเข้ารหัสระหว่างส่งผ่าน (HTTPS/TLS) และการควบคุมสิทธิ์ระดับแถวข้อมูล (Row Level Security) รวมถึงการใช้ Cookie ที่จำเป็นต่อการรักษาสถานะการเข้าสู่ระบบเท่านั้น
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              4. สิทธิของเจ้าของข้อมูล (Your Rights & Data Deletion)
            </h2>
            <p>
              ผู้ใช้งานสามารถแก้ไขชื่อ อีเมล หรือรหัสผ่านได้ด้วยตนเองผ่านเมนูแก้ไขข้อมูลส่วนตัว และสามารถร้องขอเข้าถึงหรือลบบัญชีพร้อมข้อมูลที่เกี่ยวข้องออกจากระบบได้ตลอดเวลาโดยติดต่อผู้ดูแลระบบผ่านอีเมลด้านล่าง
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Mail className="size-4 text-indigo-400" />
              5. ช่องทางการติดต่อ (Contact Us)
            </h2>
            <p>
              หากมีข้อสงสัยเกี่ยวกับนโยบายความเป็นส่วนตัวหรือต้องการขอลบข้อมูล กรุณาติดต่อ:
              <br />
              อีเมล:{" "}
              <a href="mailto:contact@pargorn.com" className="text-indigo-500 hover:underline font-semibold">
                contact@pargorn.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
