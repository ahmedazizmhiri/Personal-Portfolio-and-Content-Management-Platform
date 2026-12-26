/**
 * The route of the flight.
 *
 * The owner chooses the worlds of the story and their order in the CMS.
 * `planRoute` gives each of them its place in space, on the scroll and in the
 * day: the trip always goes from sunset through the night to sunrise.
 *
 * Every world has its own axes: x to the right, y up from the centre of the
 * planet, z towards the visitor. Positions on the scroll are counted in
 * screens.
 */
export type Triple = [number, number, number];

export const worldIds = [
  "takeoff",
  "tunis",
  "hotel",
  "france",
  "sousse",
  "return",
  "london",
  "desert",
  "campus",
  "library",
  "world",
] as const;

/** The worlds that exist as 3D models. "takeoff" is the name in the clouds. */
export type WorldId = (typeof worldIds)[number];

/** What a chapter or a page shows: one of the worlds, or only the sky. */
export type SceneId = WorldId | "sky";

/** The story as it was first told. It ends with the whole world. */
export const defaultScenes: readonly SceneId[] = [
  "tunis",
  "hotel",
  "france",
  "sousse",
  "return",
  "london",
  "world",
];

/** A camera position around a world. */
export type View = {
  /** Before or after the middle of the stop. */
  when: number;
  /** Angle around the world, in degrees. */
  turn: number;
  distance: number;
  height: number;
  /** Point that ends up in the middle of the screen. */
  look: Triple;
  fov?: number;
};

export type Mood = "gold" | "rose" | "dusk" | "night" | "dawn";

/** 1: the world stands on the right, with room for text on the left. */
export type Side = 1 | -1;

/** The plane's circle: width, depth, height, speed. */
type Circle = [number, number, number, number];

export type Stop = {
  /** Also the anchor of the chapter. A world can be visited twice. */
  id: string;
  scene: SceneId;
  model: string | null;
  /** Middle of the stop on the scroll. */
  at: number;
  centre: Triple;
  /** Turn of the whole place, in radians. */
  yaw?: number;
  mood: Mood;
  /** Lamps and windows, before and at the stop. */
  lights: [number, number];
  side: Side;
  views: View[];
  circle: Circle;
};

export type Route = {
  stops: Stop[];
  /** The stops, and the worlds that only pages show. */
  places: Stop[];
  end: number;
};

/** when, turn, distance, height, how far the world moves aside, height of the middle */
type Shot = [number, number, number, number, number, number];

/** A world as it is seen when it stands on the right. On the left, the camera
 * flies the same way mirrored. */
type Plan = {
  model: string | null;
  lights: [number, number];
  shots: Shot[];
  circle: Circle;
  /** More way before and after the stop, where there is more to see. */
  room?: [number, number];
};

type Destination = Exclude<SceneId, "takeoff" | "world">;

