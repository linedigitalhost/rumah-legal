import { ImageResponse } from "next/og";

// Gambar pratinjau saat tautan dibagikan (WhatsApp, Facebook, LinkedIn). Dibuat saat build.
export const alt = "Rumah Legal Indonesia — Konsultan Hukum, Pajak, Bisnis & Properti, Banjarmasin";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "80px 96px",
        background: "#0B1F3A",
        color: "#F8F5EF",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 100,
          width: 1,
          height: 630,
          background: "rgba(184,151,90,0.35)",
        }}
      />
      <div style={{ fontSize: 26, letterSpacing: 8, color: "#D9C49A" }}>
        KONSULTAN HUKUM · PAJAK · BISNIS · PROPERTI
      </div>
      <div style={{ marginTop: 36, fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>
        Rumah Legal
      </div>
      <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, color: "#D9C49A" }}>
        Indonesia
      </div>
      <div style={{ marginTop: 40, width: 96, height: 2, background: "#B8975A" }} />
      <div style={{ marginTop: 32, fontSize: 30, color: "#C9D2DE" }}>
        Pendirian usaha · Perizinan · Pajak · Properti — Banjarmasin
      </div>
    </div>,
    size,
  );
}
