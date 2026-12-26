import Image from "next/image";
import Link from "next/link";

import { Scene } from "@/components/flight/scene";
import { Still } from "@/components/flight/still";
import { Closing } from "@/components/site/closing";
import { Experience } from "@/components/site/experience";
import {
  Certifications,
  Expertise,
  Volunteering,
} from "@/components/site/lists";
import { PageHead } from "@/components/site/page-head";
import { ProjectWorlds } from "@/components/site/projects";
import type {
  PageSectionContent,
  PageSectionItemContent,
  PortfolioContent,
} from "@/lib/cms-types";
import { sceneForPage } from "@/lib/scenes";
import { paragraphs, readableDates } from "@/lib/text";

/** Renders the blocks of a CMS page, in the order chosen in the CMS. */
export function CmsPageSections({
  content,
  pageKey,
  head = true,
  omit = [],
}: {
  content: PortfolioContent;
  pageKey: string;
  /** Whether the title of the page is still to be shown. */
  head?: boolean;
  /** Blocks the page already shows itself, by id. */
  omit?: readonly (string | undefined)[];
}) {
  const page = content.pages.find((item) => item.pageKey === pageKey);
  if (!page) return null;
  const sections = page.sections.filter(({ id }) => !omit.includes(id));
  const title = page.title || page.navigationLabel;
  const lead = sections.find(
    (section) => section.title === page.title && section.subtitle,
  )?.subtitle;
  const blocks = sections.map((section) => (
    <CmsSection
      key={section.id}
      // The head of the page already says it.
      section={
        head && section.title === page.title
          ? { ...section, title: "", subtitle: "" }
          : section
      }
      content={content}
    />
  ));

  if (pageKey === "projects") {
    return (
      <Scene as="div" id="sky" className="open-sky">
        <Still scene="sky" priority />
        <header>
          <h1>{title}</h1>
          {lead ? <p className="lead">{lead}</p> : null}
        </header>
        {blocks}
      </Scene>
    );
  }
  return (
    <>
      {head ? (
        <PageHead title={title} lead={lead} scene={sceneForPage(page)} />
      ) : null}
      {blocks.length > 0 ? <div className="paper">{blocks}</div> : null}
    </>
  );
}

function CmsSection({
  section,
  content,
}: {
  section: PageSectionContent;
  content: PortfolioContent;
}) {
  const { profile, projects } = content;
  const isHome = section.pageKey === "home";
  const variant = section.layoutVariant;

  switch (section.sectionType) {
    case "featured_projects":
      return (
        <ProjectWorlds
          projects={featured(projects)}
          title={section.title}
          owner={profile.name}
          location="homepage"
          variant={variant}
        />
      );
    case "projects_grid":
      return (
        <ProjectWorlds
          projects={projects}
          title={section.title}
          owner={profile.name}
          location="projects_page"
          variant={variant}
        />
      );
    case "experience_list":
      return (
        <Experience
          experience={content.experience}
          title={section.title}
          preview={isHome}
          variant={variant}
        />
      );
    case "education_list":
      return (
        <Cards section={{ ...section, items: studies(content.education) }} />
      );
    case "skills":
      return (
        <Expertise
          categories={content.skillCategories}
          projects={projects}
          owner={profile.name}
          title={section.title}
          showRelatedProjects={section.pageKey === "expertise"}
          preview={isHome}
          variant={variant}
        />
      );
    case "certifications_grid":
      return (
        <Certifications
          certifications={content.certifications}
          title={section.title}
          preview={isHome}
          variant={variant}
        />
      );
    case "volunteering":
      return (
        <Volunteering
          entries={content.volunteering}
          title={section.title}
          variant={variant}
        />
      );
    case "stats":
      return <Stats section={section} />;
    case "media_gallery":
    case "custom_cards":
      return <Cards section={section} />;
    case "hero":
    case "rich_text":
    case "split_content":
      return <RichText section={section} />;
    case "cta":
      return <Closing section={section} profile={profile} />;
    default:
      return null;
  }
}

