"use client";

import { useSyncExternalStore } from "react";

import {
  animationsState,
  setAnimations,
  watchFlightMode,
} from "@/lib/animations";

/** Stops and starts the 3D view. Hidden where the device does not run it. */
export function AnimationsButton() {
  const state = useSyncExternalStore(
    watchFlightMode,
    animationsState,
    () => null,
  );
  if (!state) return null;
  const label = state === "on" ? "Pause animations" : "Play animations";

  return (
    <button
      type="button"
      className="bar-pause"
      aria-label={label}
      title={label}
      onClick={() => setAnimations(state === "off")}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path
          d={
            state === "on"
              ? "M5 3h3.5v14H5zM11.5 3H15v14h-3.5z"
              : "M5 3l12 7-12 7z"
          }
        />
      </svg>
    </button>
  );
}
