import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  END,
  pageScenes,
  places,
  type SceneId,
  stops,
} from "@/components/flight/route";
import { story } from "@/data/story";
import { sceneDescriptions } from "@/lib/scenes";

const asset = (file: string) =>
  existsSync(resolve(process.cwd(), "public/flight/v1", file));

describe("route of the flight", () => {
  it("visits its stops one after the other", () => {
    const moments = stops.map(({ at }) => at);

    expect(moments).toEqual([...moments].sort((a, b) => a - b));
    expect(moments[0]).toBe(0);
    expect(END).toBeGreaterThan(moments[moments.length - 1]);
  });

  it("tells one chapter at every stop after the take-off", () => {
    expect(["takeoff", ...story.map(({ id }) => id)]).toEqual(
      stops.map(({ id }) => id),
    );
  });

  it("has a model for every world and a scene for every page", () => {
    for (const { id, model } of places) {
      if (model) expect(asset(`${model}.bin`), model).toBe(true);
      expect(pageScenes[id]).toBeDefined();
    }
  });

  it("has every image that stands in for the 3D view", () => {
    for (const scene of Object.keys(sceneDescriptions) as SceneId[]) {
      const images = [
        ...[1280, 1920].map((width) => `stills/${scene}-wide-${width}.webp`),
        ...[720, 1080].map((width) => `stills/${scene}-tall-${width}.webp`),
        ...[160, 480, 960].map((width) => `worlds/${scene}-${width}.webp`),
        `social/${scene}.jpg`,
      ];
      for (const image of images) expect(asset(image), image).toBe(true);
    }
    expect(asset("stills/takeoff-square-1280.webp")).toBe(true);
  });
});
