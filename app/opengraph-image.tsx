import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";

export const alt =
  "Practice-Lab — ฝึกอ่านค่าตัวต้านทาน มัลติมิเตอร์ และห้องต่อวงจรออนไลน์";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090b",
          backgroundImage:
            "radial-gradient(circle at 18% 20%, rgba(245, 158, 11, 0.22), transparent 45%), radial-gradient(circle at 85% 75%, rgba(16, 185, 129, 0.18), transparent 45%)",
          color: "#fafafa",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 20px",
              borderRadius: "999px",
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.14)",
              fontSize: "20px",
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                backgroundColor: "#10b981",
              }}
            />
            <span>{SITE_NAME.toUpperCase()}</span>
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              fontSize: "18px",
              color: "#a1a1aa",
            }}
          >
            <span>IEC 60062</span>
            <span>•</span>
            <span>Analog Multimeter</span>
            <span>•</span>
            <span>Circuit Playground</span>
          </div>
        </div>

        {/* Center Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            marginTop: "24px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Electronics Practice Lab</span>
            <span style={{ color: "#f59e0b" }}>
              Resistor • Multimeter • Breadboard
            </span>
          </div>

          <div
            style={{
              fontSize: "26px",
              color: "#a1a1aa",
              maxWidth: "900px",
              lineHeight: 1.4,
            }}
          >
            Interactive 4 &amp; 5-Band Resistor Color Code, Analog Multimeter
            Scale, Live Circuit Simulator, and Real-Time Classroom Exams.
          </div>
        </div>

        {/* Bottom Resistor Visual Accent */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "28px",
            borderTop: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          {/* Minimal 4-Band Resistor Graphic */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: "70px",
                height: "10px",
                backgroundColor: "#a1a1aa",
                borderRadius: "4px 0 0 4px",
              }}
            />
            <div
              style={{
                width: "220px",
                height: "54px",
                backgroundColor: "#e6be8a",
                borderRadius: "20px",
                border: "2px solid #92400e",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-around",
                padding: "0 24px",
              }}
            >
              <div style={{ width: "16px", height: "50px", backgroundColor: "#7B3F00" }} />
              <div style={{ width: "16px", height: "50px", backgroundColor: "#000000" }} />
              <div style={{ width: "16px", height: "50px", backgroundColor: "#EF6C00" }} />
              <div style={{ width: "16px", height: "50px", backgroundColor: "#D4AF37", marginLeft: "18px" }} />
            </div>
            <div
              style={{
                width: "70px",
                height: "10px",
                backgroundColor: "#a1a1aa",
                borderRadius: "0 4px 4px 0",
              }}
            />
          </div>

          <div
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#e4e4e7",
            }}
          >
            10 kΩ ±5% • Free Interactive Learning
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
