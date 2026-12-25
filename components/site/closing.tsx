import Link from "next/link";

import { TrackedLink } from "@/components/analytics/tracked-link";
import type { PageSectionContent, ProfileContent } from "@/lib/cms-types";

/** Call to action at the end of a page. */
export function Closing({
  section,
  profile,
}: {
  section: PageSectionContent;
  profile: ProfileContent;
}) {
  const hasPrimary = Boolean(section.ctaHref && section.ctaLabel);
  const hasSecondary = Boolean(
    section.secondaryCtaHref && section.secondaryCtaLabel,
  );
  if (!section.description && !hasPrimary && !hasSecondary) return null;

  return (
    <section
      className="closing"
      data-cms-block="cta"
      data-layout-variant={section.layoutVariant}
    >
      {section.title ? <h2>{section.title}</h2> : null}
      {section.description ? (
        <p className="lead">{section.description}</p>
      ) : null}
      <p className="actions">
        {hasPrimary ? (
          <TrackedLink
            href={section.ctaHref}
            className="button"
            analyticsEvent={{
              event: "contact_cta_click",
              cta_location: "footer",
              cta_label: section.ctaLabel,
            }}
          >
            {section.ctaLabel}
          </TrackedLink>
        ) : null}
        {hasSecondary ? (
          <Link href={section.secondaryCtaHref} className="link">
            {section.secondaryCtaLabel}
          </Link>
        ) : profile.email ? (
          <a href={`mailto:${profile.email}`} className="link">
            {profile.email}
          </a>
        ) : null}
      </p>
    </section>
  );
}
