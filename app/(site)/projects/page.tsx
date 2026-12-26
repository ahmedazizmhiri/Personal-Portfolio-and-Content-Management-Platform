export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CmsPageSections } from "@/components/site/page-sections";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { getPortfolioContent } from "@/lib/cms";
import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import { createCmsPageMetadata } from "@/lib/seo/metadata";
import { projectListSchema } from "@/lib/seo/schema";

export async function generateMetadata(): Promise<Metadata> {
  return createCmsPageMetadata(await getPortfolioContent(), "projects");
}

export default async function ProjectsPage() {
  const content = await getPortfolioContent();
  const route = resolveCmsPageRoute(content, "projects");
  if (route.mode === "not-found") notFound();

  return (
    <main id="main-content" tabIndex={-1} className="page">
      <JsonLd data={projectListSchema(content.projects)} />
      <Breadcrumbs path="/projects" name={route.page.title} />
      <CmsPageSections content={content} pageKey="projects" />
    </main>
  );
}
