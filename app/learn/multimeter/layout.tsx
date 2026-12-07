import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "บทเรียนอ่านสเกลมัลติมิเตอร์แบบเข็ม",
  description:
    "ฝึกอ่านค่าสเกลมัลติมิเตอร์แบบเข็ม (Analog Multimeter) ทั้งย่านวัดแรงดันไฟตรง DCV ไฟสลับ ACV กระแส DCmA และความต้านทาน Ω พร้อมตัวจำลองเข็มแบบโต้ตอบ",
  alternates: { canonical: "/learn/multimeter" },
  openGraph: {
    title: "บทเรียนอ่านสเกลมัลติมิเตอร์แบบเข็ม | Practice-Lab",
    description:
      "เรียนรู้การอ่านสเกลมัลติมิเตอร์แบบเข็มทุกย่านวัด พร้อมจำลองการตั้งสวิตช์และอ่านค่าเข็ม",
    url: "/learn/multimeter",
  },
};

export default function MultimeterLearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
