import { describe, expect, it } from "vitest";

import { contentSnapshot } from "@/data/content-snapshot";
import { chapterLimits, story } from "@/data/story";
import type { ChapterContent } from "@/lib/cms-types";
import { sceneForPage, sceneForProject } from "@/lib/scenes";
import { validateCmsRow } from "@/lib/security/validation";
import { getStory } from "@/lib/story";

const slugs = contentSnapshot.projects.map(({ slug }) => String(slug));
const projects = slugs.map((slug) => ({ slug })) as Parameters<
  typeof getStory
>[0]["projects"];

const chapter = (values: Partial<ChapterContent>): ChapterContent => ({
  scene: "sky",
  place: "Somewhere",
  title: "A chapter",
  text: "A text.",
  linkLabel: "",
  linkUrl: "",
  ...values,
});

describe("story of the home page", () => {
  it("is complete without the CMS", () => {
    const { chapters, scenes } = getStory({ story: [], projects });

    expect(chapters.map(({ title }) => title)).toEqual(
      story.map(({ title }) => title),
    );
    expect(scenes[scenes.length - 1]).toBe("world");
    expect(chapters.map(({ side }) => side)).toEqual([
      "left",
      "right",
      "left",
      "right",
      "left",
      "right",
      "left",
    ]);
  });

  it("can be copied into the CMS as it is", () => {
    for (const { scene, place, title, text, linkLabel, linkUrl } of story) {
      const row = {
        scene,
        place,
        title,
        body: text,
        link_label: linkLabel,
        link_url: linkUrl,
      };
      expect(validateCmsRow("story_chapters", row).success, title).toBe(true);
      expect(text.length).toBeLessThanOrEqual(chapterLimits.body);
    }
  });

  it("is replaced by the chapters of the CMS, with the Earth at the end", () => {
    const { chapters, scenes } = getStory({
      projects,
      story: [
        chapter({ title: "The end", scene: "world" }),
        chapter({ title: "One", scene: "hotel" }),
        chapter({ title: "Two", scene: "hotel" }),
      ],
    });

    expect(chapters.map(({ title, id }) => [title, id])).toEqual([
      ["One", "hotel"],
      ["Two", "hotel-2"],
      ["The end", "world"],
    ]);
    expect(scenes).toEqual(["hotel", "hotel", "world"]);
    expect(chapters[0].at).toBeLessThan(chapters[1].at);
  });

  it("shows a chapter with the sky when its world cannot be there", () => {
    const { chapters } = getStory({
      projects,
      story: [
        chapter({ title: "First Earth", scene: "world" }),
        chapter({ title: "Name", scene: "takeoff" }),
        chapter({ title: "Last Earth", scene: "world" }),
      ],
    });

    expect(chapters.map(({ title, scene }) => [title, scene])).toEqual([
      ["First Earth", "sky"],
      ["Name", "sky"],
      ["Last Earth", "world"],
    ]);
  });

  it("drops links that lead to no public project", () => {
    const { chapters } = getStory({
      projects,
      story: [
        chapter({ linkLabel: "Old", linkUrl: "/projects/no-longer-public" }),
        chapter({ linkLabel: "New", linkUrl: `/projects/${slugs[0]}#images` }),
        chapter({ linkLabel: "Write", linkUrl: "/contact" }),
      ],
    });

    expect(chapters.map(({ link }) => link?.label)).toEqual([
      undefined,
      "New",
      "Write",
    ]);
  });
});

describe("worlds of projects and pages", () => {
  it("shows the project of a chapter in the world of the chapter", () => {
    for (const { linkUrl, scene } of story) {
      const slug = linkUrl.match(/^\/projects\/(.+)$/)?.[1];
      if (!slug) continue;
      expect(slugs).toContain(slug);
      expect(sceneForProject({ slug })).toBe(scene);
    }
  });

  it("differs for every project, and new projects get the sky", () => {
    const scenes = slugs.map((slug) => sceneForProject({ slug }));

    expect(new Set(scenes).size).toBe(scenes.length);
    expect(sceneForProject({ slug: "a-project-from-tomorrow" })).toBe("sky");
  });

  it("follows the choice of the CMS", () => {
    expect(sceneForProject({ slug: slugs[0], scene: "desert" })).toBe("desert");
    expect(sceneForPage({ pageKey: "about", scene: "campus" })).toBe("campus");
    expect(sceneForPage({ pageKey: "about" })).toBe("hotel");
    expect(sceneForPage({ pageKey: "talks" })).toBe("sky");
  });
});
