import { beforeEach, describe, expect, it, vi } from "vitest";

import { animationsState, flightMode, setAnimations } from "@/lib/animations";

type Device = {
  reducedMotion?: boolean;
  saveData?: boolean;
  memory?: number;
  webgl?: boolean;
  storage?: Map<string, string> | null;
};

const useDevice = ({
  reducedMotion = false,
  saveData = false,
  memory = 8,
  webgl = true,
  storage = new Map(),
}: Device = {}) => {
  const localStorage = {
    getItem: (key: string) => {
      if (!storage) throw new Error("blocked");
      return storage.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (!storage) throw new Error("blocked");
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      if (!storage) throw new Error("blocked");
      storage.delete(key);
    },
  };
  vi.stubGlobal("window", {
    localStorage,
    matchMedia: () => ({ matches: reducedMotion }),
    dispatchEvent: vi.fn(),
    DecompressionStream: class {},
    ...(webgl ? { WebGL2RenderingContext: class {} } : {}),
  });
  vi.stubGlobal("navigator", {
    deviceMemory: memory,
    connection: { saveData },
  });
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
};

/** What the page head and the canvas do with the answer. */
const applyMode = () => {
  document.documentElement.dataset.flight = flightMode();
};

describe("choice between the 3D view and still images", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("runs live on an ordinary device", () => {
    useDevice();
    expect(flightMode()).toBe("live");
    applyMode();
    expect(animationsState()).toBe("on");
  });

  it("offers no switch when the 3D view could not start", () => {
    useDevice();
    document.documentElement.dataset.flight = "still";
    expect(animationsState()).toBeNull();
  });

  it.each([
    ["the visitor asks the system for less motion", { reducedMotion: true }],
    ["the visitor saves data", { saveData: true }],
    ["the device has very little memory", { memory: 0.5 }],
    ["there is no WebGL", { webgl: false }],
  ])("shows images when %s", (_, device) => {
    useDevice(device);
    expect(flightMode()).toBe("still");
    applyMode();
    expect(animationsState()).toBeNull();
  });

  it("remembers that the visitor stopped the movement", () => {
    useDevice();
    setAnimations(false);
    expect(flightMode()).toBe("still");
    applyMode();
    expect(animationsState()).toBe("off");

    setAnimations(true);
    expect(flightMode()).toBe("live");
  });

  it("works without storage", () => {
    useDevice({ storage: null });
    expect(flightMode()).toBe("live");
    setAnimations(false);
    applyMode();
    expect(animationsState()).toBe("off");
  });

  it("uses nothing from outside, so that it can run inside the page head", () => {
    useDevice();
    const alone = new Function(`return (${flightMode.toString()})()`);
    expect(alone()).toBe("live");
  });
});
