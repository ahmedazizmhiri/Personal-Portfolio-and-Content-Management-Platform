export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Contact } from "@/components/site/contact";
import { CmsPageSections } from "@/components/site/page-sections";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { getPortfolioContent } from "@/lib/cms";
import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import { sceneForPage } from "@/lib/scenes";
import { createCmsPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return createCmsPageMetadata(await getPortfolioContent(), "contact");
}

export default async function ContactPage() {
  const content = await getPortfolioContent();
  const route = resolveCmsPageRoute(content, "contact");
  if (route.mode === "not-found") notFound();

  const intro = route.page.sections.find(
    (section) => section.sectionType === "cta" && section.description,
  );

  return (
    <main id="main-content" tabIndex={-1} className="page">
      <Breadcrumbs path="/contact" name={route.page.title} />
      <Contact
        scene={sceneForPage(route.page)}
        title={intro?.title || route.page.title}
        lead={
          intro?.description ||
          "Tell me about your hotel or travel project, or the role you want to fill."
        }
        profile={content.profile}
        socialLinks={content.socialLinks}
      />
      <CmsPageSections
        content={content}
        pageKey="contact"
        head={false}
        omit={[intro?.id]}
      />
    </main>
  );
}
