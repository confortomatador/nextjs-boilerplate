import { ImageResponse } from "next/og";

export const alt = "Echo Digital — Nós fazemos sua marca ecoar.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const rings = [120, 200, 290, 390];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0A0A0A", color: "#F2F1DC", position: "relative", padding: 72, flexDirection: "column", justifyContent: "space-between" }}>
        {rings.map((r, i) => (
          <div key={r} style={{ position: "absolute", left: 880 - r, top: 315 - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `${i === 1 ? 3 : 1.5}px dashed rgba(196,232,91,${0.7 - i * 0.14})` }} />
        ))}
        <div style={{ position: "absolute", left: 862, top: 297, width: 36, height: 36, display: "flex" }}>
          <div style={{ position: "absolute", left: 12, top: 0, width: 12, height: 36, background: "#C4E85B" }} />
          <div style={{ position: "absolute", left: 0, top: 12, width: 36, height: 12, background: "#C4E85B" }} />
        </div>
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 6, color: "#C4E85B" }}>ECHO DIGITAL</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, fontWeight: 800, lineHeight: 0.95, letterSpacing: -4 }}>
          <span>Sua marca fala.</span>
          <span style={{ color: "#C4E85B" }}>O mundo ecoa.</span>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "rgba(242,241,220,0.75)" }}>Agência de marketing de influência · Nós fazemos sua marca ecoar.</div>
      </div>
    ),
    size,
  );
}
