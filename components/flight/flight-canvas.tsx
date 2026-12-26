"use client";

import { useEffect, useRef } from "react";

import { flightDeck, type Wish } from "@/components/flight/current";
import type { Flight, Goal } from "@/components/flight/flight";
import type { SceneId } from "@/components/flight/route";
import { flightMode, watchAnimations } from "@/lib/animations";

const ASSETS = "/flight/v1/";
const FADE = 420;

const contextSettings: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: "high-performance",
  failIfMajorPerformanceCaveat: true,
};

/**
 * Without a graphics card the browser would draw every pixel by itself, far
 * too slowly. Not every browser admits that when it is asked for a context.
 */
const openContext = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("webgl2", contextSettings);
  if (!context) return null;
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const device = String(
    context.getParameter(
      info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER,
    ),
  );
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(device)
    ? null
    : context;
};

const wait = (time: number) =>
  new Promise((resolve) => setTimeout(resolve, time));

const whenIdle = (task: () => void) => {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(task, { timeout: 1_200 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(task, 200);
  return () => clearTimeout(id);
};

const goalOf = (wish: Wish): Goal =>
  wish.kind === "trip"
    ? { kind: "trip", at: flightDeck.steering?.position() ?? 0 }
    : wish;

const storyOf = (scenes: readonly SceneId[]) => scenes.join(" ");

/**
 * One sky for the whole site. It stays mounted while pages change, so the
 * camera can fly from the story to a project without starting again.
 */
export function FlightCanvas({
  scenes,
}: {
  /** The worlds of the story, for visitors who start on another page. */
  scenes: readonly SceneId[];
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const planned = storyOf(scenes);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const root = document.documentElement;
    let story = planned;
    let stop = () => {};

    const start = () => {
      const controller = new AbortController();
      const { signal } = controller;
      // A canvas keeps its lost context, so every start gets a new one.
      const canvas = document.createElement("canvas");
      host.replaceChildren(canvas);

      let engine: Flight | null = null;
      let ready = false;
      let served: Wish | null = null;
      let cancelIdle = () => {};

      const showImages = () => {
        stop();
        root.dataset.flight = "still";
      };

      const run = () => {
        if (!engine || !ready) return;
        if (document.hidden || flightDeck.covered) engine.stop();
        else engine.start();
      };

      const live = (on: boolean) => host.toggleAttribute("data-live", on);

      /** Follows the wish of the page. */
      const serve = async () => {
        const { wish } = flightDeck;
        if (!engine || !ready || !wish) return;
        if (wish === served) {
          run();
          return;
        }
        // The owner has changed the story since the visitor came to the site.
        if (wish.kind === "trip" && storyOf(wish.scenes) !== story) {
          stop();
          start();
          return;
        }
        served = wish;
        const goal = goalOf(wish);
        if (engine.isNear(goal)) {
          engine.glideTo(goal);
          run();
          return;
        }
        // The still image of the page shows until its world is there.
        live(false);
        await wait(FADE);
        await engine.jump(goalOf(wish));
        if (signal.aborted || served !== wish) return;
        run();
        live(true);
      };

      const open = async () => {
        const context = openContext(canvas);
        if (!context) {
          showImages();
          return;
        }
        const [{ Flight: Engine }, { planRoute }] = await Promise.all([
          import("@/components/flight/flight"),
          import("@/components/flight/route"),
        ]);
        const { wish } = flightDeck;
        if (signal.aborted || !wish) return;
        served = wish;
        if (wish.kind === "trip") story = storyOf(wish.scenes);
        const route = planRoute(story.split(" ") as SceneId[]);
        const opened = new Engine(canvas, context, ASSETS, route);
        engine = opened;
        opened.onFrame = (at) => flightDeck.steering?.onFrame(at);
        opened.onTooSlow = showImages;
        await opened.open(goalOf(wish));
        if (signal.aborted) return;
        ready = true;
        flightDeck.jump = async (at, scroll) => {
          root.dataset.veil = "";
          await wait(FADE);
          scroll();
          try {
            await opened.jump({ kind: "trip", at });
            await wait(60);
            delete root.dataset.veil;
          } catch (error) {
            giveUp(error);
          }
        };
        listen(opened);
        await serve();
        // The first frame is drawn before the image makes way for it.
        await wait(80);
        if (!signal.aborted) live(true);
      };

      const listen = (flight: Flight) => {
        const on = { signal, passive: true } as const;
        const follow = () => {
          const { wish, steering } = flightDeck;
          if (wish?.kind === "trip" && steering) {
            flight.follow(steering.position());
          }
        };
        window.addEventListener("scroll", follow, on);
        window.addEventListener(
          "resize",
          () => {
            flight.resize();
            follow();
          },
          on,
        );
        window.addEventListener(
          "pointermove",
          (event) => {
            if (event.pointerType === "touch") return;
            flight.point(
              (event.clientX / window.innerWidth) * 2 - 1,
              (event.clientY / window.innerHeight) * 2 - 1,
            );
          },
          on,
        );
        document.addEventListener("visibilitychange", run, on);

        // A sideways drag turns the world. An upright one scrolls the page.
        let from: { x: number; time: number } | null = null;
        const release = () => {
          from = null;
          flight.release();
        };
        canvas.addEventListener(
          "pointerdown",
          (event) => {
            if (event.button !== 0) return;
            from = { x: event.clientX, time: event.timeStamp };
            canvas.setPointerCapture(event.pointerId);
          },
          on,
        );
        canvas.addEventListener(
          "pointermove",
          (event) => {
            if (!from) return;
            flight.drag(
              (event.clientX - from.x) / Math.min(window.innerWidth, 1100),
              (event.timeStamp - from.time) / 1000,
            );
            from = { x: event.clientX, time: event.timeStamp };
          },
          on,
        );
        canvas.addEventListener("pointerup", release, on);
        canvas.addEventListener("pointercancel", release, on);
      };

      const unwatch = flightDeck.watch(() => void serve().catch(giveUp));
      const giveUp = (error: unknown) => {
        if (signal.aborted) return;
        console.warn("The 3D view could not start. Images are shown.", error);
        showImages();
      };

      // Text and images come first.
      const schedule = () => {
        cancelIdle = whenIdle(() => void open().catch(giveUp));
      };
      if (document.readyState === "complete") schedule();
      else window.addEventListener("load", schedule, { once: true, signal });

      canvas.addEventListener("webglcontextlost", giveUp, { signal });

      stop = () => {
        controller.abort();
        unwatch();
        cancelIdle();
        flightDeck.jump = null;
        engine?.destroy();
        host.replaceChildren();
        live(false);
        delete root.dataset.veil;
        stop = () => {};
      };
    };

    const update = () => {
      const mode = flightMode();
      root.dataset.flight = mode;
      stop();
      if (mode === "live") start();
    };
    update();
    const unwatch = watchAnimations(update);
    return () => {
      unwatch();
      stop();
    };
  }, [planned]);

  return (
    <>
      <div ref={hostRef} className="sky" aria-hidden="true" />
      <div className="veil" aria-hidden="true" />
    </>
  );
}
