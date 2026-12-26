"use client";

import { type PropsWithChildren, useLayoutEffect, useRef } from "react";

import { flightDeck } from "@/components/flight/current";
import type { SceneId } from "@/components/flight/route";
import { prefersReducedMotion, watchFlightMode } from "@/lib/animations";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Longer ways, in screens, go through a cloud instead of past every world. */
const FAR = 2.7;

/** Room between the name of a stop and the edge of the screen, in pixels. */
const EDGE = 8;

/**
 * Connects the chapters, the route at the bottom and the 3D view: where the
 * visitor is on the scroll decides what each of them shows.
 */
export function StoryDirector({
  early,
  scenes,
  stops,
  end,
  children,
}: PropsWithChildren<{
  /** How much earlier than its stop a text comes up, in screens. */
  early: number;
  /** The worlds of the chapters. */
  scenes: SceneId[];
  /** Middle of every stop on the scroll, in screens. */
  stops: number[];
  end: number;
}>) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const trip = root?.querySelector<HTMLElement>(".trip");
    const plane = root?.querySelector<SVGElement>(".route-plane");
    if (!root || !trip || !plane) return;

    const page = document.documentElement;
    const isLive = () => page.dataset.flight === "live";
    const chapters = [...root.querySelectorAll<HTMLElement>(".chapter")].map(
      (element, i) => ({
        element,
        words: element.querySelector<HTMLElement>(".words") as HTMLElement,
        at: stops[i],
        shown: -1,
      }),
    );
    const links = [...root.querySelectorAll<HTMLAnchorElement>(".route a")];
    const last = chapters.length - 1;

    /** Scroll position of the middle of every stop, and of the end. */
    let marks: { top: number; at: number }[] = [];
    let dots: number[] = [];
    /** The stop that shows its name. */
    let named = -1;
    const measure = () => {
      named = -1;
      const top = trip.getBoundingClientRect().top + window.scrollY;
      const height = window.innerHeight;
      const live = isLive();
      marks = chapters.map(({ element, at }, i) => ({
        top: top + element.offsetTop + (live && i > 0 ? early * height : 0),
        at,
      }));
      if (live) marks.push({ top: top + trip.offsetHeight - height, at: end });
      dots = links.map((link) => {
        const item = link.parentElement as HTMLElement;
        return item.offsetLeft + item.offsetWidth / 2;
      });
    };

    const position = () => {
      const y = window.scrollY;
      let i = 0;
      while (i < marks.length - 2 && marks[i + 1].top <= y) i += 1;
      const from = marks[i];
      const to = marks[i + 1];
      const part = clamp((y - from.top) / Math.max(1, to.top - from.top));
      return from.at + (to.at - from.at) * part;
    };

    /** The other way round: where to scroll for a point of the trip. */
    const topOf = (at: number) => {
      let i = 0;
      while (i < marks.length - 2 && marks[i + 1].at <= at) i += 1;
      const from = marks[i];
      const to = marks[i + 1];
      return (
        from.top +
        (to.top - from.top) * clamp((at - from.at) / (to.at - from.at))
      );
    };

    /** A long name near the edge of the screen moves inwards. */
    const showName = (current: number) => {
      links.forEach((link, i) => {
        if (i === current) link.setAttribute("aria-current", "step");
        else link.removeAttribute("aria-current");
        const name = link.firstElementChild as HTMLElement;
        name.style.translate = "";
        if (i !== current) return;
        const { left, right } = name.getBoundingClientRect();
        const over = Math.max(0, right + EDGE - page.clientWidth);
        name.style.translate = `${Math.max(0, EDGE - left) - over}px 0`;
      });
      named = current;
    };

    const showRoute = (at: number) => {
      let current = 0;
      while (current < last && stops[current + 1] - 0.5 <= at) current += 1;
      if (current !== named) showName(current);
      let i = 0;
      while (i < last - 1 && stops[i + 1] <= at) i += 1;
      const part = clamp((at - stops[i]) / (stops[i + 1] - stops[i]));
      plane.style.translate = `${dots[i] + (dots[i + 1] - dots[i]) * part}px 0`;
      page.toggleAttribute("data-takeoff", at < 0.55);
    };

    const showWords = (at: number) => {
      let left = 0;
      let right = 0;
      chapters.forEach((chapter, i) => {
        const near = at - chapter.at;
        const into = i === 0 ? 1 : clamp((near + 0.78) / 0.34);
        const out =
          i === last ? 1 : clamp(((i === 0 ? 0.62 : 0.84) - near) / 0.3);
        const shown = Math.min(into, out);
        const { side } = chapter.element.dataset;
        if (side === "left") left = Math.max(left, shown);
        if (side === "right") right = Math.max(right, shown);
        if (chapter.shown === shown) return;
        chapter.shown = shown;
        chapter.words.style.opacity = String(shown);
      });
      root.style.setProperty("--left", left.toFixed(3));
      root.style.setProperty("--right", right.toFixed(3));
      root.style.setProperty("--low", clamp((0.75 - at) / 0.4).toFixed(3));
    };

    const onFrame = (at: number) => {
      showWords(at);
      showRoute(at);
    };
    const clearWords = () => {
      for (const chapter of chapters) {
        chapter.shown = -1;
        chapter.words.style.opacity = "";
      }
    };

    /** The stop a visitor has asked for and is still on the way to. */
    let goal: number | null = null;
    const go = (i: number, jump = false) => {
      const { top, at } = marks[i];
      goal = i;
      const far = Math.abs(at - position()) > FAR;
      if (isLive() && (far || jump) && flightDeck.jump) {
        void flightDeck.jump(at, () =>
          window.scrollTo({ top: marks[i].top, behavior: "instant" }),
        );
        return;
      }
      window.scrollTo({
        top,
        behavior: prefersReducedMotion() || !isLive() ? "instant" : "smooth",
      });
    };

    const handleClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const i = chapters.findIndex(
        ({ element }) => `#${element.id}` === link.getAttribute("href"),
      );
      if (i < 0) return;
      event.preventDefault();
      go(i);
      // Keyboard and screen reader users continue from the chapter.
      if (event.detail === 0) {
        chapters[i].element.focus({ preventScroll: true });
      }
    };

    // A link reached with the keyboard comes into view with its world.
    const handleFocus = (event: FocusEvent) => {
      const target = event.target as Element;
      const i = chapters.findIndex(({ element }) => element.contains(target));
      if (i < 0 || !target.matches("a:focus-visible")) return;
      if (!isLive() || chapters[i].shown < 0.9) go(i, true);
    };

    /** Where the visitor is: a point of the trip, and pixels after its end. */
    let here = 0;
    let after = 0;
    // Without the 3D view, the scroll itself moves the route.
    const handleScroll = () => {
      here = position();
      if (goal !== null && Math.abs(here - marks[goal].at) < 0.02) goal = null;
      after = Math.max(0, window.scrollY - marks[marks.length - 1].top);
      if (!isLive()) showRoute(here);
    };
    // The page gets shorter or longer when a phone is turned or the view
    // changes, but the visitor stays where they are.
    const stay = () => {
      const top = goal === null ? topOf(here) + after : marks[goal].top;
      window.scrollTo({ top, behavior: "instant" });
    };
    const forgetGoal = () => {
      goal = null;
    };
    let length = 0;
    const handleResize = () => {
      measure();
      // The bars of a phone's browser come and go without changing the length.
      if (length !== trip.offsetHeight) stay();
      length = trip.offsetHeight;
      handleScroll();
      showRoute(here);
    };
    const handleMode = () => {
      clearWords();
      measure();
      stay();
      length = trip.offsetHeight;
      showRoute(here);
    };

    for (const { element } of chapters) element.tabIndex = -1;
    measure();
    length = trip.offsetHeight;
    handleScroll();
    onFrame(here);
    if (!isLive()) clearWords();
    flightDeck.ask({ kind: "trip", scenes }, { position, onFrame });

    root.addEventListener("click", handleClick);
    trip.addEventListener("focusin", handleFocus);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, { passive: true });
    // Whoever scrolls by hand has changed their mind.
    window.addEventListener("wheel", forgetGoal, { passive: true });
    window.addEventListener("touchmove", forgetGoal, { passive: true });
    window.addEventListener("keydown", forgetGoal);
    const unwatch = watchFlightMode(handleMode);
    void document.fonts?.ready.then(handleResize);
    return () => {
      root.removeEventListener("click", handleClick);
      trip.removeEventListener("focusin", handleFocus);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", forgetGoal);
      window.removeEventListener("touchmove", forgetGoal);
      window.removeEventListener("keydown", forgetGoal);
      unwatch();
      page.removeAttribute("data-takeoff");
    };
  }, [early, scenes, stops, end]);

  return (
    <div ref={rootRef} className="story">
      {children}
    </div>
  );
}
