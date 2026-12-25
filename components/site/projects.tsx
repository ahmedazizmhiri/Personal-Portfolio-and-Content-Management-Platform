import { TrackedLink } from "@/components/analytics/tracked-link";
import { WorldPicture } from "@/components/site/world-picture";
import type { CmsLayoutVariant } from "@/lib/cms-block-registry";
import type { ProjectContent } from "@/lib/cms-types";
import { sceneForProject } from "@/lib/scenes";
import { splitTitle } from "@/lib/text";

const isComplete = (project: ProjectContent) =>
  Boolean(project.slug && project.title && project.description);

/** Every project as a small world in the same sky. */
export function ProjectWorlds({
  projects,
  title,
  owner,
  location,
  variant = "default",
}: {
  projects: ProjectContent[];
  title?: string;
  owner: string;
  location: "homepage" | "projects_page";
  variant?: CmsLayoutVariant;
}) {
  const visible = projects.filter(isComplete);
  if (visible.length === 0) return null;

  return (
    <section
      id="projects"
      className="worlds"
      data-layout-variant={variant}
      aria-label={title ? undefined : "Projects"}
    >
      {title ? <h2>{title}</h2> : null}
      <ul>
        {visible.map((project) => {
          const { name, detail } = splitTitle(project.title, owner);
          return (
            <li key={project.slug}>
              <TrackedLink
                href={`/projects/${project.slug}`}
                analyticsEvent={{
                  event: "project_explore_click",
                  project_slug: project.slug,
                  project_title: project.title,
                  cta_location: location,
                }}
              >
                <WorldPicture
                  scene={sceneForProject(project.slug)}
                  sizes="(min-width: 60rem) 26vw, 44vw"
                />
                <span className="worlds-name">{name}</span>
                <span>{detail || project.type}</span>
              </TrackedLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Small links with their world, for related work. */
export function ProjectLinks({
  projects,
  owner,
}: {
  projects: ProjectContent[];
  owner: string;
}) {
  return (
    <ul className="project-links">
      {projects.map((project) => (
        <li key={project.slug}>
          <TrackedLink
            href={`/projects/${project.slug}`}
            analyticsEvent={{
              event: "project_explore_click",
              project_slug: project.slug,
              project_title: project.title,
              cta_location: "related_projects",
            }}
          >
            <WorldPicture scene={sceneForProject(project.slug)} sizes="4rem" />
            {splitTitle(project.title, owner).name}
          </TrackedLink>
        </li>
      ))}
    </ul>
  );
}
