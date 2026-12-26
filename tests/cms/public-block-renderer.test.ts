import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { CmsPageSections } from "@/components/site/page-sections";
import { fallbackPortfolioContent } from "@/data/fallback-portfolio";
import type {
  PageContent,
  PageSectionContent,
} from "@/lib/cms-types";

vi.mock("@/components/site/projects", () => ({
  ProjectWorlds: ({ location }: { location: string }) =>
    createElement("section", {
      "data-mock-block": "projects",
      "data-location": location,
    }),
}));
vi.mock("@/components/site/experience", () => ({
  Experience: () =>
    createElement("section", { "data-mock-block": "experience" }),
}));
vi.mock("@/components/site/closing", () => ({
  Closing: () => createElement("section", { "data-mock-block": "cta" }),
}));
vi.mock("@/components/site/lists", () => ({
  Expertise: ({
    showRelatedProjects = false,
    projects = [],
  }: {
    showRelatedProjects?: boolean;
    projects?: unknown[];
  }) =>
    createElement("section", {
      "data-mock-block": "skills",
      "data-show-related-projects": String(showRelatedProjects),
      "data-project-count": String(projects.length),
    }),
  Certifications: () =>
    createElement("section", { "data-mock-block": "certifications" }),
  Volunteering: () =>
    createElement("section", { "data-mock-block": "volunteering" }),
}));

const section = (
  values: Partial<PageSectionContent>,
): PageSectionContent => ({
  id: "section",
  pageKey: "about",
  sectionType: "rich_text",
  title: "",
  subtitle: "",
  description: "",
  ctaLabel: "",
  ctaHref: "",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  displayOrder: 0,
  layoutVariant: "default",
  items: [],
  updatedAt: "2026-07-29T00:00:00.000Z",
  ...values,
});

const page = (sections: PageSectionContent[]): PageContent => ({
  id: "page",
  pageKey: "about",
  title: "About",
  slug: "/about",
  seoTitle: "About",
  seoDescription: "About the portfolio owner.",
  openGraphTitle: "About",
  openGraphDescription: "About the portfolio owner.",
  openGraphImage: "/opengraph-image",
  navigationLabel: "About",
  navigationOrder: 40,
  showInNavigation: true,
  showInFooter: true,
  isPublished: true,
  updatedAt: "2026-07-29T00:00:00.000Z",
  sections,
});

