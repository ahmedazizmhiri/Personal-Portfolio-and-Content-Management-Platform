export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Certifications, Education } from "@/components/site/lists";
import { PageHead } from "@/components/site/page-head";
import { CmsPageSections } from "@/components/site/page-sections";
import { ResumeDownloads } from "@/components/site/resume";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { getPortfolioContent } from "@/lib/cms";
import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import { sceneForPage } from "@/lib/scenes";
import { createCmsPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return createCmsPageMetadata(await getPortfolioContent(), "resume");
}

export default async function ResumePage() {
  const content = await getPortfolioContent();
  const route = resolveCmsPageRoute(content, "resume");
  if (route.mode === "not-found") notFound();

  const intro = route.page.sections.find(
    (section) => section.sectionType === "rich_text",
  );

  return (
    <main id="main-content" tabIndex={-1} className="page">
      <Breadcrumbs path="/resume" name={route.page.title} />
      <PageHead
        title={route.page.title}
        lead={intro?.description}
        scene={sceneForPage(route.page)}
      >
        <ResumeDownloads resumes={content.resumes} />
      </PageHead>
      <div className="paper">
        <Education education={content.education} title="Education" />
        <Certifications
          certifications={content.certifications}
          title="Certifications"
          preview
        />
      </div>
      <CmsPageSections
        content={content}
        pageKey="resume"
        head={false}
        omit={[intro?.id]}
      />
    </main>
  );
}
