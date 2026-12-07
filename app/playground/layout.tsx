import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ห้องจำลองต่อวงจรอิเล็กทรอนิกส์ (Circuit Playground)",
  description:
    "ทดลองต่อวงจรไฟฟ้าบน Breadboard ออนไลน์แบบ 2.5D วางตัวต้านทาน LED สวิตช์ แบตเตอรี่ 9V สายจัมเปอร์ และใช้มัลติมิเตอร์วัดแรงดัน-ความต้านทานแบบเรียลไทม์",
  alternates: { canonical: "/playground" },
  openGraph: {
    title: "ห้องจำลองต่อวงจรอิเล็กทรอนิกส์ (Circuit Playground) | Practice-Lab",
    description:
      "จำลองการต่อวงจรบน Breadboard ออนไลน์ พร้อมวัดค่าด้วยมัลติมิเตอร์แบบเข็มและตรวจจับกระแสเกิน",
    url: "/playground",
  },
};

export default function PlaygroundLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
