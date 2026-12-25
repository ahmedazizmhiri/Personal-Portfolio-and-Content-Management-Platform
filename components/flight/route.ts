/**
 * The route of the flight.
 *
 * Every stop is a small world with its own axes: x to the right, y up from the
 * centre of the planet, z towards the visitor. Positions on the scroll are
 * counted in screens.
 */
export type Triple = [number, number, number];

export type StopId =
  | "takeoff"
  | "tunis"
  | "hotel"
  | "france"
  | "sousse"
  | "return"
  | "london"
  | "world";

/** Worlds that only pages show. The flight does not stop there. */
export type IslandId = "desert" | "campus" | "library";

export type PlaceId = StopId | IslandId;

/** What a page shows behind its title: one of the worlds, or only the sky. */
export type SceneId = PlaceId | "sky";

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

export type Stop<Id extends PlaceId = PlaceId> = {
  id: Id;
  model: string | null;
  /** Middle of the stop on the scroll. */
  at: number;
  centre: Triple;
  /** Turn of the whole place, in radians. */
  yaw?: number;
  mood: Mood;
  /** Lamps and windows, before and at the stop. */
  lights: [number, number];
  views: View[];
  /** The plane's circle: width, depth, height, speed. */
  circle: [number, number, number, number];
};

/** when, turn, distance, height, how far the world moves aside, height of the middle */
type Shot = [number, number, number, number, number, number];

/** 1: the world stands on the right, with room for text on the left. */
const beside = (side: 1 | -1, shots: Shot[]): View[] =>
  shots.map(([when, turn, distance, height, shift, up]) => ({
    when,
    turn,
    distance,
    height,
    look: [-side * shift, up, 0],
  }));

