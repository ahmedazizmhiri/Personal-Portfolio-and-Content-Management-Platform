export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AboutIntro } from "@/components/site/about-intro";
import { PageHead } from "@/components/site/page-head";
import { CmsPageSections } from "@/components/site/page-sections";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { getPortfolioContent } from "@/lib/cms";
import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import { sceneForPage } from "@/lib/scenes";
import { createCmsPageMetadata } from "@/lib/seo/metadata";
import { profilePageSchema } from "@/lib/seo/schema";

export async function generateMetadata(): Promise<Metadata> {
  return createCmsPageMetadata(await getPortfolioContent(), "about");
}

export default async function AboutPage() {
  const content = await getPortfolioContent();
  const route = resolveCmsPageRoute(content, "about");
  if (route.mode === "not-found") notFound();

  // The first text block introduces the page, next to the portrait.
  const intro = route.page.sections.find(
    (section) =>
      section.sectionType === "rich_text" && section.title && section.description,
  );

  return (
    <main id="main-content" tabIndex={-1} className="page">
      <JsonLd data={profilePageSchema(content.profile)} />
      <Breadcrumbs path="/about" name={route.page.title} />
      <PageHead
        title={intro?.title || route.page.title}
        scene={sceneForPage(route.page)}
      />
      <div className="paper">
        <AboutIntro
          text={intro?.description || content.about.body}
          profile={content.profile}
        />
      </div>
      <CmsPageSections
        content={content}
        pageKey="about"
        head={false}
        omit={[intro?.id]}
      />
    </main>
  );
}
