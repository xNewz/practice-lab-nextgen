import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "บทเรียนอ่านค่ารหัสสีตัวต้านทาน 4-5 แถบ",
  description:
    "เรียนรู้วิธีอ่านค่าแถบสีตัวต้านทานแบบ 4 แถบสีและ 5 แถบสี พร้อมตารางรหัสสีตามมาตรฐาน IEC 60062 เครื่องมือทดลองเลือกสี และตัวอย่างโจทย์แบบโต้ตอบ",
  alternates: { canonical: "/learn" },
  openGraph: {
    title: "บทเรียนอ่านค่ารหัสสีตัวต้านทาน 4-5 แถบ | Practice-Lab",
    description:
      "ตารางรหัสสีตัวต้านทาน 4 แถบและ 5 แถบ พร้อมเครื่องมือจำลองและตัวอย่างคำนวณแบบเข้าใจง่าย",
    url: "/learn",
  },
};

export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
