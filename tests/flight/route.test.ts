import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  anchorsOf,
  defaultScenes,
  planRoute,
  type SceneId,
  worldIds,
} from "@/components/flight/route";
import { story } from "@/data/story";
import { sceneDescriptions, sceneIds, sceneNames } from "@/lib/scenes";

const asset = (file: string) =>
  existsSync(resolve(process.cwd(), "public/flight/v1", file));

const long: SceneId[] = [
  "desert",
  "sky",
  "hotel",
  "campus",
  "hotel",
  "library",
  "london",
  "france",
  "tunis",
  "sousse",
  "return",
  "world",
];

describe("route of the flight", () => {
  it("tells one chapter at every stop after the take-off", () => {
    const { stops } = planRoute(story.map(({ scene }) => scene));

    expect(story.map(({ scene }) => scene)).toEqual(defaultScenes);
    expect(stops.map(({ scene }) => scene)).toEqual([
      "takeoff",
      ...defaultScenes,
    ]);
  });

  it.each([
    ["the built-in story", defaultScenes],
    ["a long story", long],
    ["a story without the Earth", ["hotel", "sky"] as const],
    ["a single chapter", ["sky"] as const],
  ])("leads through %s from sunset to night", (_, scenes) => {
    const { stops, end } = planRoute(scenes);
    const moments = stops.map(({ at }) => at);
    const hours = ["gold", "rose", "dusk", "night", "dawn"];
    const day = stops.map(({ mood }) => hours.indexOf(mood));

    expect(stops).toHaveLength(scenes.length + 1);
    expect(moments[0]).toBe(0);
    moments.forEach((at, i) => {
      if (i > 0) expect(at - moments[i - 1]).toBeGreaterThanOrEqual(1.9);
    });
    expect(end).toBeGreaterThan(moments[moments.length - 1]);
    expect(day).toEqual([...day].sort((a, b) => a - b));
  });

  it("changes the side at every stop and keeps the places apart", () => {
    const { stops } = planRoute(long);

    stops.slice(1, -1).forEach((stop, i) => {
      expect(stop.side).toBe(i % 2 ? -1 : 1);
      // A world on the right needs the text on the left, and the other way.
      expect(Math.sign(stop.centre[0])).toBe(-stop.side);
      expect(stop.centre[2]).toBeLessThan(stops[i].centre[2] - 150);
    });
  });

  it("gives a world that is visited twice an address for each visit", () => {
    expect(anchorsOf(["hotel", "sky", "hotel", "sky"])).toEqual([
      "hotel",
      "sky",
      "hotel-2",
      "sky-2",
    ]);
    const ids = planRoute(long).places.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps every world ready for the pages that show it", () => {
    for (const scenes of [defaultScenes, long, []]) {
      const { places } = planRoute(scenes);
      for (const id of worldIds) {
        expect(places.some(({ scene }) => scene === id), id).toBe(true);
      }
      for (const { model } of places) {
        if (model) expect(asset(`${model}.bin`), model).toBe(true);
      }
    }
  });

  it("has every image that stands in for the 3D view, and its name", () => {
    for (const scene of sceneIds) {
      const images = [
        ...[1280, 1920].map((width) => `stills/${scene}-wide-${width}.webp`),
        ...[720, 1080].map((width) => `stills/${scene}-tall-${width}.webp`),
        ...[160, 480, 960].map((width) => `worlds/${scene}-${width}.webp`),
        `social/${scene}.jpg`,
      ];
      for (const image of images) expect(asset(image), image).toBe(true);
      expect(sceneNames[scene] && sceneDescriptions[scene]).toBeTruthy();
    }
    expect(asset("stills/takeoff-square-1280.webp")).toBe(true);
  });
});
