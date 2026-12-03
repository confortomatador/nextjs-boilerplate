import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

export const alt = "Echo Digital — Sua marca fala. O mundo ecoa.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#F5F5EA";
const INK = "#0A0A0A";
const LIME = "#C4E85B";
const SOFT = "#55554A";
const M = 56;

/** Local font files only (no network). A missing file degrades to whichever face is left, or the built-in default. */
async function font(file: Promise<Buffer>) {
  try {
    return await file;
  } catch {
    return null;
  }
}

/** Pixel cross: ink plus with a lime core, drawn with plain boxes. */
function PixelCross({ unit }: { unit: number }) {
  return (
    <div style={{ display: "flex", position: "relative", width: unit * 3, height: unit * 3 }}>
      <div style={{ position: "absolute", left: unit, top: 0, width: unit, height: unit * 3, background: INK }} />
      <div style={{ position: "absolute", left: 0, top: unit, width: unit * 3, height: unit, background: INK }} />
      <div style={{ position: "absolute", left: unit, top: unit, width: unit, height: unit, background: LIME }} />
    </div>
  );
}

export default async function Image() {
  const [serif, sans] = await Promise.all([
    // Paths are spelled out statically so the build traces only these two files (the image is prerendered).
    font(readFile(join(process.cwd(), "assets", "fonts", "InstrumentSerif-Regular.ttf"))),
    font(readFile(join(process.cwd(), "node_modules", "next", "dist", "compiled", "@vercel", "og", "Geist-Regular.ttf"))),
  ]);
  const display = serif ? "Instrument Serif" : undefined;
  const fonts = [
    // First entry is the default family: keep the grotesk first so small text uses it.
    ...(sans ? [{ name: "Geist", data: sans, style: "normal" as const, weight: 400 as const }] : []),
    ...(serif ? [{ name: "Instrument Serif", data: serif, style: "normal" as const, weight: 400 as const }] : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: PAPER,
          color: INK,
          padding: `0 ${M}px`,
        }}
      >
        {/* Header line */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 92, fontSize: 28, letterSpacing: -0.6 }}>
          <div style={{ display: "flex", alignItems: "flex-start" }}>
            <span>{BRAND.name}</span>
            <span style={{ fontSize: 17, marginLeft: 2, marginTop: 1 }}>®</span>
          </div>
          <span>Agência de marketing de influência</span>
        </div>
        <div style={{ display: "flex", height: 2, background: INK }} />

        {/* Statement */}
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: display,
              fontSize: serif ? 158 : 124,
              lineHeight: 1,
              letterSpacing: serif ? -2 : -5,
            }}
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              <PixelCross unit={30} />
              <span style={{ marginLeft: 28 }}>Sua marca fala.</span>
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span>O mundo ecoa.</span>
              <div style={{ display: "flex", marginLeft: 26, marginTop: 18, width: 104, height: 104, background: LIME }} />
            </div>
          </div>
        </div>

        {/* Footer line */}
        <div style={{ display: "flex", height: 2, background: INK }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 92, fontSize: 28, letterSpacing: -0.6 }}>
          <span>{BRAND.signature}</span>
          <span style={{ color: SOFT }}>{BRAND.instagram.digital.handle}</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fonts.length ? fonts : undefined,
    },
  );
}
