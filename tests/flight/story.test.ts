import { describe, expect, it } from "vitest";

import { contentSnapshot } from "@/data/content-snapshot";
import { story } from "@/data/story";
import type { PageSectionContent } from "@/lib/cms-types";
import { sceneForProject } from "@/lib/scenes";
import { getStory, isFlightSection } from "@/lib/story";

const slugs = contentSnapshot.projects.map(({ slug }) => String(slug));

const flightSection = (
  items: Partial<PageSectionContent["items"][number]>[],
): PageSectionContent => ({
  id: "flight",
  pageKey: "home",
  sectionType: "custom_cards",
  title: "",
  subtitle: "",
  description: "",
  ctaLabel: "",
  ctaHref: "",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  displayOrder: 10,
  layoutVariant: "flight",
  updatedAt: "2026-12-25T00:00:00.000Z",
  items: items.map((item, index) => ({
    id: `card-${index}`,
    pageSectionId: "flight",
    title: "",
    subtitle: "",
    description: "",
    linkLabel: "",
    linkUrl: "",
    mediaUrl: "",
    mediaAlt: "",
    displayOrder: index,
    ...item,
  })),
});

describe("story of the home page", () => {
  it("is complete without the CMS", () => {
    expect(getStory()).toEqual(story);
    for (const { title, text, label } of story) {
      expect(title && text && label).toBeTruthy();
      expect(text.length).toBeLessThanOrEqual(160);
    }
  });

  it("takes the texts of the CMS and keeps the rest", () => {
    const section = flightSection([
      { title: "A new title", description: "A new text." },
      { linkUrl: "/about", linkLabel: "About me" },
    ]);
    const chapters = getStory(section);

    expect(isFlightSection(section)).toBe(true);
    expect(chapters).toHaveLength(story.length);
    expect(chapters[0]).toMatchObject({
      id: story[0].id,
      label: story[0].label,
      title: "A new title",
      text: "A new text.",
    });
    expect(chapters[1]).toMatchObject({
      title: story[1].title,
      link: { href: "/about", label: "About me" },
    });
    expect(chapters[2]).toEqual(story[2]);
  });

  it("links only to published projects, each beside its own world", () => {
    for (const { id, link } of story) {
      const slug = link?.href.match(/^\/projects\/(.+)$/)?.[1];
      if (!slug) continue;
      expect(slugs).toContain(slug);
      expect(sceneForProject(slug)).toBe(id);
    }
  });

  it("gives every project a different scene, and new projects the sky", () => {
    const scenes = slugs.map(sceneForProject);

    expect(new Set(scenes).size).toBe(scenes.length);
    expect(sceneForProject("a-project-from-tomorrow")).toBe("sky");
  });
});
