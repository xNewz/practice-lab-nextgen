import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "แบบทดสอบอ่านค่าตัวต้านทานและมัลติมิเตอร์",
  description:
    "ทดสอบทักษะการอ่านรหัสสีตัวต้านทาน 4 แถบสี 5 แถบสี แบบสุ่ม และสเกลมัลติมิเตอร์แบบเข็มจับเวลา 10 ข้อ พร้อมสรุปคะแนนและเฉลยวิธีคำนวณครบทุกข้อ",
  alternates: { canonical: "/quiz" },
  openGraph: {
    title: "แบบทดสอบอ่านค่าตัวต้านทานและมัลติมิเตอร์ | Practice-Lab",
    description:
      "ฝึกทำแบบทดสอบอ่านรหัสสีตัวต้านทานและสเกลมัลติมิเตอร์จับเวลา 10 ข้อ พร้อมเฉลยวิธีคิด",
    url: "/quiz",
  },
};

export default function QuizLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
