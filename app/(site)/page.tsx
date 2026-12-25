export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CmsPageSections } from "@/components/site/page-sections";
import { Story } from "@/components/site/story";
import { getPortfolioContent } from "@/lib/cms";
import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import { createCmsPageMetadata } from "@/lib/seo/metadata";
import { getStory, isFlightSection } from "@/lib/story";

export async function generateMetadata(): Promise<Metadata> {
  return createCmsPageMetadata(await getPortfolioContent(), "home");
}

export default async function HomePage() {
  const content = await getPortfolioContent();
  const route = resolveCmsPageRoute(content, "home");
  if (route.mode === "not-found") notFound();

  const { sections } = route.page;
  const hero = sections.find((section) => section.sectionType === "hero");
  const flight = sections.find(isFlightSection);

  return (
    <main id="main-content" tabIndex={-1} className="home">
      <Story
        hero={{ ...content.hero, title: hero?.title || content.hero.title }}
        role={content.profile.mainTitle}
        chapters={getStory(flight)}
      />
      <CmsPageSections
        content={content}
        pageKey="home"
        head={false}
        omit={[hero?.id, flight?.id]}
      />
    </main>
  );
}