const plans: Record<Destination, Plan> = {
  tunis: {
    model: "carthage",
    lights: [0.15, 0.8],
    shots: [
      [-0.62, 16, 46, 19, 2.6, 8.2],
      [-0.24, 9, 19.6, 12.8, 3.5, 9.3],
      [0.3, -20, 16.4, 11.8, 3.2, 9.4],
      [0.68, -30, 25, 16, 1.5, 9.4],
    ],
    circle: [9.8, 9.8, 12.7, 0.3],
  },
  hotel: {
    model: "hotel",
    lights: [0.05, 0.25],
    shots: [
      [-0.62, 18, 46, 19, 2.4, 8.4],
      [-0.24, 10, 20, 13.4, 4.5, 9.2],
      [0.3, -24, 17.2, 11.9, 4.4, 9.4],
      [0.68, -34, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 12.6, 0.3],
  },
  france: {
    model: "france",
    lights: [0.3, 1],
    shots: [
      [-0.62, 18, 46, 19, 2.6, 8.4],
      [-0.24, 11, 19.4, 12.8, 3.6, 9.4],
      [0.3, -14, 15.6, 11.4, 3.3, 9.6],
      [0.68, -28, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 13.2, 0.3],
  },
  sousse: {
    model: "sousse",
    lights: [0.4, 1],
    room: [0.2, 0.1],
    shots: [
      [-0.72, 20, 46, 19, 2.4, 8.4],
      [-0.34, 12, 20.5, 13.6, 4.2, 9],
      [0.02, -4, 16.8, 12.6, 4.1, 8.9],
      [0.42, -20, 13.2, 11.2, 3.5, 8.95],
      [0.84, -32, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 12.6, 0.3],
  },
  return: {
    model: "hotel",
    lights: [0.6, 1],
    shots: [
      [-0.62, -20, 46, 19, 2.6, 9.6],
      [-0.24, -6, 19.6, 11.9, 3.5, 10.2],
      [0.34, 20, 18.6, 12.9, 3.4, 11.4],
      [0.72, 32, 28, 18, 1.4, 10.4],
    ],
    circle: [13, 12, 12.2, 0.27],
  },
  london: {
    model: "london",
    lights: [0.25, 1],
    shots: [
      [-0.62, 18, 46, 19, 2.4, 8.6],
      [-0.24, 10, 19.6, 12.6, 4.6, 9.8],
      [0.34, -13, 16.6, 11.5, 4.3, 10],
      [0.72, -28, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 13.2, 0.3],
  },
  desert: {
    model: "desert",
    lights: [1, 1],
    shots: [
      [-0.62, 16, 46, 19, 2.6, 8.4],
      [-0.24, 6, 20, 13.2, 4, 9.1],
      [0.3, -16, 17, 12.2, 3.8, 9.2],
      [0.68, -28, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 12.9, 0.3],
  },
  campus: {
    model: "campus",
    lights: [1, 1],
    shots: [
      [-0.62, 18, 46, 19, 2.6, 8.4],
      [-0.24, 8, 19.6, 13, 4, 9.2],
      [0.3, -14, 16.6, 12, 3.8, 9.4],
      [0.68, -28, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 12.9, 0.3],
  },
  library: {
    model: "library",
    lights: [1, 1],
    shots: [
      [-0.62, 18, 46, 19, 2.6, 8.4],
      [-0.24, 8, 19.6, 13, 4, 9.2],
      [0.3, -14, 16.6, 12, 3.8, 9.4],
      [0.68, -28, 26, 17, 1.4, 9.4],
    ],
    circle: [9.8, 9.8, 12.9, 0.3],
  },
  // No world: the plane flies ahead, over the clouds.
  sky: {
    model: null,
    lights: [0, 0],
    shots: [
      [-0.62, 10, 46, 21, 2, 13],
      [-0.24, 5, 30, 18, 3, 14],
      [0.3, -5, 22, 17, 3, 14],
      [0.68, -10, 14, 17, 1.4, 14],
    ],
    circle: [9.8, 9.8, 14, 0.3],
  },
};

const start: Stop = {
  id: "takeoff",
  scene: "takeoff",
  model: null,
  at: 0,
  centre: [0, 0, 0],
  yaw: -0.12,
  mood: "gold",
  lights: [0.2, 1],
  side: 1,
  views: [
    { when: 0, turn: 6, distance: 13.7, height: 0.95, look: [0.02, 0.45, 0] },
    { when: 0.55, turn: -7, distance: 11.4, height: 1.5, look: [0.1, 0.8, 0] },
    {
      when: 1.05,
      turn: -42,
      distance: 4.9,
      height: 5.4,
      look: [-3.5, 3, -14],
      fov: 50,
    },
  ],
  circle: [9.2, 5.2, 2.6, 0.42],
};

/** The Earth at sunrise. It always comes last. */
const finale: Omit<Stop, "at" | "centre"> = {
  id: "world",
  scene: "world",
  model: "earth",
  mood: "dawn",
  lights: [1, 1],
  side: 1,
  views: [
    {
      when: -0.75,
      turn: -16,
      distance: 62,
      height: 22,
      look: [-3, 2, 0],
      fov: 42,
    },
    {
      when: -0.2,
      turn: 4,
      distance: 31,
      height: 7.5,
      look: [-7, 1.8, 0],
      fov: 40,
    },
    {
      when: 0.45,
      turn: 12,
      distance: 28,
      height: 6.5,
      look: [-7.1, 2, 0],
      fov: 40,
    },
  ],
  circle: [12.4, 12.4, 3.2, 0.32],
};

/** Beside the way, on one side after the other. Later stops go on like the last. */
const spots: Triple[] = [
  [70, -22, -178],
  [44, -26, -360],
  [42, -22, -535],
  [46, -26, -710],
  [44, -24, -890],
  [46, -24, -1070],
];
const spotOf = (index: number): Triple => {
  const [x, y, z] = spots[Math.min(index, spots.length - 1)];
  return [x, y, z - 180 * Math.max(0, index - spots.length + 1)];
};

/** The hour of a stop: from sunset at the first one to night at the last. */
const hourOf = (index: number, count: number): Mood => {
  const part = count > 1 ? index / (count - 1) : 0;
  if (part < 0.3) return "gold";
  if (part < 0.5) return "rose";
  return part < 0.7 ? "dusk" : "night";
};

/** Worlds that are at home in the daylight need their lamps at night. */
const lampsAt = (mood: Mood, [before, at]: [number, number]): Stop["lights"] =>
  (mood === "dusk" || mood === "night") && at < 1 ? [0.4, 1] : [before, at];

const viewsOf = (shots: Shot[], side: Side): View[] =>
  shots.map(([when, turn, distance, height, shift, up]) => ({
    when,
    turn: side * turn,
    distance,
    height,
    look: [-side * shift, up, 0],
  }));

const round = (value: number) => Math.round(value * 100) / 100;

/** From the middle of one stop to the middle of the next. */
const WAY = 2;

/** The anchors of the chapters, in the order of the route. */
export const anchorsOf = (scenes: readonly SceneId[]) => {
  const visits = new Map<SceneId, number>();
  return scenes.map((scene) => {
    const visit = (visits.get(scene) ?? 0) + 1;
    visits.set(scene, visit);
    return visit === 1 ? scene : `${scene}-${visit}`;
  });
};

/** Lays out the trip for the worlds of the story, after the take-off. */
export const planRoute = (scenes: readonly SceneId[]): Route => {
  const along = scenes.filter(
    (scene): scene is Destination => scene !== "takeoff" && scene !== "world",
  );
  const anchors = anchorsOf(along);
  const stops: Stop[] = [start];
  let at = 0;
  let behind = 0.35;

  along.forEach((scene, index) => {
    const { model, lights, shots, circle, room = [0, 0] } = plans[scene];
    const side: Side = index % 2 ? -1 : 1;
    const mood = hourOf(index, along.length);
    const [x, y, z] = spotOf(index);
    const [width, depth, height, speed] = circle;
    at = round(at + behind + WAY + room[0]);
    [, behind] = room;
    stops.push({
      id: anchors[index],
      scene,
      model,
      at,
      centre: [-side * x, y, z],
      mood,
      lights: lampsAt(mood, lights),
      side,
      views: viewsOf(shots, side),
      circle: [width, depth, height, side * speed],
    });
  });

  if (scenes.includes("world") || along.length === 0) {
    const [, , z] = stops[stops.length - 1].centre;
    at = round(at + behind + WAY + 0.3);
    stops.push({ ...finale, at, centre: [0, -10, z - 220] });
  }

  // The other worlds wait far behind the start, for the pages that show them.
  const visited = new Set(stops.map(({ scene }) => scene));
  const islands = worldIds
    .filter((id) => !visited.has(id))
    .map((id, index): Stop => {
      const place = { at: 102 + index * 2, side: 1 as const };
      if (id === "world") {
        return { ...finale, ...place, centre: [index * 260, -10, 420] };
      }
      const { model, lights, circle } = plans[id as Destination];
      return {
        ...place,
        id,
        scene: id,
        model,
        centre: [index * 260, -24, 420],
        mood: moodOfPages[id],
        lights,
        views: [pageShots[id].wide],
        circle,
      };
    });
  return { stops, places: [...stops, ...islands], end: round(at + 0.45) };
};

/** The hour at which pages show each world. */
export const moodOfPages: Record<WorldId, Mood> = {
  takeoff: "gold",
  tunis: "gold",
  hotel: "gold",
  france: "rose",
  sousse: "dusk",
  return: "night",
  london: "night",
  desert: "gold",
  campus: "rose",
  library: "dusk",
  world: "dawn",
};

/** Upright screens: the world stands in the upper half, the text below it. */
const raise = (scene: SceneId, view: View): View => ({
  ...view,
  distance: view.distance * 1.26,
  height: view.height + 1.9,
  look: [0, scene === "return" ? 9 : 5.9, 0],
  fov: 48,
});

const startUpright: View[] = [
  { when: 0, turn: 3, distance: 22, height: 0.2, look: [0, -1.2, 0], fov: 46 },
  {
    when: 0.55,
    turn: -4,
    distance: 16.6,
    height: 1,
    look: [0, 0.1, 0],
    fov: 46,
  },
  {
    when: 1.05,
    turn: -36,
    distance: 5.8,
    height: 7.6,
    look: [-3.5, 3, -14],
    fov: 58,
  },
];

const finaleUpright: View[] = finale.views.map((view, i) => ({
  ...view,
  distance: view.distance * [1.1, 1.42, 1.45][i],
  look: [0, -5.6, 0],
  fov: 46,
}));

export const uprightViews = ({ scene, views }: Stop): View[] => {
  if (scene === "takeoff") return startUpright;
  if (scene === "world") return finaleUpright;
  return views.map((view) => raise(scene, view));
};

/** Where the camera stays on a page: beside the title, or above it. */
type PageShot = {
  /** Before or after the middle of the stop, for what moves in the world. */
  moment: number;
  wide: View;
  tall: View;
};

/** turn, distance, height, how far the world moves aside, height of the middle */
type Framing = [number, number, number, number, number];

const shotOf = (
  scene: WorldId,
  moment: number,
  [turn, distance, height, shift, up]: Framing,
  /** turn, distance, height on upright screens */
  above: [number, number, number] | View,
  fov = 38,
): PageShot => ({
  moment,
  wide: {
    when: moment,
    turn,
    distance,
    height,
    look: [-shift, up, 0],
    fov,
  },
  tall: {
    ...(Array.isArray(above)
      ? raise(scene, {
          when: moment,
          turn: above[0],
          distance: above[1],
          height: above[2],
          look: [0, 0, 0],
        })
      : above),
    when: moment,
  },
});

export const pageShots: Record<WorldId, PageShot> = {
  takeoff: shotOf("takeoff", 0, [-14, 27, 3, 7.4, 0.6], startUpright[0]),
  tunis: shotOf("tunis", 0, [-8, 18, 12.4, 4.3, 9.1], [-20, 16.4, 11.8]),
  hotel: shotOf("hotel", 0, [-16, 19.4, 12.9, 5.7, 9.2], [24, 17.2, 11.9]),
  france: shotOf("france", 0, [2, 17.4, 12.2, 4.4, 9.4], [-14, 15.6, 11.4]),
  sousse: shotOf("sousse", 0.1, [-9, 15.4, 12, 3.9, 8.9], [4, 16.8, 12.6]),
  return: shotOf("return", 0.42, [-4, 19.4, 13.2, 4.6, 11.2], [20, 18.6, 12.9]),
  london: shotOf("london", 0.34, [-6, 18, 12.2, 4.7, 9.9], [13, 16.6, 11.5]),
  desert: shotOf("desert", 0, [-8, 18, 12.4, 4.4, 9.1], [-8, 18, 12.4]),
  campus: shotOf("campus", 0, [-6, 17.4, 12.2, 4.4, 9.2], [-6, 17.4, 12.2]),
  library: shotOf("library", 0, [-6, 17.4, 12.2, 4.4, 9.2], [-6, 17.4, 12.2]),
  world: shotOf("world", 0.3, [6, 28.6, 6.8, 7.4, 1.9], finaleUpright[2], 40),
};
