import type { Cloud } from "./clouds";
import type { Stop } from "./route";

/** x, y, z, width, picture, side */
type Spot = [number, number, number, number, number, number];

/** Under and around the name. */
const aroundName: Spot[] = [
  [-9, -4.6, -5, 16, 2, 1],
  [8, -5.2, -7, 18, 3, -1],
  [0, -6.2, -3, 17, 6, 1],
  [-16, -5, 1, 15, 0, 1],
  [16, -5.6, 1, 16, 5, 1],
  [1, -7.4, 4, 15, 2, -1],
  [-7, -7.6, 6, 13, 3, 1],
  [9, -8, 6, 13, 6, 1],
];

/** Behind and below each world. */
const aroundWorld: Spot[] = [
  [-26, 10, -38, 40, 0, 1],
  [24, 12, -46, 44, 5, -1],
  [-34, -8, 6, 34, 2, 1],
  [33, -9, 10, 32, 3, -1],
  [0, -20, 16, 40, 6, 1],
  [-14, -17, 22, 34, 2, -1],
  [18, -18, 24, 34, 3, 1],
];

const BESIDE_THE_WAY = [0, 1, 5, 2, 3, 6, 4, 7, 0];

/** The clouds that stand at chosen places of the trip. */
export const scatterClouds = (stops: Stop[]): Cloud[] => {
  const clouds: Cloud[] = [];
  const put = ([x, y, z, width, kind, flip]: Spot) =>
    clouds.push({ x, y, z, width, kind, flip, turn: 0 });
  let seed = 91;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  aroundName.forEach(put);
  stops.slice(1).forEach(({ centre: [x, y, z] }, i) => {
    const [fromX, fromY, fromZ] = stops[i].centre;
    BESIDE_THE_WAY.forEach((kind, n) => {
      const t = (n + 0.5) / BESIDE_THE_WAY.length;
      const side = n % 2 ? 1 : -1;
      put([
        fromX + (x - fromX) * t + side * (17 + random() * 26),
        fromY + (y - fromY) * t + 2 + random() * 26,
        fromZ + (z - fromZ) * t,
        22 + random() * 16,
        kind,
        side,
      ]);
    });
    for (const [dx, dy, dz, width, kind, flip] of aroundWorld) {
      put([x + dx, y + dy, z + dz, width, kind, flip]);
    }
  });
  return clouds;
};
