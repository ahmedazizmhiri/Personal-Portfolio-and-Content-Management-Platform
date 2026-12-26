/**
 * Draws every image that stands in for the 3D view, with the same code as the
 * live view:
 *
 *   npm run flight:images            all images
 *   npm run flight:images london     only the images of one scene
 *   npm run flight:images worlds     only one kind of image
 *
 * - stills: what a page shows until the 3D view runs, or instead of it
 * - worlds: the worlds cut out of the sky, for lists of projects
 * - social: backgrounds of the images that are shown when a page is shared
 *
 * After changing a published image or model, raise the version in the
 * /flight/v1 paths, because browsers keep these files for a year.
 */
import { createReadStream } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import sharp from "sharp";
import ts from "typescript";

const root = fileURLToPath(new URL("../../", import.meta.url));
const output = path.join(root, "public", "flight", "v1");
const kinds = ["stills", "worlds"];
const wanted = process.argv.slice(2);
const only = wanted.filter((word) => !kinds.includes(word));
const makes = (kind) =>
  !kinds.some((word) => wanted.includes(word)) || wanted.includes(kind);

const scenes = [
  "sky",
  "takeoff",
  "tunis",
  "hotel",
  "france",
  "sousse",
  "return",
  "london",
  "world",
  "desert",
  "campus",
  "library",
].filter((scene) => only.length === 0 || only.includes(scene));

/** Moments at which the plane is at a good place. */
const moments = {
  takeoff: 5,
  sky: 3,
  hotel: 9,
  tunis: 7,
  france: 6,
  sousse: 8,
};

// ------------------------------------------------------------- a small server

const page = `<!doctype html><style>html,body{margin:0}canvas{display:block;width:100vw;height:100vh}</style>
<canvas></canvas><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>`;

const server = http.createServer(async (request, response) => {
  const file = decodeURIComponent(
    new URL(request.url, "http://local").pathname,
  );
  if (file === "/") {
    response.writeHead(200, { "content-type": "text/html" }).end(page);
    return;
  }
  if (file.startsWith("/components/flight/")) {
    const source = await readFile(path.join(root, `${file}.ts`), "utf8").catch(
      () => null,
    );
    if (source === null) {
      response.writeHead(404).end();
      return;
    }
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { target: "es2022", module: "esnext" },
    });
    response
      .writeHead(200, { "content-type": "text/javascript" })
      .end(outputText);
    return;
  }
  const local = file.startsWith("/node_modules/")
    ? path.join(root, file)
    : path.join(root, "public", file);
  const type = { ".js": "text/javascript", ".webp": "image/webp" }[
    path.extname(file)
  ];
  createReadStream(local)
    .on("error", () => response.writeHead(404).end())
    .once("open", () =>
      response.writeHead(200, {
        "content-type": type ?? "application/octet-stream",
      }),
    )
    .pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--no-sandbox",
  ],
});

/** Opens one scene at one size and hands back a function that takes pictures. */
const openScene = async (scene, width, height) => {
  const tab = await browser.newPage({ viewport: { width, height } });
  tab.on("pageerror", (error) => console.error(scene, error.message));
  await tab.goto(address);
  await tab.evaluate(async (id) => {
    const { Flight } = await import("/components/flight/flight");
    const { defaultScenes, planRoute } = await import(
      "/components/flight/route"
    );
    const canvas = document.querySelector("canvas");
    window.flight = new Flight(
      canvas,
      canvas.getContext("webgl2", {
        alpha: false,
        preserveDrawingBuffer: true,
      }),
      "/flight/v1/",
      planRoute(defaultScenes),
    );
    await window.flight.open(
      id === "takeoff" ? { kind: "trip", at: 0 } : { kind: "page", scene: id },
    );
  }, scene);
  return tab;
};

const save = async (image, folder, name, sizes, encode) => {
  await mkdir(path.join(output, folder), { recursive: true });
  for (const size of sizes) {
    const file = path.join(output, folder, `${name}${size ? `-${size}` : ""}`);
    await encode(sharp(image).resize(size || undefined), file);
  }
};

// --------------------------------------------------------------------- stills

const shapes = [
  { shape: "wide", width: 1920, height: 1080, sizes: [1920, 1280] },
  { shape: "tall", width: 1080, height: 1920, sizes: [1080, 720] },
  // Only for the name, which is as wide as the screen.
  { shape: "square", width: 1280, height: 960, sizes: [1280], only: "takeoff" },
];

/** The sea around a world fades out before the picture ends. */
const endInHaze = (alpha, size) => {
  const smooth = (from, to, value) => {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
  };
  for (let row = 0; row < size; row += 1) {
    const y = row / size;
    const down = 1 - smooth(0.76, 0.97, y);
    const sides = smooth(0.4, 0.62, y);
    for (let column = 0; column < size; column += 1) {
      const x = column / size;
      const edge = smooth(0, 0.13, Math.min(x, 1 - x));
      alpha[row * size + column] *= down * (1 - sides * (1 - edge));
    }
  }
};
const webp = (quality) => (image, file) =>
  image.webp({ quality, effort: 6 }).toFile(`${file}.webp`);

