import { type Chapter, story } from "@/data/story";
import type { PageSectionContent } from "@/lib/cms-types";

export const isFlightSection = (section: PageSectionContent) =>
  section.sectionType === "custom_cards" && section.layoutVariant === "flight";

/** The story, with the texts of the CMS where there are any. */
export const getStory = (section?: PageSectionContent): Chapter[] =>
  story.map((chapter, index) => {
    const card = section?.items[index];
    if (!card) return chapter;
    return {
      ...chapter,
      title: card.title || chapter.title,
      label: card.subtitle || chapter.label,
      text: card.description || chapter.text,
      link:
        card.linkUrl && card.linkLabel
          ? { href: card.linkUrl, label: card.linkLabel }
          : chapter.link,
    };
  });