describe("public controlled block rendering", () => {
  it("turns multiline rich text into separate readable paragraphs", () => {
    const markup = renderToStaticMarkup(
      createElement(CmsPageSections, {
        content: {
          ...fallbackPortfolioContent,
          pages: [
            page([
              section({
                title: "Readable context",
                description: "First concise paragraph.\nSecond concise paragraph.",
                layoutVariant: "compact",
              }),
            ]),
          ],
        },
        pageKey: "about",
      }),
    );

    expect(markup).toContain('data-layout-variant="compact"');
    expect(markup).toContain("<h1>About</h1>");
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(markup).toContain("<p>First concise paragraph.</p>");
    expect(markup).toContain("<p>Second concise paragraph.</p>");
  });

  it("leaves the heading to pages that show their own", () => {
    const markup = renderToStaticMarkup(
      createElement(CmsPageSections, {
        content: {
          ...fallbackPortfolioContent,
          pages: [
            page([
              section({ id: "intro", description: "Shown by the page itself." }),
              section({ id: "more", description: "Shown below it." }),
            ]),
          ],
        },
        pageKey: "about",
        head: false,
        omit: ["intro"],
      }),
    );

    expect(markup).not.toContain("<h1");
    expect(markup).not.toContain("Shown by the page itself.");
    expect(markup).toContain("Shown below it.");
  });

  it("shows all projects in the open sky, below one heading", () => {
    const markup = renderToStaticMarkup(
      createElement(CmsPageSections, {
        content: {
          ...fallbackPortfolioContent,
          pages: [
            {
              ...page([
                section({
                  pageKey: "projects",
                  sectionType: "projects_grid",
                  title: "Projects",
                }),
              ]),
              pageKey: "projects",
              title: "Projects",
            },
          ],
        },
        pageKey: "projects",
      }),
    );

    expect(markup).toContain('class="open-sky"');
    expect(markup).toContain('data-location="projects_page"');
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(markup).not.toContain('class="paper"');
  });

  it("omits title-only sections and cards but retains the route H1", () => {
    const markup = renderToStaticMarkup(
      createElement(CmsPageSections, {
        content: {
          ...fallbackPortfolioContent,
          pages: [
            page([
              section({ title: "Empty rich text" }),
              section({
                id: "cards",
                sectionType: "custom_cards",
                title: "Empty cards",
                items: [
                  {
                    id: "title-only",
                    pageSectionId: "cards",
                    title: "No supporting content",
                    subtitle: "",
                    description: "",
                    linkLabel: "",
                    linkUrl: "",
                    mediaUrl: "",
                    mediaAlt: "",
                    displayOrder: 0,
                  },
                ],
              }),
            ]),
          ],
        },
        pageKey: "about",
      }),
    );

    expect(markup).toContain("<h1>About</h1>");
    expect(markup).not.toContain("<h2");
    expect(markup).not.toContain("Empty");
    expect(markup).not.toContain("No supporting content");
  });
  it("shows the studies from their own list", () => {
    const markup = renderToStaticMarkup(
      createElement(CmsPageSections, {
        content: {
          ...fallbackPortfolioContent,
          education: [
            {
              institution: "Cloud School",
              degree: "Diploma of clouds",
              startDate: "Oct 2027",
              endDate: "Jun 2028",
              status: "In progress",
              description: "Winds and maps.",
              location: "",
              sortOrder: 0,
            },
            {
              institution: "Sea School",
              degree: "Diploma of the sea",
              startDate: "",
              endDate: "2026",
              status: "17 out of 20",
              description: "",
              location: "",
              sortOrder: 1,
            },
          ],
          pages: [page([section({ sectionType: "education_list" })])],
        },
        pageKey: "about",
      }),
    );

    expect(markup).toContain("Diploma of clouds");
    expect(markup).toContain("Cloud School, October 2027 to June 2028");
    expect(markup).toContain("Winds and maps.");
    expect(markup).not.toContain("In progress");
    expect(markup).toContain("Sea School, 2026");
    expect(markup).toContain("17 out of 20");
  });

    it("enables dynamic project recommendations only for the CMS expertise skills block", () => {
    const expertiseSection = section({
      id: "expertise-skills",
      pageKey: "expertise",
      sectionType: "skills",
    });

    const expertisePage: PageContent = {
      ...page([
        expertiseSection,
      ]),
      id: "expertise-page",
      pageKey: "expertise",
      title: "Expertise",
      slug: "/expertise",
      navigationLabel: "Expertise",
    };

    const expertiseMarkup =
      renderToStaticMarkup(
        createElement(
          CmsPageSections,
          {
            content: {
              ...fallbackPortfolioContent,
              pages: [
                expertisePage,
              ],
            },
            pageKey: "expertise",
          },
        ),
      );

    expect(
      expertiseMarkup,
    ).toContain(
      'data-mock-block="skills"',
    );

    expect(
      expertiseMarkup,
    ).toContain(
      'data-show-related-projects="true"',
    );

    expect(
      expertiseMarkup,
    ).toContain(
      `data-project-count="${fallbackPortfolioContent.projects.length}"`,
    );

    const aboutSection = section({
      id: "about-skills",
      pageKey: "about",
      sectionType: "skills",
    });

    const aboutMarkup =
      renderToStaticMarkup(
        createElement(
          CmsPageSections,
          {
            content: {
              ...fallbackPortfolioContent,
              pages: [
                page([
                  aboutSection,
                ]),
              ],
            },
            pageKey: "about",
          },
        ),
      );

    expect(
      aboutMarkup,
    ).toContain(
      'data-show-related-projects="false"',
    );
  });
});