for (const scene of scenes) {
  for (const { shape, width, height, sizes, only: one } of shapes) {
    if (!makes("stills") || (one && one !== scene)) continue;
    const tab = await openScene(scene, width, height);
    await tab.evaluate(
      (time) => window.flight.picture(time),
      moments[scene] ?? 7,
    );
    const image = await tab.screenshot();
    await save(image, "stills", `${scene}-${shape}`, sizes, webp(74));
    if (shape === "wide") {
      await mkdir(path.join(output, "social"), { recursive: true });
      await sharp(image)
        .resize(1200, 630, { position: "right" })
        .jpeg({ quality: 80, mozjpeg: true })
        .toFile(path.join(output, "social", `${scene}.jpg`));
    }
    await tab.close();
  }

  // ------------------------------------------------------------------- worlds
  if (!makes("worlds")) continue;
  const tab = await openScene(scene, 1280, 1280);
  const cut = async (mask) => {
    await tab.evaluate(
      ([id, onlyShape]) => {
        const { flight } = window;
        const { stage, scene: stageScene, clouds, plane } = flight;
        const world = flight.visited(flight.goal);
        if (!window.prepared) {
          window.prepared = true;
          clouds.clouds.length = 0;
          clouds.order.length = 0;
          const [x, y, z] = world ? world.stop.centre : [0, 0, 0];
          const puffs = {
            // The world floats on a few clouds; the name and the plane as well.
            default: [
              [-5.6, 4.7, 9.6, 9, 2, 1],
              [6.6, 4.5, 9, 9.5, 3, -1],
              [0.8, 3.8, 11, 9.5, 6, 1],
              [-3, 2.7, 12, 9.5, 3, 1],
              [4.6, 2.5, 12, 9.5, 2, -1],
            ],
            world: [],
            takeoff: [
              [-4.6, -2.7, 2, 11, 2, 1],
              [5.2, -2.6, 2, 12, 3, -1],
              [0.4, -3.3, 3, 12, 6, 1],
            ],
            sky: [
              [-2.4, -2.3, 1, 7, 2, 1],
              [2.6, -2.5, 1, 8, 3, -1],
              [0, -3, 2, 8, 6, 1],
            ],
          };
          clouds.add(
            (puffs[id] ?? puffs.default).map(
              ([dx, dy, dz, width, kind, flip]) => ({
                x: x + dx,
                y: y + dy,
                z: z + dz,
                width,
                kind,
                flip,
                turn: 0,
              }),
            ),
          );
          for (let i = 0; i < 250; i += 1) {
            // The endless sea of clouds is not part of the picture.
            clouds.clouds.unshift({
              x: 0,
              y: -9999,
              z: 0,
              width: 1,
              kind: 0,
              flip: 1,
              turn: 0,
            });
          }
          clouds.order.length = 0;
          clouds.clouds.forEach((_, index) =>
            clouds.order.push({ index, depth: 0, x: 0, z: 0 }),
          );

          // Every world in the light of the page that lists them.
          if (world) flight.moodOf = () => "rose";
          const lens = {
            default: { eye: [6, 14.5, 36], look: [0, 8.2, 0], fov: 24.5 },
            return: { eye: [6, 14.5, 36], look: [0, 9.2, 0], fov: 30 },
            world: { eye: [4, 9, 44], look: [0, 0.2, 0], fov: 28 },
            takeoff: { eye: [-4, 3, 30], look: [0.6, 0.6, 0], fov: 28.5 },
            sky: { eye: [-6, 2, 13], look: [0, -0.5, 0], fov: 30 },
          };
          const { eye, look, fov } = lens[id] ?? lens.default;
          const Vector3 = flight.camera.position.constructor;
          flight.targetPose = () => ({
            eye: new Vector3(x + eye[0], y + eye[1], z + eye[2]),
            look: new Vector3(x + look[0], y + look[1], z + look[2]),
            fov,
          });
          for (const { mesh } of plane.trails) mesh.visible = false;
          plane.group.visible = id === "sky";
          if (id === "sky") {
            plane.update = () => {
              plane.group.position.set(0, 0, 0);
              plane.group.rotation.set(0.1, 0.35, 0.12);
              plane.group.scale.setScalar(2.1);
            };
          }
          window.colour = stage.grade.fragmentShader;
        }
        const sky = stageScene.children.find(
          (child) => child.renderOrder === -10,
        );
        sky.visible = !onlyShape;
        stage.grade.fragmentShader = onlyShape
          ? "precision highp float; in vec2 vUv; out vec4 outColor; uniform sampler2D uMap; void main() { outColor = vec4(vec3(texture(uMap, vUv).a), 1.0); }"
          : window.colour;
        stage.grade.needsUpdate = true;
        stage.renderer.setClearColor(0, 0);
        flight.picture(id === "sousse" ? 8 : 7);
      },
      [scene, mask],
    );
    return tab.screenshot();
  };
  // Sharp removes the old alpha channel only at the end, hence two steps.
  const colours = await sharp(await cut(false))
    .removeAlpha()
    .toBuffer();
  const shape = await sharp(await cut(true))
    .extractChannel(0)
    .raw()
    .toBuffer();
  if (!["world", "takeoff", "sky"].includes(scene)) endInHaze(shape, 1280);
  const alpha = await sharp(shape, {
    raw: { width: 1280, height: 1280, channels: 1 },
  })
    .png()
    .toBuffer();
  const world = await sharp(colours).joinChannel(alpha).png().toBuffer();
  await save(world, "worlds", scene, [960, 480, 160], webp(80));
  await tab.close();
  console.log(scene);
}

await browser.close();
server.close();
