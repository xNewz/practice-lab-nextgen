import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ห้องเรียนของฉัน",
  robots: { index: false, follow: false },
};

export default function ClassroomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
