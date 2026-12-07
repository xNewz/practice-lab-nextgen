import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ShieldCheck,
  ArrowLeft,
  Mail,
  Lock,
  Database,
  UserCheck,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PdpaRightsPanel from "@/components/PdpaRightsPanel";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว (Privacy Policy - PDPA) | Practice-Lab",
  description:
    "นโยบายความเป็นส่วนตัว การคุ้มครองข้อมูลส่วนบุคคล (PDPA) ระยะเวลาจัดเก็บ สิทธิเจ้าของข้อมูล และช่องทางติดต่อ DPO ของแพลตฟอร์ม Practice-Lab",
};

export default function PrivacyPolicyPage() {
  const lastUpdated = "7 ธันวาคม 2026";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 -ml-2 gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              กลับหน้าหลัก
            </Button>
          </Link>
          <Link
            href="/terms"
            className="text-xs font-semibold text-indigo-500 hover:text-indigo-400 hover:underline"
          >
            ข้อกำหนดการใช้งาน (Terms of Use) →
          </Link>
        </div>

        <div className="bg-white/80 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-sm space-y-8">
          <div className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 text-xs font-semibold">
              <ShieldCheck className="size-4" />
              <span>Privacy Policy (PDPA Compliance)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              นโยบายความเป็นส่วนตัว (Privacy Policy)
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              แพลตฟอร์ม Practice-Lab (ptl.pargorn.com) • สอดคล้องตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) • อัปเดตล่าสุด: {lastUpdated}
            </p>
          </div>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <UserCheck className="size-4 text-indigo-400" />
              1. ข้อมูลส่วนบุคคลที่เราเก็บรวบรวม (Information We Collect)
            </h2>
            <p>
              เมื่อคุณสมัครสมาชิก เข้าสู่ระบบ หรือใช้งานแพลตฟอร์มการเรียนรู้ <strong>Practice-Lab</strong> เราเก็บรวบรวมข้อมูลส่วนบุคคลเท่าที่จำเป็น (Data Minimization) ดังนี้:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>ข้อมูลบัญชีผู้ใช้:</strong> ชื่อ-นามสกุล, อีเมล, รูปโปรไฟล์ (กรณีเข้าสู่ระบบด้วย Google OAuth) และบทบาทผู้ใช้งาน (ผู้เรียน ผู้สอน หรือผู้ดูแลระบบ)
              </li>
              <li>
                <strong>ข้อมูลกิจกรรมการเรียนรู้:</strong> การเข้าร่วมห้องเรียน คำตอบแบบฝึกหัด คะแนนสอบ EXP เหรียญรางวัล (Badges) และสถิติความก้าวหน้า
              </li>
              <li>
                <strong>ข้อมูลความปลอดภัย โหมดสอบ และความยินยอม:</strong> บันทึกเหตุการณ์ระหว่างสอบในโหมดสอบ (เช่น การสลับแท็บหรือออกจากโหมดเต็มจอ), IP Address เพื่อป้องกันการโจมตีระบบ และบันทึกประวัติการให้ความยินยอม/ถอนความยินยอม (Consent Logs)
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Database className="size-4 text-emerald-400" />
              2. ฐานทางกฎหมายและวัตถุประสงค์การใช้ข้อมูล (Legal Basis & Purposes)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>ฐานสัญญา (Contract):</strong> เพื่อสร้างบัญชี ยืนยันตัวตน ให้บริการห้องเรียนออนไลน์ ตรวจให้คะแนน และแสดงผลการเรียนแก่ตัวผู้เรียนและผู้สอนประจำห้องเรียน
              </li>
              <li>
                <strong>ฐานประโยชน์โดยชอบด้วยกฎหมาย (Legitimate Interest):</strong> เพื่อป้องกันการทุจริตระหว่างสอบ ป้องกันการสุ่มรหัสผ่าน (Brute Force) และรักษาเสถียรภาพของระบบ
              </li>
              <li>
                <strong>ฐานความยินยอม (Consent):</strong> สำหรับการส่งอีเมลแจ้งเตือนแบบฝึกหัด/ข่าวสาร และการใช้งานคุกกี้การตั้งค่า/วิเคราะห์การใช้งานที่ไม่ใช่คุกกี้จำเป็น (ซึ่งผู้ใช้สามารถเลือกไม่ยินยอมหรือถอนความยินยอมได้ตลอดเวลา)
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Clock className="size-4 text-amber-400" />
              3. ระยะเวลาการเก็บรักษาข้อมูล (Data Retention Period)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>ข้อมูลบัญชีและประวัติการเรียน:</strong> เก็บรักษาตลอดระยะเวลาที่บัญชีเปิดใช้งานอยู่ และจะดำเนินการลบหรือทำให้ไม่สามารถระบุตัวตนได้ทันทีเมื่อผู้ใช้ขอลบบัญชี (หรือภายใน 30 วันสำหรับการสำรองข้อมูลระบบ)
              </li>
              <li>
                <strong>บันทึกความปลอดภัยและ IP Address (System & Security Logs):</strong> เก็บรักษาเป็นระยะเวลา <strong>90 วัน</strong> เพื่อใช้ตรวจสอบความปลอดภัย (ยกเว้น IP ที่ถูกระงับถาวรตามเหตุความปลอดภัย)
              </li>
              <li>
                <strong>หลักฐานการให้ความยินยอม (Consent & PDPA Request Logs):</strong> เก็บรักษาไว้เป็นหลักฐานตามอายุความที่กฎหมายกำหนด
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Lock className="size-4 text-sky-400" />
              4. การใช้ข้อมูล Google OAuth คุกกี้ และการเปิดเผยข้อมูล
            </h2>
            <p>
              หากเข้าสู่ระบบด้วย <strong>Google</strong> ระบบจะขอเข้าถึงเฉพาะข้อมูลโปรไฟล์พื้นฐาน (ชื่อ อีเมล และรูปโปรไฟล์) เพื่อใช้ยืนยันตัวตนเท่านั้น เรา<strong>ไม่</strong>ขาย แลกเปลี่ยน หรือเปิดเผยข้อมูลส่วนบุคคลของคุณแก่บุคคลภายนอกเพื่อการตลาด และในห้องเรียนจะไม่เปิดเผยอีเมลของผู้เรียนคนอื่นให้เพื่อนร่วมชั้นเห็น
            </p>
            <p>
              ข้อมูลถูกจัดเก็บอย่างปลอดภัยบนโครงสร้างพื้นฐานของ <strong>Supabase (Region: Singapore)</strong> พร้อมการเข้ารหัสระหว่างส่งผ่าน (HTTPS/TLS) และ Row Level Security (RLS)
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <AlertTriangle className="size-4 text-red-400" />
              5. สิทธิของเจ้าของข้อมูลและการแจ้งเหตุข้อมูลรั่วไหล (Data Subject Rights & Breach Response)
            </h2>
            <p>
              ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) คุณมีสิทธิขอเข้าถึงและขอรับสำเนาข้อมูล (JSON Export), ขอแก้ไขข้อมูลให้ถูกต้อง, ขอลบหรือทำลายข้อมูล, ขอระงับหรือคัดค้านการประมวลผล และ<strong>ถอนความยินยอม</strong>ได้ตลอดเวลาโดยไม่กระทบต่อการประมวลผลที่เคยให้ความยินยอมไว้ก่อนหน้า
            </p>
            <p>
              <strong>มาตรการรับมือเหตุข้อมูลรั่วไหล:</strong> หากตรวจพบเหตุละเมิดข้อมูลส่วนบุคคลที่มีความเสี่ยงต่อสิทธิและเสรีภาพของผู้ใช้งาน ผู้ควบคุมข้อมูลจะแจ้งต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) ภายใน <strong>72 ชั่วโมง</strong> นับแต่ทราบเหตุ และแจ้งให้เจ้าของข้อมูลทราบพร้อมแนวทางเยียวยาโดยไม่ชักช้า
            </p>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 p-4 text-xs space-y-1">
              <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Mail className="size-3.5 text-indigo-400" />
                <span>ผู้ควบคุมข้อมูลส่วนบุคคล (Data Controller) & เจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล (DPO)</span>
              </div>
              <p>แพลตฟอร์ม Practice-Lab (https://ptl.pargorn.com)</p>
              <p>
                อีเมลติดต่อ:{" "}
                <a href="mailto:contact@pargorn.com" className="text-indigo-500 hover:underline font-semibold">
                  contact@pargorn.com
                </a>
              </p>
            </div>
          </section>

          <PdpaRightsPanel />
        </div>
      </div>
    </div>
  );
}
