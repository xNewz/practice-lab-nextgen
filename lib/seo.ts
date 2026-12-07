export const SITE_NAME = "Practice-Lab";

export const SITE_TITLE =
  "Practice-Lab — ฝึกอ่านค่าตัวต้านทาน มัลติมิเตอร์ และห้องต่อวงจรออนไลน์";

export const SITE_DESCRIPTION =
  "แพลตฟอร์มฝึกปฏิบัติงานอิเล็กทรอนิกส์พื้นฐานออนไลน์ เรียนรู้และทดสอบการอ่านรหัสสีตัวต้านทาน 4-5 แถบ การอ่านสเกลมัลติมิเตอร์แบบเข็ม ห้องจำลองต่อวงจร Breadboard และระบบห้องเรียนคุมสอบสดสำหรับนักเรียนและผู้สอน";

export const SITE_KEYWORDS = [
  "Practice-Lab",
  "อ่านค่าตัวต้านทาน",
  "รหัสสีตัวต้านทาน",
  "ตัวต้านทาน 4 แถบสี",
  "ตัวต้านทาน 5 แถบสี",
  "คำนวณตัวต้านทาน",
  "แบบทดสอบตัวต้านทาน",
  "อ่านค่ามัลติมิเตอร์",
  "มัลติมิเตอร์แบบเข็ม",
  "ฝึกอ่านสเกลมัลติมิเตอร์",
  "จำลองต่อวงจรไฟฟ้า",
  "Breadboard ออนไลน์",
  "อิเล็กทรอนิกส์พื้นฐาน",
  "resistor color code",
  "resistor calculator",
  "analog multimeter simulator",
  "circuit playground",
];

export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");

  return envUrl.replace(/\/+$/, "");
}
