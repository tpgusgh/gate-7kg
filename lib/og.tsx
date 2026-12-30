import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const og = (top: string, big: string, bottom: string, color = "#14181a") =>
  new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffc814", color: "#14181a", padding: 64, borderBottom: "36px solid #14181a" }}>
      <div style={{ fontSize: 46 }}>{top}</div>
      <div style={{ fontSize: 118, fontWeight: 700, color, letterSpacing: -4, lineHeight: 1.1 }}>{big}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 40 }}><span>{bottom}</span><span>게이트 앞 7kg</span></div>
    </div>,
    ogSize,
  );
