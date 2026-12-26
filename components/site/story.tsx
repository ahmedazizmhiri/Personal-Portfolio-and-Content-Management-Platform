import type { CSSProperties } from "react";

import { TrackedLink } from "@/components/analytics/tracked-link";
import { Still } from "@/components/flight/still";
import { Name } from "@/components/site/name";
import { StoryDirector } from "@/components/site/story-director";
import { opening } from "@/data/story";
import type { HeroContentData } from "@/lib/cms-types";
import type { Chapter, Story as StoryContent } from "@/lib/story";

const START = "takeoff";

/** The text of a stop comes up this much before the middle of the stop. */
const EARLY = 0.42;

/** Up to here, the names of all stops fit beside each other on the route. */
const ROOMY = 9;

/**
 * The home page: a flight along the chapters, steered by the scroll.
 * Without 3D the same chapters follow each other as full-screen pictures.
 */
export function Story({
  hero,
  role,
  story: { chapters, scenes, end },
}: {
  hero: HeroContentData;
  /** Present job title. */
  role: string;
  story: StoryContent;
}) {
  const last = chapters.length - 1;
  const stops = [0, ...chapters.map(({ at }) => at)];

  /** Start and length of each chapter on the scroll, in screens. */
  const reach = (stop: number) => {
    const from = stop === 0 ? 0 : stops[stop] - EARLY;
    const to = stop > last ? end + 1 : stops[stop + 1] - EARLY;
    return { "--from": from, "--length": to - from } as CSSProperties;
  };

  return (
    <StoryDirector early={EARLY} scenes={scenes} stops={stops} end={end}>
      <Still scene="takeoff" priority />
      <div className="trip" style={{ "--screens": end + 1 } as CSSProperties}>
        <section className="chapter opening" id={START} style={reach(0)}>
          <div className="panel">
            <div className="words">
              <h1>
                <span className="sr-only">{hero.title}. </span>
                {hero.openingLine || opening.line}
              </h1>
              {role ? <p>{role}</p> : null}
              <a href={`#${chapters[0].id}`} className="button">
                {hero.openingButton || opening.button}
              </a>
            </div>
          </div>
        </section>
        {chapters.map((chapter, index) => (
          <section
            key={chapter.id}
            className="chapter"
            id={chapter.id}
            data-side={chapter.side}
            style={reach(index + 1)}
          >
            <div className="panel">
              <Still scene={chapter.scene} described />
              <div className="words">
                <h2>{chapter.title}</h2>
                <p>
                  <Name>{chapter.text}</Name>
                </p>
                {index === last ? (
                  <Farewell hero={hero} chapter={chapter} />
                ) : chapter.link ? (
                  <p>
                    <TrackedLink
                      href={chapter.link.href}
                      className="link"
                      analyticsEvent={{
                        event: "project_explore_click",
                        project_slug: chapter.link.href.split("/").pop() ?? "",
                        project_title: chapter.title,
                        cta_location: "homepage",
                      }}
                    >
                      {chapter.link.label}
                    </TrackedLink>
                  </p>
                ) : null}
              </div>
            </div>
          </section>
        ))}
      </div>

      <nav
        className="route"
        aria-label="Stops of the flight"
        data-full={stops.length > ROOMY || undefined}
        style={{ "--stops": stops.length } as CSSProperties}
      >
        <ul>
          {[{ id: START, place: opening.place }, ...chapters].map(
            ({ id, place }) => (
              <li key={id}>
                <a href={`#${id}`}>
                  <span>{place}</span>
                </a>
              </li>
            ),
          )}
        </ul>
        <svg className="route-plane" viewBox="0 0 46 30" aria-hidden="true">
          <path d="M44 15c0 1.9-3.4 3.1-7 3.1h-9.6L18.7 29h-4.3l4.3-10.9H9.5L6 22.4H2.7L4.9 15 2.7 7.6H6l3.5 4.3h9.2L14.4 1h4.3l8.7 10.9H37c3.6 0 7 1.2 7 3.1Z" />
        </svg>
      </nav>
    </StoryDirector>
  );
}

/** End of the trip: write, look around, or take the CV. */
function Farewell({
  hero,
  chapter,
}: {
  hero: HeroContentData;
  chapter: Chapter;
}) {
  return (
    <p className="actions">
      {chapter.link ? (
        <TrackedLink
          href={chapter.link.href}
          className="button"
          analyticsEvent={{
            event: "contact_cta_click",
            cta_location: "hero",
            cta_label: chapter.link.label,
          }}
        >
          {chapter.link.label}
        </TrackedLink>
      ) : null}
      {hero.primaryCtaHref && hero.primaryCtaLabel ? (
        <TrackedLink
          href={hero.primaryCtaHref}
          className="link"
          analyticsEvent={{
            event: "project_explore_click",
            cta_location: "homepage",
          }}
        >
          {hero.primaryCtaLabel}
        </TrackedLink>
      ) : null}
      {hero.secondaryCtaHref && hero.secondaryCtaLabel ? (
        <TrackedLink
          href={hero.secondaryCtaHref}
          className="link"
          analyticsEvent={{ event: "resume_view_click", cta_location: "hero" }}
        >
          {hero.secondaryCtaLabel}
        </TrackedLink>
      ) : null}
    </p>
  );
}
