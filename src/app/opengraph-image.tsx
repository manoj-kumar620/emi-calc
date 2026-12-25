import { ImageResponse } from "next/og";

export const alt = "EMI Pilot — loan EMI calculator and planner";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #05080a 0%, #0b2a24 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "linear-gradient(135deg,#1fd1a0,#6aa6ff)" }} />
          <div style={{ fontSize: 40, fontWeight: 700 }}>EMI Pilot</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 76, fontWeight: 700, lineHeight: 1.05, display: "flex", flexDirection: "column" }}>
          <span>Take control of every</span>
          <span style={{ color: "#1fd1a0" }}>rupee of your loan.</span>
        </div>
        <div style={{ marginTop: 32, fontSize: 30, color: "#9fb3ad" }}>EMI schedule · Part-payment · Foreclosure · Credit health</div>
      </div>
    ),
    size,
  );
}
