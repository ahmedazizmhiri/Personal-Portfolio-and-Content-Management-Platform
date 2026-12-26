export const revalidate = 3600;

import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";

import { ProjectViewTracker } from "@/components/analytics/project-view-tracker";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { PageHead } from "@/components/site/page-head";
import { Paragraphs } from "@/components/site/page-sections";
import { ProjectLinks } from "@/components/site/projects";
import { WorldPicture } from "@/components/site/world-picture";
import {
  getPortfolioContent,
  getProjectBySlug,
  getProjectSlugRedirect,
} from "@/lib/cms";
import type {
  ProjectContent,
  ProjectMediaContent,
  ProjectSectionContent,
} from "@/lib/cms-types";
import { hasMeaningfulProjectSection } from "@/lib/content-completeness";
import { getRelatedProjects } from "@/lib/related-projects";
import { sceneForProject } from "@/lib/scenes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { projectSchema } from "@/lib/seo/schema";
import { splitTitle } from "@/lib/text";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/** Prepares every published project page, so visits never wait for the CMS. */
export async function generateStaticParams() {
  const { projects } = await getPortfolioContent();
  return projects.map(({ slug }) => ({ slug }));
}

const findProject = async (slug: string) => {
  const project = await getProjectBySlug(slug);
  if (project) return { project, movedTo: null };
  const movedTo = await getProjectSlugRedirect(slug);
  return {
    project: movedTo ? await getProjectBySlug(movedTo) : null,
    movedTo,
  };
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { project } = await findProject(slug);

  if (!project) {
    return createPageMetadata({
      title: "Project not found",
      description: "This project is not available.",
      path: `/projects/${slug}`,
      noindex: true,
    });
  }

  return createPageMetadata({
    title: project.seoTitle || project.title,
    description: project.seoDescription || project.description,
    path: `/projects/${project.slug}`,
    image: project.openGraphImage || `/projects/${project.slug}/social-image`,
    article: { publishedAt: project.createdAt, updatedAt: project.updatedAt },
  });
}

export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const { project, movedTo } = await findProject(slug);
  if (movedTo) permanentRedirect(`/projects/${movedTo}`);
  if (!project) notFound();

  const { projects, profile } = await getPortfolioContent();
  const { name, detail } = splitTitle(project.title, profile.name);
  const sections = (project.sections ?? []).filter(hasMeaningfulProjectSection);
  const attached = new Set(
    sections.flatMap((section) => section.media.map((media) => media.id)),
  );
  const extraMedia = project.media.filter((media) => !attached.has(media.id));
  const ordered = [...projects].sort(
    (left, right) =>
      (left.projectsPageOrder ?? 0) - (right.projectsPageOrder ?? 0),
  );
  const position = ordered.findIndex((item) => item.slug === project.slug);
  const next = ordered[(position + 1) % ordered.length];
  const related = getRelatedProjects(project, projects).filter(
    (item) => item.slug !== next.slug,
  );

  return (
    <main id="main-content" tabIndex={-1} className="page">
      <JsonLd data={projectSchema(project)} />
      <Breadcrumbs
        path={`/projects/${project.slug}`}
        name={name}
        parent={{ name: "Projects", href: "/projects" }}
      />
      <ProjectViewTracker
        projectSlug={project.slug}
        projectTitle={project.title}
      />

      <PageHead
        title={name}
        detail={detail}
        lead={project.description}
        scene={sceneForProject(project)}
      >
        <ProjectActions project={project} />
      </PageHead>

      <div className="paper">
        <Facts project={project} />
        {sections.map((section) => (
          <CaseStudySection
            key={section.id ?? section.title}
            section={section}
          />
        ))}
        {extraMedia.length > 0 ? (
          <section data-project-section className="case">
            <h2>Images</h2>
            <Media media={extraMedia} />
          </section>
        ) : null}
      </div>

      <aside className="onward" aria-label="More projects">
        <TrackedLink
          href={`/projects/${next.slug}`}
          className="onward-next"
          analyticsEvent={{
            event: "project_explore_click",
            project_slug: next.slug,
            project_title: next.title,
            cta_location: "related_projects",
          }}
        >
          <WorldPicture
            scene={sceneForProject(next)}
            sizes="(min-width: 60rem) 24vw, 60vw"
          />
          <span>
            Next project
            <strong>{splitTitle(next.title, profile.name).name}</strong>
          </span>
        </TrackedLink>
        {related.length > 0 ? (
          <div>
            <h2>Related projects</h2>
            <ProjectLinks projects={related} owner={profile.name} />
          </div>
        ) : null}
      </aside>
    </main>
  );
}

function ProjectActions({ project }: { project: ProjectContent }) {
  const links = (
    [
      [project.demoUrl, "Open the demo", "project_demo_click"],
      [project.githubUrl, "See the code", "project_repository_click"],
      [project.linkedinUrl, "See the LinkedIn post", "project_cta_click"],
      ...(project.extraLinks ?? []).map(
        ({ url, label }) => [url, label, "project_cta_click"] as const,
      ),
    ] as const
  ).filter(([href]) => href);
  if (links.length === 0) return null;

  return (
    <p className="actions">
      {links.map(([href, label, event], index) => (
        <TrackedLink
          key={href}
          href={href as string}
          target="_blank"
          rel="noreferrer noopener"
          className={index === 0 ? "button" : "link"}
          analyticsEvent={{
            event,
            project_slug: project.slug,
            project_title: project.title,
            cta_location: "project_page",
          }}
        >
          {label}
        </TrackedLink>
      ))}
    </p>
  );
}

function Facts({ project }: { project: ProjectContent }) {
  const facts = [
    ["Role", project.role?.trim()],
    ["Type", project.type?.trim().replaceAll(" · ", ", ")],
    project.tools?.length
      ? ["Tools", project.tools.join(", ")]
      : ["Topics", project.tags.join(", ")],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  if (facts.length === 0) return null;

  return (
    <dl className="facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function CaseStudySection({ section }: { section: ProjectSectionContent }) {
  return (
    <section
      data-project-section
      data-layout-variant={section.layoutVariant}
      className="case"
    >
      {section.title ? <h2>{section.title}</h2> : null}
      <div>
        <Paragraphs text={section.body} />
        {section.bullets.length > 0 ? (
          <ul>
            {section.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        ) : null}
        {section.items.length > 0 ? (
          <dl className="case-items">
            {section.items.map((item) => (
              <div key={item.id}>
                {item.label ? <dt>{item.label}</dt> : null}
                <dd>{item.value || item.description}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {section.media.length > 0 ? <Media media={section.media} /> : null}
      </div>
    </section>
  );
}

function Media({ media }: { media: ProjectMediaContent[] }) {
  return (
    <div className="media">
      {media.map((item) => (
        <figure key={item.id}>
          {item.mediaType === "image" ? (
            <Image
              src={item.mediaUrl}
              alt={item.altText}
              width={1200}
              height={675}
              sizes="(min-width: 60rem) 56vw, 92vw"
              data-image-fallback="hide"
            />
          ) : item.mediaType === "video" ? (
            <video controls preload="metadata" aria-label={item.altText}>
              <source src={item.mediaUrl} />
            </video>
          ) : (
            <a href={item.mediaUrl} target="_blank" rel="noreferrer noopener">
              {item.caption || item.altText}
            </a>
          )}
          {item.caption && item.mediaType !== "document" ? (
            <figcaption>{item.caption}</figcaption>
          ) : null}
        </figure>
      ))}
    </div>
  );
}
