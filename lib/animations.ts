/**
 * Whether the visitor sees the moving 3D view or still images. The operating
 * system and the device decide first; the button in the header can switch the
 * movement off as well.
 */
const CHANGE_EVENT = "animations-change";

export type FlightMode = "live" | "still";

/**
 * Also runs as an inline script before the page is painted, so it must not use
 * anything from outside. Very low windows, such as at a strong zoom, get still
 * images as well: every text then has the room it needs.
 */
export function flightMode(): FlightMode {
  type Hints = Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const { connection, deviceMemory = 4 } = navigator as Hints;
  let stopped = document.documentElement.dataset.motion === "off";
  try {
    stopped ||= window.localStorage.getItem("animations") === "off";
  } catch {
    // Storage can be blocked. Movement is then on.
  }
  return stopped ||
    window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 18rem)")
      .matches ||
    connection?.saveData === true ||
    deviceMemory <= 1 ||
    !("WebGL2RenderingContext" in window) ||
    !("DecompressionStream" in window)
    ? "still"
    : "live";
}

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const wasSwitchedOff = () => {
  if (document.documentElement.dataset.motion === "off") return true;
  try {
    return window.localStorage.getItem("animations") === "off";
  } catch {
    return false;
  }
};

/** null: the device does not run the 3D view, so there is nothing to switch. */
export const animationsState = (): "on" | "off" | null => {
  if (document.documentElement.dataset.flight === "live") return "on";
  return wasSwitchedOff() && !prefersReducedMotion() ? "off" : null;
};

/** Tells when the page changes between the 3D view and still images. */
export const watchFlightMode = (listener: () => void) => {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-flight"],
  });
  return () => observer.disconnect();
};

export const setAnimations = (on: boolean) => {
  const root = document.documentElement;
  if (on) delete root.dataset.motion;
  else root.dataset.motion = "off";
  try {
    if (on) window.localStorage.removeItem("animations");
    else window.localStorage.setItem("animations", "off");
  } catch {
    // The choice then lasts until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const watchAnimations = (listener: () => void) => {
  const system = window.matchMedia(
    "(prefers-reduced-motion: reduce), (max-height: 18rem)",
  );
  window.addEventListener(CHANGE_EVENT, listener);
  system.addEventListener("change", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    system.removeEventListener("change", listener);
  };
};
