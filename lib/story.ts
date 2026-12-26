import { planRoute, type SceneId } from "@/components/flight/route";
import { story as builtIn } from "@/data/story";
import type { ChapterContent, PortfolioContent } from "@/lib/cms-types";

/** A chapter as the home page shows it. */
export type Chapter = {
  /** Its anchor on the page. */
  id: string;
  scene: SceneId;
  place: string;
  title: string;
  text: string;
  link?: { href: string; label: string };
  /** On which side the text stands. The world takes the other one. */
  side: "left" | "right";
  /** Middle of its stop on the scroll, in screens. */
  at: number;
};

export type Story = {
  chapters: Chapter[];
  /** The worlds in the order of the flight, for the 3D view. */
  scenes: SceneId[];
  /** End of the trip on the scroll, in screens. */
  end: number;
};

/**
 * The Earth ends the trip, wherever it stands in the CMS. It can only be there
 * once, and the name in the clouds is the start: such a chapter gets the sky.
 */
const inFlightOrder = (chapters: ChapterContent[]): ChapterContent[] => {
  const earth = chapters.map(({ scene }) => scene).lastIndexOf("world");
  const before = chapters
    .filter((_, index) => index !== earth)
    .map((chapter) =>
      chapter.scene === "world" || chapter.scene === "takeoff"
        ? { ...chapter, scene: "sky" as const }
        : chapter,
    );
  return earth < 0 ? before : [...before, chapters[earth]];
};

/** The built-in story as rows of the CMS, to go on from there. */
export const builtInRows = () =>
  builtIn.map(
    ({ scene, place, title, text, linkLabel, linkUrl }, index) => ({
      scene,
      place,
      title,
      body: text,
      link_label: linkLabel,
      link_url: linkUrl,
      sort_order: index * 10,
      published: true,
    }),
  );

/** The chapters of the CMS, or the built-in story as long as there are none. */
export const getStory = ({
  story,
  projects,
}: Pick<PortfolioContent, "story" | "projects">): Story => {
  const told = inFlightOrder(story.length > 0 ? story : builtIn);
  const scenes = told.map(({ scene }) => scene);
  const { stops, end } = planRoute(scenes);

  // A link to a project that is not public would lead nowhere.
  const leadsSomewhere = (href: string) => {
    const slug = /^\/projects\/([^/?#]+)/.exec(href)?.[1];
    return !slug || projects.some((project) => project.slug === slug);
  };

  const chapters = told.map((chapter, index): Chapter => {
    const { scene, place, title, text, linkLabel, linkUrl } = chapter;
    const { id, side, at } = stops[index + 1];
    return {
      id,
      scene,
      place,
      title,
      text,
      link:
        linkLabel && linkUrl && leadsSomewhere(linkUrl)
          ? { href: linkUrl, label: linkLabel }
          : undefined,
      side: side === 1 ? "left" : "right",
      at,
    };
  });
  return { chapters, scenes, end };
};
