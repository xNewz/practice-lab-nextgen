import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ศูนย์เครื่องมือคำนวณอิเล็กทรอนิกส์ (Electronics Toolkit)",
  description:
    "เครื่องคิดเลขอิเล็กทรอนิกส์ออนไลน์ฟรี: กฎของโอห์ม (V = I × R) และกำลังไฟฟ้า, ตัวต้านทานอนุกรม-ขนาน, คำนวณตัวต้านทานต่ออนุกรม LED พร้อมแถบสีมาตรฐาน E24 และวงจรแบ่งแรงดัน (Voltage Divider)",
  alternates: { canonical: "/tools" },
  openGraph: {
    title: "ศูนย์เครื่องมือคำนวณอิเล็กทรอนิกส์ (Electronics Toolkit) | Practice-Lab",
    description:
      "รวมเครื่องมือคำนวณอิเล็กทรอนิกส์ที่ใช้งานจริง: กฎของโอห์ม, R อนุกรม-ขนาน, R สำหรับ LED และ Voltage Divider",
    url: "/tools",
  },
};

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
