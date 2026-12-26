import { ImageResponse } from "next/og";

import { publicIdentity } from "@/lib/seo/config";

export const alt =
  "Ahmed Aziz Mhiri, Digital Transformation for Travel & Tourism";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        color: "white",
        background:
          "linear-gradient(160deg, #0b1f5c, #1c4fb8 45%, #f59a5b 88%, #ffd08a)",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ fontSize: 30, color: "#67e8f9" }}>
        Digital Transformation for Travel &amp; Tourism
      </div>
      <div style={{ fontSize: 68, fontWeight: 700, marginTop: 28 }}>
        {publicIdentity.name}
      </div>
      <div style={{ fontSize: 38, marginTop: 22, color: "#ddd6fe" }}>
        Digital Transformation Project Manager
      </div>
    </div>,
    size,
  );
}
