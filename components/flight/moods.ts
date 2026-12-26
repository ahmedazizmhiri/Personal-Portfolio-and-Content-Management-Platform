import { Color } from "three";

import { shared } from "./materials";
import type { Mood } from "./route";

/** Colours of the hour. The flight goes from sunset through the night to sunrise. */
type Light = {
  /** below, horizon, low, high, zenith */
  sky: [string, number][];
  sun: string;
  sunPower: number;
  skyPower: number;
  glow: number;
  stars: number;
  exposure: number;
  shade: string;
  under: string;
};

const lights: Record<Mood, Light> = {
  gold: {
    sky: [
      ["#54307f", 0.75],
      ["#ffa585", 1.12],
      ["#ff7389", 0.98],
      ["#984bc8", 0.8],
      ["#241f86", 0.7],
    ],
    sun: "#ffb066",
    sunPower: 2.4,
    skyPower: 0.82,
    glow: 1,
    stars: 0.35,
    exposure: 1.1,
    shade: "#5b42c0",
    under: "#c2508c",
  },
  rose: {
    sky: [
      ["#4a2a78", 0.7],
      ["#ffb0a0", 1.1],
      ["#f57fae", 0.92],
      ["#8a54cf", 0.76],
      ["#23238a", 0.62],
    ],
    sun: "#ffa88a",
    sunPower: 1.9,
    skyPower: 0.8,
    glow: 0.95,
    stars: 0.6,
    exposure: 1.12,
    shade: "#5546c4",
    under: "#b04c98",
  },
  dusk: {
    sky: [
      ["#2c1a58", 0.6],
      ["#ff9278", 0.88],
      ["#dc5f9e", 0.68],
      ["#623fbc", 0.56],
      ["#161659", 0.46],
    ],
    sun: "#ff9c78",
    sunPower: 1.15,
    skyPower: 0.58,
    glow: 0.8,
    stars: 0.9,
    exposure: 1.17,
    shade: "#4038ae",
    under: "#94429a",
  },
  night: {
    sky: [
      ["#17123f", 0.55],
      ["#c2689e", 0.52],
      ["#7a4bb0", 0.46],
      ["#2f2f92", 0.42],
      ["#0c1046", 0.36],
    ],
    sun: "#b9a4ff",
    sunPower: 0.62,
    skyPower: 0.44,
    glow: 0.35,
    stars: 1.25,
    exposure: 1.24,
    shade: "#2f3596",
    under: "#5b3a8e",
  },
  dawn: {
    sky: [
      ["#4f58b4", 0.8],
      ["#ffc3a4", 1.2],
      ["#ffa3a0", 1.05],
      ["#7aa6ee", 0.95],
      ["#2a66c4", 0.85],
    ],
    sun: "#ffc98c",
    sunPower: 2.7,
    skyPower: 1.0,
    glow: 1.15,
    stars: 0.15,
    exposure: 1.06,
    shade: "#6d7fd6",
    under: "#d98aa6",
  },
};

const [a, b] = [new Color(), new Color()];

export function setMood(
  from: Mood,
  to: Mood,
  t: number,
  clouds: { uShade: Color; uUnder: Color },
) {
  const [p, q] = [lights[from], lights[to]];
  const mix = (x: number, y: number) => x + (y - x) * t;
  const blend = (target: Color, x: string, y: string, px = 1, py = 1) =>
    target
      .copy(a.set(x).multiplyScalar(px))
      .lerp(b.set(y).multiplyScalar(py), t);
  p.sky.forEach(([colour, power], i) =>
    blend(shared.uSky.value[i], colour, q.sky[i][0], power, q.sky[i][1]),
  );
  blend(shared.uSunTint.value, p.sun, q.sun);
  shared.uSunPower.value = mix(p.sunPower, q.sunPower);
  shared.uSkyPower.value = mix(p.skyPower, q.skyPower);
  shared.uSunGlow.value = mix(p.glow, q.glow);
  shared.uStars.value = mix(p.stars, q.stars);
  blend(clouds.uShade, p.shade, q.shade);
  blend(clouds.uUnder, p.under, q.under);
  return mix(p.exposure, q.exposure);
}