/** Studies look like other cards. Their texts come from their own list. */
const studies = (
  education: PortfolioContent["education"],
): PageSectionItemContent[] =>
  education.map((item, index) => ({
    id: `study-${index}`,
    pageSectionId: "",
    title: item.degree,
    subtitle: [item.institution, readableDates(item.startDate, item.endDate)]
      .filter(Boolean)
      .join(", "),
    description: item.description || item.status,
    linkLabel: "",
    linkUrl: "",
    mediaUrl: "",
    mediaAlt: "",
    displayOrder: index,
  }));

const featured = (projects: PortfolioContent["projects"]) =>
  projects
    .filter((project) => project.featured)
    .sort(
      (left, right) =>
        (left.homeFeaturedOrder ?? 999) - (right.homeFeaturedOrder ?? 999),
    );

const hasContent = (item: PageSectionItemContent) =>
  Boolean(
    item.description ||
    item.subtitle ||
    (item.mediaUrl && item.mediaAlt) ||
    (item.linkUrl && item.linkLabel),
  );

export function Paragraphs({ text }: { text: string }) {
  return paragraphs(text).map((paragraph, index) => (
    <p key={`${index}-${paragraph.slice(0, 32)}`}>{paragraph}</p>
  ));
}

function RichText({ section }: { section: PageSectionContent }) {
  const items = section.items.filter(hasContent);
  if (!section.description && items.length === 0) return null;

  return (
    <section
      className="prose"
      data-cms-block={section.sectionType}
      data-layout-variant={section.layoutVariant}
    >
      {section.title ? <h2>{section.title}</h2> : null}
      {section.subtitle ? <p className="lead">{section.subtitle}</p> : null}
      <Paragraphs text={section.description} />
      {items.length > 0 ? (
        <CardList items={items} below={section.title ? "h2" : "h1"} />
      ) : null}
    </section>
  );
}

function Cards({ section }: { section: PageSectionContent }) {
  const items = section.items.filter(hasContent);
  if (items.length === 0) return null;

  return (
    <section
      className="cards"
      data-cms-block={section.sectionType}
      data-layout-variant={section.layoutVariant}
    >
      {section.title ? <h2>{section.title}</h2> : null}
      {section.subtitle ? <p className="lead">{section.subtitle}</p> : null}
      <CardList items={items} below={section.title ? "h2" : "h1"} />
    </section>
  );
}

function CardList({
  items,
  below,
}: {
  items: PageSectionItemContent[];
  /** The heading above the list: that of the block, or of the page. */
  below: "h1" | "h2";
}) {
  const Title = below === "h1" ? "h2" : "h3";
  return (
    <ul className="card-list">
      {items.map((item) => (
        <li key={item.id}>
          {item.mediaUrl && item.mediaAlt ? (
            <Image
              src={item.mediaUrl}
              alt={item.mediaAlt}
              width={960}
              height={540}
              sizes="(min-width: 60rem) 44vw, 90vw"
            />
          ) : null}
          {item.title ? <Title>{item.title}</Title> : null}
          {item.subtitle ? <p className="card-note">{item.subtitle}</p> : null}
          {item.description ? <Paragraphs text={item.description} /> : null}
          {item.linkUrl && item.linkLabel ? (
            <Link href={item.linkUrl} className="link">
              {item.linkLabel}
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Stats({ section }: { section: PageSectionContent }) {
  const items = section.items.filter((item) => item.title && item.description);
  if (items.length === 0) return null;

  return (
    <section
      className="stats"
      data-cms-block="stats"
      data-layout-variant={section.layoutVariant}
    >
      {section.title ? <h2>{section.title}</h2> : null}
      <dl>
        {items.map((item) => (
          <div key={item.id}>
            <dt>{item.title}</dt>
            <dd>{item.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
