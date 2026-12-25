import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { resolveCmsPageRoute } from "@/lib/cms-page-routing";
import type { PageContent } from "@/lib/cms-types";

const publishedPage: PageContent = {
  id: "page-about",
  pageKey: "about",
  title: "About",
  slug: "/about",
  seoTitle: "About",
  seoDescription: "Published About page.",
  openGraphTitle: "About",
  openGraphDescription: "Published About page.",
  openGraphImage: "/opengraph-image",
  navigationLabel: "About",
  navigationOrder: 40,
  showInNavigation: true,
  showInFooter: true,
  isPublished: true,
  updatedAt: "2026-07-29T00:00:00.000Z",
  sections: [],
};

const snapshot = (pages: PageContent[]) => ({ pages });

describe("canonical CMS page routing", () => {
  it("uses Page Builder for a confirmed published page, even with no blocks", () => {
    expect(resolveCmsPageRoute(snapshot([publishedPage]), "about")).toEqual({
      mode: "cms",
      page: publishedPage,
    });
  });

  it("fails closed after a successful registry read omits the page", () => {
    expect(resolveCmsPageRoute(snapshot([]), "about")).toEqual({
      mode: "not-found",
      page: null,
    });
    expect(
      resolveCmsPageRoute(
        snapshot([{ ...publishedPage, isPublished: false }]),
        "about",
      ),
    ).toEqual({ mode: "not-found", page: null });
  });

  it("wires every code-owned canonical route through the same boundary", () => {
    const routes = {
      "app/(site)/page.tsx": "home",
      "app/(site)/about/page.tsx": "about",
      "app/(site)/expertise/page.tsx": "expertise",
      "app/(site)/projects/page.tsx": "projects",
      "app/(site)/experience/page.tsx": "experience",
      "app/(site)/education/page.tsx": "education",
      "app/(site)/certifications/page.tsx": "certifications",
      "app/(site)/resume/page.tsx": "resume",
      "app/(site)/contact/page.tsx": "contact",
    } as const;

    for (const [path, pageKey] of Object.entries(routes)) {
      const source = readFileSync(resolve(process.cwd(), path), "utf8");

      expect(source).toContain(
        `resolveCmsPageRoute(content, "${pageKey}")`,
      );
      expect(source).toContain('route.mode === "not-found"');
      expect(source).toContain("<CmsPageSections");
    }
  });

  it("keeps the server-persisted contact form available on the CMS route", () => {
    const source = readFileSync(
      resolve(process.cwd(), "app/(site)/contact/page.tsx"),
      "utf8",
    );

    expect(source).toMatch(
      /<Contact[\s\S]*?profile=\{content\.profile\}[\s\S]*?socialLinks=\{content\.socialLinks\}[\s\S]*?\/>[\s\S]*?<CmsPageSections/,
    );
  });
});
