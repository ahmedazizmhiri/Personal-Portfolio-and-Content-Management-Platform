import Image from "next/image";
import Link from "next/link";

import type { SkillCategory } from "@/constants/portfolio";
import { ProjectLinks } from "@/components/site/projects";
import type { CmsLayoutVariant } from "@/lib/cms-block-registry";
import type {
  CertificationContent,
  EducationContent,
  ProjectContent,
  VolunteeringContent,
} from "@/lib/cms-types";
import { getProjectsForExpertise } from "@/lib/expertise-projects";
import { getSkillName } from "@/lib/skills";
import { splitTitle } from "@/lib/text";

const PREVIEW_SKILLS = 5;

/** Skills as short lines, with the projects that prove them. */
export function Expertise({
  categories,
  projects = [],
  owner,
  title,
  showRelatedProjects = false,
  preview = false,
  variant = "default",
}: {
  categories: SkillCategory[];
  projects?: ProjectContent[];
  owner: string;
  title?: string;
  showRelatedProjects?: boolean;
  preview?: boolean;
  variant?: CmsLayoutVariant;
}) {
  const visible = categories.filter(
    (category) => category.title && category.skills.length > 0,
  );
  if (visible.length === 0) return null;

  return (
    <section
      id="expertise"
      className="ledger-list"
      data-layout-variant={variant}
    >
      {preview && title ? <h2>{title}</h2> : null}
      <dl>
        {visible.map((category) => {
          const { name, detail } = splitTitle(category.title);
          const related = showRelatedProjects
            ? getProjectsForExpertise(category, projects)
            : [];
          return (
            <div key={category.title}>
              <dt>
                {name}
                {detail ? <span>{detail}</span> : null}
              </dt>
              <dd>
                {category.skills
                  .slice(0, preview ? PREVIEW_SKILLS : undefined)
                  .map(getSkillName)
                  .join(", ")}
                {related.length > 0 ? (
                  <ProjectLinks projects={related} owner={owner} />
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
      {preview ? (
        <Link href="/expertise" className="link">
          See the related projects
        </Link>
      ) : null}
    </section>
  );
}

export function Certifications({
  certifications,
  title,
  preview = false,
  variant = "default",
}: {
  certifications: CertificationContent[];
  title?: string;
  preview?: boolean;
  variant?: CmsLayoutVariant;
}) {
  const visible = certifications.filter((item) => item.name.trim());
  if (visible.length === 0) return null;

  return (
    <section
      id="certifications"
      className={preview ? "ledger-list ledger-list-short" : "ledger-list"}
      data-layout-variant={variant}
    >
      {title ? <h2>{title}</h2> : null}
      <dl>
        {visible.map((item) => (
          <div key={`${item.name}-${item.issuer}`}>
            <dt>
              {item.name}
              <span>{[item.issuer, item.date].filter(Boolean).join(", ")}</span>
            </dt>
            {!preview &&
            (item.description || item.credentialUrl || item.imageUrl) ? (
              <dd>
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={`Certificate: ${item.name}`}
                    width={640}
                    height={452}
                    sizes="(min-width: 60rem) 26rem, 88vw"
                  />
                ) : null}
                {item.description ? <p>{item.description}</p> : null}
                {item.credentialUrl ? (
                  <a
                    href={item.credentialUrl}
                    className="link"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    See the credential
                    <span className="sr-only">: {item.name}</span>
                  </a>
                ) : null}
              </dd>
            ) : null}
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Volunteering({
  entries,
  title,
  variant = "default",
}: {
  entries: VolunteeringContent[];
  title?: string;
  variant?: CmsLayoutVariant;
}) {
  if (entries.length === 0) return null;

  return (
    <section
      id="volunteering"
      className="ledger-list"
      data-layout-variant={variant}
    >
      {title ? <h2>{title}</h2> : null}
      <dl>
        {entries.map((entry) => (
          <div key={`${entry.organisation}-${entry.role}`}>
            <dt>
              {entry.role}
              <span>
                {[entry.organisation, entry.date].filter(Boolean).join(", ")}
              </span>
            </dt>
            {entry.summary ? <dd>{entry.summary}</dd> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Education({
  education,
  title,
}: {
  education: EducationContent[];
  title?: string;
}) {
  if (education.length === 0) return null;

  return (
    <section id="education" className="ledger-list">
      {title ? <h2>{title}</h2> : null}
      <dl>
        {education.map((item) => (
          <div key={`${item.institution}-${item.degree}`}>
            <dt>
              {item.degree}
              <span>
                {[
                  item.institution,
                  [item.startDate, item.endDate].filter(Boolean).join(" to "),
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </dt>
            {item.status ? <dd>{item.status}</dd> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
