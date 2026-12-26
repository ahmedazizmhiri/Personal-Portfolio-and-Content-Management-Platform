export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CmsPageSections } from "@/components/site/page-sections";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { getPortfolioContent } from "@/lib/cms";
import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import { createCmsPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return createCmsPageMetadata(await getPortfolioContent(), "experience");
}

export default async function ExperiencePage() {
  const content = await getPortfolioContent();
  const route = resolveCmsPageRoute(content, "experience");
  if (route.mode === "not-found") notFound();

  return (
    <main id="main-content" tabIndex={-1} className="page">
      <Breadcrumbs path="/experience" name={route.page.title} />
      <CmsPageSections content={content} pageKey="experience" />
    </main>
  );
}
