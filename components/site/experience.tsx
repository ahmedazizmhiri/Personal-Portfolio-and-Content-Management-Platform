import Link from "next/link";

import type { CmsLayoutVariant } from "@/lib/cms-block-registry";
import type { ExperienceContent } from "@/lib/cms-types";
import { readablePeriod } from "@/lib/text";

const PREVIEW_ROLES = 4;

export function Experience({
  experience,
  title,
  preview = false,
  variant = "timeline",
}: {
  experience: ExperienceContent[];
  title?: string;
  preview?: boolean;
  variant?: CmsLayoutVariant;
}) {
  const roles = experience.filter((item) => item.company && item.role);
  if (roles.length === 0) return null;
  const visible = preview ? roles.slice(0, PREVIEW_ROLES) : roles;
  // Without a heading of its own, the list stands right below the page title.
  const Role = title ? "h3" : "h2";

  return (
    <section id="experience" className="career" data-layout-variant={variant}>
      {title ? <h2>{title}</h2> : null}
      <ol>
        {visible.map((item) => {
          const [role, speciality] = item.role.split(/\s+\|\s+/, 2);
          return (
            <li key={`${item.company}-${item.role}-${item.date}`}>
              <p className="career-when">{readablePeriod(item.date)}</p>
              <div>
                <Role>
                  {role}
                  {speciality ? <small>{speciality}</small> : null}
                </Role>
                <p className="career-where">
                  <span>{item.company}</span>
                  <span>{item.location}</span>
                </p>
                {!preview && item.points.length > 0 ? (
                  <ul>
                    {item.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {preview && roles.length > visible.length ? (
        <Link href="/experience" className="link">
          See all experience
        </Link>
      ) : null}
    </section>
  );
}
