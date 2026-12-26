import type { SceneId } from "@/components/flight/route";
import { DeferredContactForm } from "@/components/site/deferred-contact-form";
import { PageHead } from "@/components/site/page-head";
import { SocialLink } from "@/components/site/social-link";
import type { ProfileContent, SocialLinkContent } from "@/lib/cms-types";
import { groupSocialLinksForLocation } from "@/lib/social-links";

/** The form beside a world. */
export function Contact({
  scene,
  title,
  lead,
  profile,
  socialLinks,
}: {
  scene: SceneId;
  title: string;
  lead: string;
  profile: ProfileContent;
  socialLinks: SocialLinkContent[];
}) {
  const { primary, freelance } = groupSocialLinksForLocation(
    socialLinks,
    "contact",
  );

  return (
    <PageHead title={title} lead={lead} scene={scene}>
      <ul className="contact-links">
        {[...primary, ...freelance].map((link) => (
          <li key={link.slug}>
            <SocialLink link={link} location="contact" />
          </li>
        ))}
      </ul>
      <div className="contact-panel">
        <DeferredContactForm recipient={profile.email} />
      </div>
      {profile.availability ? (
        <p className="contact-note">{profile.availability}</p>
      ) : null}
    </PageHead>
  );
}