export const stops: Stop<StopId>[] = [
  {
    id: "takeoff",
    model: null,
    at: 0,
    centre: [0, 0, 0],
    yaw: -0.12,
    mood: "gold",
    lights: [0.2, 1],
    views: [
      { when: 0, turn: 6, distance: 13.7, height: 0.95, look: [0.02, 0.45, 0] },
      {
        when: 0.55,
        turn: -7,
        distance: 11.4,
        height: 1.5,
        look: [0.1, 0.8, 0],
      },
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
  },
  {
    id: "tunis",
    model: "carthage",
    at: 2.35,
    centre: [-70, -22, -178],
    mood: "gold",
    lights: [0.15, 0.8],
    views: beside(1, [
      [-0.62, 16, 46, 19, 2.6, 8.2],
      [-0.24, 9, 19.6, 12.8, 3.5, 9.3],
      [0.3, -20, 16.4, 11.8, 3.2, 9.4],
      [0.68, -30, 25, 16, 1.5, 9.4],
    ]),
    circle: [9.8, 9.8, 12.7, 0.3],
  },
  {
    id: "hotel",
    model: "hotel",
    at: 4.35,
    centre: [44, -26, -360],
    mood: "gold",
    lights: [0.05, 0.25],
    views: beside(-1, [
      [-0.62, -18, 46, 19, 2.4, 8.4],
      [-0.24, -10, 20, 13.4, 4.5, 9.2],
      [0.3, 24, 17.2, 11.9, 4.4, 9.4],
      [0.68, 34, 26, 17, 1.4, 9.4],
    ]),
    circle: [9.8, 9.8, 12.6, -0.3],
  },
  {
    id: "france",
    model: "france",
    at: 6.35,
    centre: [-42, -22, -535],
    mood: "rose",
    lights: [0.3, 1],
    views: beside(1, [
      [-0.62, 18, 46, 19, 2.6, 8.4],
      [-0.24, 11, 19.4, 12.8, 3.6, 9.4],
      [0.3, -14, 15.6, 11.4, 3.3, 9.6],
      [0.68, -28, 26, 17, 1.4, 9.4],
    ]),
    circle: [9.8, 9.8, 13.2, 0.3],
  },
  {
    id: "sousse",
    model: "sousse",
    at: 8.55,
    centre: [46, -26, -710],
    mood: "dusk",
    lights: [0.4, 1],
    views: beside(-1, [
      [-0.72, -20, 46, 19, 2.4, 8.4],
      [-0.34, -12, 20.5, 13.6, 4.2, 9],
      [0.02, 4, 16.8, 12.6, 4.1, 8.9],
      [0.42, 20, 13.2, 11.2, 3.5, 8.95],
      [0.84, 32, 26, 17, 1.4, 9.4],
    ]),
    circle: [9.8, 9.8, 12.6, -0.3],
  },
  {
    id: "return",
    model: "hotel",
    at: 10.65,
    centre: [-44, -24, -890],
    mood: "night",
    lights: [0.6, 1],
    views: beside(1, [
      [-0.62, -20, 46, 19, 2.6, 9.6],
      [-0.24, -6, 19.6, 11.9, 3.5, 10.2],
      [0.34, 20, 18.6, 12.9, 3.4, 11.4],
      [0.72, 32, 28, 18, 1.4, 10.4],
    ]),
    circle: [13, 12, 12.2, 0.27],
  },
  {
    id: "london",
    model: "london",
    at: 12.65,
    centre: [46, -24, -1070],
    mood: "night",
    lights: [0.25, 1],
    views: beside(-1, [
      [-0.62, -18, 46, 19, 2.4, 8.6],
      [-0.24, -10, 19.6, 12.6, 4.6, 9.8],
      [0.34, 13, 16.6, 11.5, 4.3, 10],
      [0.72, 28, 26, 17, 1.4, 9.4],
    ]),
    circle: [9.8, 9.8, 13.2, -0.3],
  },
  {
    id: "world",
    model: "earth",
    at: 14.95,
    centre: [0, -10, -1290],
    mood: "dawn",
    lights: [1, 1],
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
  },
];

export const END = 15.4;

/** Upright screens: the world stands in the upper half, the text below it. */
export const uprightViews = ({ id, views }: Stop): View[] => {
  if (id === "takeoff") {
    return [
      {
        when: 0,
        turn: 3,
        distance: 22,
        height: 0.2,
        look: [0, -1.2, 0],
        fov: 46,
      },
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
  }
  if (id === "world") {
    return views.map((view, i) => ({
      ...view,
      distance: view.distance * [1.1, 1.42, 1.45][i],
      look: [0, -5.6, 0],
      fov: 46,
    }));
  }
  return views.map((view) => ({
    ...view,
    distance: view.distance * 1.26,
    height: view.height + 1.9,
    look: [0, id === "return" ? 9 : 5.9, 0],
    fov: 48,
  }));
};

/** Shows a world on the right, with room for a title on the left. */
const island = (
  id: IslandId,
  at: number,
  x: number,
  mood: Mood,
  [turn, distance, height, shift, up]: Framing,
): Stop<IslandId> => ({
  id,
  model: id,
  at,
  centre: [x, -24, 420],
  mood,
  lights: [1, 1],
  views: [{ when: 0, turn, distance, height, look: [-shift, up, 0] }],
  circle: [9.8, 9.8, 12.9, 0.3],
});

/** turn, distance, height, how far the world moves aside, height of the middle */
type Framing = [number, number, number, number, number];

export const islands: Stop<IslandId>[] = [
  island("desert", 102, 0, "gold", [-8, 18, 12.4, 4.4, 9.1]),
  island("campus", 104, 260, "rose", [-6, 17.4, 12.2, 4.4, 9.2]),
  island("library", 106, 520, "dusk", [-6, 17.4, 12.2, 4.4, 9.2]),
];

export const places: Stop[] = [...stops, ...islands];

/** Where a page stays: a moment of the trip or an island. */
export type PageScene = { at: number; wide: View; tall: View };

const page = (
  id: PlaceId,
  moment: number,
  framing?: Framing,
  fov = 38,
): PageScene => {
  const place = places.find((item) => item.id === id) as Stop;
  const upright = uprightViews(place);
  const [turn, distance, height, shift, up] = framing ?? [0, 0, 0, 0, 0];
  return {
    at: place.at + moment,
    wide: framing
      ? { when: moment, turn, distance, height, look: [-shift, up, 0], fov }
      : place.views[0],
    tall: {
      ...upright[id === "takeoff" ? 0 : Math.min(2, upright.length - 1)],
      when: moment,
    },
  };
};

export const pageScenes: Record<PlaceId, PageScene> = {
  takeoff: page("takeoff", 0, [-14, 27, 3, 7.4, 0.6]),
  tunis: page("tunis", 0, [-8, 18, 12.4, 4.3, 9.1]),
  hotel: page("hotel", 0, [-16, 19.4, 12.9, 5.7, 9.2]),
  france: page("france", 0, [2, 17.4, 12.2, 4.4, 9.4]),
  sousse: page("sousse", 0.1, [-9, 15.4, 12, 3.9, 8.9]),
  return: page("return", 0.42, [-4, 19.4, 13.2, 4.6, 11.2]),
  london: page("london", 0.34, [-6, 18, 12.2, 4.7, 9.9]),
  world: page("world", 0.3, [6, 28.6, 6.8, 7.4, 1.9], 40),
  desert: page("desert", 0),
  campus: page("campus", 0),
  library: page("library", 0),
};
