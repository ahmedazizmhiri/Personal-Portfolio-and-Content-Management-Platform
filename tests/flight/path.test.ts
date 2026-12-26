import { describe, expect, it } from "vitest";

import { planPath, poseAt } from "@/components/flight/path";
import {
  defaultScenes,
  planRoute,
  type SceneId,
} from "@/components/flight/route";

const numbersAt = (path: ReturnType<typeof planPath>, at: number) => {
  const { eye, look, fov } = poseAt(path, at);
  return [...eye, ...look, fov];
};

const screens = [
  ["wide screens", false, 1.6],
  ["phones", true, 0.46],
] as const;
const stories: [string, readonly SceneId[]][] = [
  ["the built-in story", defaultScenes],
  [
    "a longer one",
    ["sky", "library", "sousse", "sky", "desert", "hotel", "hotel", "world"],
  ],
  ["a single chapter", ["campus"]],
];
const cases = stories.flatMap(([story, scenes]) =>
  screens.map(([screen, tall, aspect]) => ({
    story,
    screen,
    scenes,
    tall,
    aspect,
  })),
);

describe.each(cases)(
  "camera path of $story on $screen",
  ({ scenes, tall, aspect }) => {
    const { stops, end } = planRoute(scenes);
    const path = planPath(stops, tall, aspect);

    it("passes through every planned position, in order", () => {
      path.forEach(({ at, pose }, i) => {
        if (i > 0) expect(at).toBeGreaterThan(path[i - 1].at);
        numbersAt(path, at).forEach((value, n) =>
          expect(value).toBeCloseTo(pose[n], 5),
        );
      });
    });

    it("never swings back or past a position on the way", () => {
      for (let i = 0; i < path.length - 1; i += 1) {
        const [from, to] = [path[i], path[i + 1]];
        for (let step = 1; step < 20; step += 1) {
          const at = from.at + ((to.at - from.at) * step) / 20;
          numbersAt(path, at).forEach((value, n) => {
            const low = Math.min(from.pose[n], to.pose[n]);
            const high = Math.max(from.pose[n], to.pose[n]);
            expect(value).toBeGreaterThanOrEqual(low - 1e-6);
            expect(value).toBeLessThanOrEqual(high + 1e-6);
          });
        }
      }
    });

    it("moves without jumps from start to end", () => {
      let last = poseAt(path, 0).eye;
      for (let at = 0.02; at <= end; at += 0.02) {
        const { eye } = poseAt(path, at);
        expect(eye.distanceTo(last)).toBeLessThan(12);
        last = eye;
      }
    });
  },
);
