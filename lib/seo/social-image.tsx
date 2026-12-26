import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

import type { SceneId } from "@/components/flight/route";
import { publicIdentity } from "@/lib/seo/config";

export const socialImageSize = { width: 1200, height: 630 };

const font = (file: string) =>
  readFile(path.join(process.cwd(), "app", "fonts", "static", file));
const picture = (scene: SceneId) =>
  readFile(
    path.join(process.cwd(), "public", "flight", "v1", "social", `${scene}.jpg`),
  );

/** The image shown when a page is shared: its world and its title. */
export const createSocialImage = async ({
  scene,
  title,
  detail,
}: {
  scene: SceneId;
  title: string;
  detail: string;
}) => {
  const [display, text, background] = await Promise.all([
    font("anybody-title.ttf"),
    font("b612-regular.ttf"),
    picture(scene),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          color: "#fff",
          fontFamily: "Text",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/jpeg;base64,${background.toString("base64")}`}
          alt=""
          width={1200}
          height={630}
          style={{ position: "absolute", left: 0, top: 0 }}
        />
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 0,
            top: 0,
            width: 1200,
            height: 630,
            backgroundImage:
              "linear-gradient(90deg, rgba(52,14,86,0.82), rgba(52,14,86,0.5) 40%, rgba(52,14,86,0) 66%)",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: 64,
            width: 690,
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Display",
              fontSize: title.length > 26 ? 62 : 80,
              letterSpacing: "-0.02em",
              lineHeight: 1.02,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 32, marginTop: 24 }}>
            {detail}
          </div>
          <div style={{ display: "flex", fontSize: 26, marginTop: 40 }}>
            {publicIdentity.name}
          </div>
        </div>
      </div>
    ),
    {
      ...socialImageSize,
      fonts: [
        { name: "Display", data: display, weight: 600 },
        { name: "Text", data: text, weight: 400 },
      ],
    },
  );
};
