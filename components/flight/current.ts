import type { SceneId } from "./route";

/** What the page asks the sky to show. The story is steered by the scroll. */
export type Wish =
  | { kind: "trip"; scenes: readonly SceneId[] }
  | { kind: "page"; scene: SceneId };

type Steering = {
  /** Point of the trip for the present scroll position. */
  position: () => number;
  onFrame: (at: number) => void;
};

let wish: Wish | null = null;
let steering: Steering | null = null;
let covered = false;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/**
 * Pages and the canvas do not know each other: pages leave their wish here,
 * and the canvas, which stays while pages change, follows it.
 */
export const flightDeck = {
  get wish() {
    return wish;
  },
  get steering() {
    return steering;
  },
  /** Whether the page has scrolled over the whole sky. */
  get covered() {
    return covered;
  },
  ask(next: Wish, control: Steering | null = null) {
    wish = next;
    steering = control;
    covered = false;
    tell();
  },
  cover(next: boolean) {
    if (covered === next) return;
    covered = next;
    tell();
  },
  /** Goes to a far point of the trip through a cloud. Set by the canvas. */
  jump: null as ((at: number, scroll: () => void) => Promise<void>) | null,
  watch(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
