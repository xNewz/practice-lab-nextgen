import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FileText, ArrowLeft, AlertCircle, BookOpen, ShieldAlert, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "ข้อกำหนดการใช้งาน (Terms of Use) | Practice-Lab",
  description: "ข้อกำหนดและเงื่อนไขการใช้งานแพลตฟอร์ม Practice-Lab",
};

export default function TermsOfUsePage() {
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
          <Link href="/privacy" className="text-xs font-semibold text-indigo-500 hover:text-indigo-400 hover:underline">
            นโยบายความเป็นส่วนตัว (Privacy Policy) →
          </Link>
        </div>

        <div className="bg-white/80 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-10 shadow-sm space-y-8">
          <div className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 text-xs font-semibold">
              <FileText className="size-4" />
              <span>Terms of Use</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              ข้อกำหนดการใช้งาน (Terms of Use)
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              แพลตฟอร์ม Practice-Lab (ptl.pargorn.com) • อัปเดตล่าสุด: {lastUpdated}
            </p>
          </div>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <BookOpen className="size-4 text-indigo-400" />
              1. การยอมรับข้อกำหนด (Acceptance of Terms)
            </h2>
            <p>
              การเข้าถึงหรือใช้งานแพลตฟอร์ม <strong>Practice-Lab</strong> ถือว่าคุณได้อ่าน เข้าใจ และตกลงที่จะปฏิบัติตามข้อกำหนดการใช้งานฉบับนี้ รวมถึง{" "}
              <Link href="/privacy" className="text-indigo-500 hover:underline font-semibold">
                นโยบายความเป็นส่วนตัว
              </Link>{" "}
              ของเรา หากคุณไม่เห็นด้วยกับข้อกำหนดใด กรุณาหยุดใช้งานแพลตฟอร์ม
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              2. ขอบเขตการให้บริการและบัญชีผู้ใช้งาน (Use of Service & Accounts)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>แพลตฟอร์มจัดทำขึ้นเพื่อสนับสนุนการเรียนรู้และการเรียนการสอนด้านการอ่านค่าตัวต้านทานและมัลติมิเตอร์</li>
              <li>ผู้ใช้งานต้องให้ข้อมูลที่ถูกต้องในการลงทะเบียน และดูแลความปลอดภัยของบัญชีและรหัสผ่านของตนเอง</li>
              <li>ผู้ใช้งานต้องไม่แอบอ้างตัวตนของผู้อื่น หรือเข้าถึงห้องเรียนและข้อมูลที่ตนไม่มีสิทธิ์</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <ShieldAlert className="size-4 text-amber-400" />
              3. ความซื่อสัตย์ทางวิชาการและข้อห้าม (Academic Integrity & Prohibited Conduct)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>ระหว่างการทำแบบทดสอบหรือโหมดสอบ (Exam Mode) ผู้เรียนต้องปฏิบัติตามกติกาที่ผู้สอนกำหนด และไม่พยายามหลีกเลี่ยงระบบตรวจจับการสลับหน้าจอหรือปลอมแปลงคำขอส่งคะแนน</li>
              <li>ห้ามโจมตีระบบ ส่งสแปม พยายามเจาะช่องโหว่ (Brute Force / Scraping / Unauthorized Access) หรือรบกวนการทำงานของเซิร์ฟเวอร์ ระบบอาจระงับ IP หรือบัญชีที่ตรวจพบพฤติกรรมผิดปกติโดยอัตโนมัติ</li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <AlertCircle className="size-4 text-sky-400" />
              4. การปรับปรุงบริการและข้อจำกัดความรับผิด (Service Availability & Disclaimer)
            </h2>
            <p>
              บริการนี้เปิดให้ใช้งานในสภาพปัจจุบัน ("as-is") เพื่อวัตถุประสงค์ทางการศึกษา ผู้ดูแลระบบขอสงวนสิทธิ์ในการปรับปรุง ปิดซ่อมบำรุงชั่วคราว (Maintenance Mode) หรือเปลี่ยนแปลงฟีเจอร์ของระบบได้ตามความเหมาะสม โดยไม่รับผิดชอบต่อความเสียหายทางอ้อมที่เกิดจากการหยุดชะงักของเครือข่ายหรือบริการภายนอก
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Mail className="size-4 text-indigo-400" />
              5. การติดต่อและแก้ไขข้อกำหนด (Changes & Contact)
            </h2>
            <p>
              เราอาจปรับปรุงข้อกำหนดการใช้งานเป็นครั้งคราวเพื่อให้สอดคล้องกับการพัฒนาแพลตฟอร์ม หากมีคำถามหรือข้อเสนอแนะ กรุณาติดต่อ{" "}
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
