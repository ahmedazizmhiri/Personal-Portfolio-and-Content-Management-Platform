import { MathUtils, Matrix4, Vector3 } from "three";

import {
  pageShots,
  type Stop,
  uprightViews,
  type View,
  type WorldId,
} from "./route";

export type Pose = { eye: Vector3; look: Vector3; fov: number };

/** A camera position on the scroll: seven numbers for eye, look and lens. */
type Key = { at: number; pose: number[]; slope: number[] };

export const frameOf = ({ centre, yaw = 0 }: Stop) =>
  new Matrix4().makeRotationY(yaw).setPosition(...centre);

/** Narrower screens see less to the sides, so the camera steps back. */
const stepBack = (aspect: number) => MathUtils.clamp(1.62 / aspect, 0.94, 1.24);

const poseOf = (stop: Stop, view: View, back: number): Pose => {
  const angle = MathUtils.degToRad(view.turn);
  const reach = view.distance * back;
  const frame = frameOf(stop);
  return {
    eye: new Vector3(
      Math.sin(angle) * reach,
      view.height,
      Math.cos(angle) * reach,
    ).applyMatrix4(frame),
    look: new Vector3(...view.look).applyMatrix4(frame),
    fov: view.fov ?? 38,
  };
};

const numbers = ({ eye, look, fov }: Pose) => [...eye, ...look, fov];

/** Camera position of a page that stays at one place. */
export const pagePose = (stop: Stop, tall: boolean, aspect: number) => {
  const shot = pageShots[stop.scene as WorldId];
  return poseOf(
    stop,
    tall ? shot.tall : shot.wide,
    tall ? 1 : stepBack(aspect),
  );
};

/** All camera positions of the trip, with the way from one world to the next. */
export const planPath = (
  stops: Stop[],
  tall: boolean,
  aspect: number,
): Key[] => {
  const viewsOf = (stop: Stop) => (tall ? uprightViews(stop) : stop.views);
  const keys: Key[] = [];

  stops.forEach((stop, i) => {
    const views = viewsOf(stop);
    for (const view of views) {
      const back = tall || (i === 0 && view.when > 0.9) ? 1 : stepBack(aspect);
      keys.push({
        at: stop.at + view.when,
        pose: numbers(poseOf(stop, view, back)),
        slope: [],
      });
    }

    const next = stops[i + 1];
    if (!next) return;
    // Halfway: above the clouds, with the next world in sight.
    const from = new Vector3(...stop.centre);
    const to = new Vector3(...next.centre);
    const start = stop.at + views[views.length - 1].when;
    const arrival = next.at + viewsOf(next)[0].when;
    keys.push({
      at: (start + arrival) / 2,
      pose: numbers({
        eye: from
          .clone()
          .lerp(to, i === 0 ? 0.36 : 0.42)
          .add(new Vector3(0, i === 0 ? 12 : 17, 0)),
        look: from
          .clone()
          .lerp(to, 0.92)
          .add(new Vector3(0, i === 0 ? 9 : 7, 0)),
        fov: tall ? 58 : 52,
      }),
      slope: [],
    });
  });

  // Slopes that never overshoot: the camera glides out of a stop without
  // swinging back first (Fritsch and Carlson).
  keys.forEach((key, i) => {
    const before = keys[i - 1];
    const after = keys[i + 1];
    key.slope = key.pose.map((value, n) => {
      if (!before || !after) return 0;
      const h0 = key.at - before.at;
      const h1 = after.at - key.at;
      const d0 = (value - before.pose[n]) / h0;
      const d1 = (after.pose[n] - value) / h1;
      if (d0 * d1 <= 0) return 0;
      const w0 = 2 * h1 + h0;
      const w1 = h1 + 2 * h0;
      return (w0 + w1) / (w0 / d0 + w1 / d1);
    });
  });
  return keys;
};

/** Camera position at a point of the scroll. */
export const poseAt = (keys: Key[], at: number): Pose => {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].at <= at) i += 1;
  const a = keys[i];
  const b = keys[i + 1];
  const span = b.at - a.at;
  const t = MathUtils.clamp((at - a.at) / span, 0, 1);
  const t2 = t * t;
  const t3 = t2 * t;
  const pose = a.pose.map(
    (from, n) =>
      from * (2 * t3 - 3 * t2 + 1) +
      a.slope[n] * span * (t3 - 2 * t2 + t) +
      b.pose[n] * (3 * t2 - 2 * t3) +
      b.slope[n] * span * (t3 - t2),
  );
  return {
    eye: new Vector3(pose[0], pose[1], pose[2]),
    look: new Vector3(pose[3], pose[4], pose[5]),
    fov: pose[6],
  };
};

/** Between two camera positions, for changes that are not scrolled. */
export const mixPoses = (from: Pose, to: Pose, t: number): Pose => ({
  eye: from.eye.clone().lerp(to.eye, t),
  look: from.look.clone().lerp(to.look, t),
  fov: MathUtils.lerp(from.fov, to.fov, t),
});
