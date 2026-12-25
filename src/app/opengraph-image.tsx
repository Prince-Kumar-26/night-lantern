import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "NightLantern — A quiet place to talk when you can't sleep";
export const size = { width: 1200, height: 630 };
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
          padding: "72px 84px",
          background:
            "radial-gradient(circle at 50% 18%, rgba(245, 158, 11, 0.22), #09090b 62%)",
          backgroundColor: "#09090b",
          color: "#f5f2eb",
          fontFamily: "sans-serif",
          border: "2px solid rgba(251, 191, 36, 0.2)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "rgba(245, 158, 11, 0.14)",
              border: "2px solid rgba(251, 191, 36, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              color: "#fcd34d",
            }}
          >
            ✦
          </div>
          <span
            style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.02em" }}
          >
            NightLantern
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            A quiet place to talk when you can&apos;t sleep.
          </div>
          <div style={{ fontSize: "28px", color: "#a8a29e" }}>
            100% free · Anonymous · Text-first 1-on-1 conversations
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            fontSize: "22px",
            color: "#fcd34d",
          }}
        >
          <span>Talker · Mutual · Listener</span>
          <span style={{ color: "#57534e" }}>|</span>
          <span style={{ color: "#d6d3d1" }}>No profiles · No gender filters</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
