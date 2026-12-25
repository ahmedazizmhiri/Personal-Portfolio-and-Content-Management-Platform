"use client";

import {
  type PropsWithChildren,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import { flightDeck } from "@/components/flight/current";
import type { SceneId } from "@/components/flight/route";

/** The part of a page through which the sky is seen. */
export function Scene({
  id,
  as: Tag = "header",
  className,
  children,
}: PropsWithChildren<{
  id: SceneId;
  as?: "header" | "div";
  className?: string;
}>) {
  const ref = useRef<HTMLDivElement>(null);

  // Before the browser scrolls to the top of the new page, so that the camera
  // does not follow that scroll.
  useLayoutEffect(() => {
    flightDeck.ask({ kind: "page", scene: id });
  }, [id]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const watcher = new IntersectionObserver(
      ([{ isIntersecting }]) => flightDeck.cover(!isIntersecting),
      // Counts as gone when only the space behind the header is left.
      { rootMargin: "-76px 0px 0px 0px" },
    );
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
