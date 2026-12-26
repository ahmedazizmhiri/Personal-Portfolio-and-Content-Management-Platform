import type { MetadataRoute } from "next";

import type { PortfolioContent, ProjectContent } from "@/lib/cms-types";
import { getPublishedPublicPages } from "@/lib/seo/metadata";
import { absoluteUrl } from "@/lib/seo/urls";
import { getSkillName } from "@/lib/skills";
import { getSocialLinksForLocation } from "@/lib/social-links";
import { paragraphs, readablePeriod } from "@/lib/text";

const isDiscoverableProject = (project: ProjectContent) =>
  project.status === "published" &&
  Boolean(project.slug.trim()) &&
  Boolean(project.description.trim());

const latest = (dates: string[]) =>
  dates.filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0];

export const createSitemapEntries = (
  content: PortfolioContent,
): MetadataRoute.Sitemap => {
  const projects = content.projects.filter(isDiscoverableProject);
  const newestProject = latest(projects.map((project) => project.updatedAt));
  // Pages that list projects change when a project changes.
  const listsProjects = new Set(["home", "projects", "expertise"]);

  return [
    ...getPublishedPublicPages(content).map(({ definition, page }) => {
      const lastModified = latest([
        page.updatedAt,
        ...(listsProjects.has(definition.pageKey) && newestProject
          ? [newestProject]
          : []),
      ]);
      return {
        url: absoluteUrl(definition.path),
        ...(lastModified ? { lastModified } : {}),
      };
    }),
    ...projects.map((project) => ({
      url: absoluteUrl(`/projects/${project.slug}`),
      ...(project.updatedAt ? { lastModified: project.updatedAt } : {}),
      images: [absoluteUrl(`/projects/${project.slug}/social-image`)],
    })),
  ];
};

const cleanText = (value: string) => value.replace(/\s+/g, " ").trim();
const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const block = (heading: string, body: string) =>
  body ? [`## ${heading}`, "", body, ""] : [];

/**
 * A plain-text profile for AI assistants (llmstxt.org): facts first, each with
 * a page to cite. `full` adds the complete case studies.
 */
export const createLlmsText = (
  content: PortfolioContent,
  { full = false }: { full?: boolean } = {},
) => {
  const { profile } = content;
  const projects = content.projects.filter(isDiscoverableProject);
  const pages = getPublishedPublicPages(content).filter(
    ({ definition }) => definition.pageKey !== "home",
  );

  return [
    `# ${cleanText(profile.name || "Portfolio")}`,
    "",
    ...(profile.shortProfile || profile.mainTitle
      ? [`> ${cleanText(profile.shortProfile || profile.mainTitle)}`, ""]
      : []),
    ...block(
      "Facts",
      list(
        [
          ["Name", profile.name],
          ["Role", profile.mainTitle],
          ["Field", profile.secondaryLine],
          ["Based in", profile.location],
          ["Languages", "Arabic (native), French, English"],
          ["Availability", profile.availability],
        ]
          .filter(([, value]) => value)
          .map(([label, value]) => `${label}: ${cleanText(value)}`),
      ),
    ),
    ...block(
      "Projects",
      full
        ? projects
            .map((project) =>
              [
                `### ${cleanText(project.title)}`,
                "",
                cleanText(project.description),
                "",
                `Page: ${absoluteUrl(`/projects/${project.slug}`)}`,
                ...(project.role ? [`Role: ${cleanText(project.role)}`] : []),
                ...(project.tools?.length
                  ? [`Tools: ${project.tools.join(", ")}`]
                  : []),
                ...(project.sections ?? []).flatMap((section) => [
                  "",
                  `#### ${cleanText(section.title)}`,
                  "",
                  ...paragraphs(section.body),
                  ...(section.bullets.length > 0
                    ? ["", list(section.bullets.map(cleanText))]
                    : []),
                ]),
              ].join("\n"),
            )
            .join("\n\n")
        : list(
            projects.map(
              (project) =>
                `[${cleanText(project.title)}](${absoluteUrl(`/projects/${project.slug}`)}): ${cleanText(project.description)}`,
            ),
          ),
    ),
    ...block(
      "Experience",
      list(
        content.experience.map(
          (item) =>
            `${cleanText(item.role)}, ${cleanText(item.company)} (${readablePeriod(item.date)}, ${cleanText(item.location)})${
              item.points[0] ? `: ${cleanText(item.points[0])}` : ""
            }`,
        ),
      ),
    ),
    ...block(
      "Education",
      list(
        content.education.map(
          (item) =>
            `${cleanText(item.degree)}, ${cleanText(item.institution)} (${item.startDate} to ${item.endDate})${item.status ? `: ${cleanText(item.status)}` : ""}`,
        ),
      ),
    ),
    ...block(
      "Certifications",
      list(
        content.certifications.map((item) =>
          [item.name, item.issuer, item.date].filter(Boolean).map(cleanText).join(", "),
        ),
      ),
    ),
    ...block(
      "Expertise",
      list(
        content.skillCategories.map(
          (category) =>
            `${cleanText(category.title)}: ${category.skills.map(getSkillName).join(", ")}`,
        ),
      ),
    ),
    ...block(
      "Pages",
      list(
        pages.map(
          ({ definition, page }) =>
            `[${cleanText(page.title)}](${absoluteUrl(definition.path)}): ${cleanText(page.seoDescription)}`,
        ),
      ),
    ),
    ...block(
      "Contact",
      list(
        getSocialLinksForLocation(content.socialLinks, "contact").map((link) =>
          link.url.startsWith("mailto:")
            ? `${link.label}: ${link.url.slice("mailto:".length)}`
            : `[${link.label}](${link.url})`,
        ),
      ),
    ),
    ...(full
      ? []
      : block(
          "More",
          `- [Full case studies in one file](${absoluteUrl("/llms-full.txt")})`,
        )),
  ]
    .join("\n")
    .trimEnd()
    .concat("\n");
};
