import type { Metadata } from "next";
import CircuitPlayground from "@/components/CircuitPlayground";

export const metadata: Metadata = {
  title: "Circuit Playground (ต่อวงจรเสมือนจริง) | Practice-Lab",
  description:
    "พื้นที่ทดลองต่อวงจรบน Breadboard เสมือนจริง พร้อมตัวต้านทาน 4 แถบสี LED สวิตช์ แหล่งจ่ายไฟ DC และมิเตอร์เข็ม PL-360 วัดแรงดัน กระแส และความต้านทานแบบเรียลไทม์",
};

export default function PlaygroundPage() {
  return <CircuitPlayground />;
}
