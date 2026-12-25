import Link from "next/link";

import { CookiePreferencesButton } from "@/components/consent/cookie-preferences-button";
import { SocialLink } from "@/components/site/social-link";
import type {
  NavLink,
  ProfileContent,
  SocialLinkContent,
} from "@/lib/cms-types";
import { getFooterNavigationLinks } from "@/lib/navigation";
import { groupSocialLinksForLocation } from "@/lib/social-links";

export function Footer({
  profile,
  navLinks,
  socialLinks,
}: {
  profile: ProfileContent;
  navLinks: NavLink[];
  socialLinks: SocialLinkContent[];
}) {
  const { primary, freelance } = groupSocialLinksForLocation(
    socialLinks,
    "footer",
  );

  return (
    <footer className="foot">
      <div className="foot-grid">
        <p className="foot-name">
          {profile.name}
          <span>{profile.mainTitle}</span>
          <span>{profile.location}</span>
        </p>
        <ul className="foot-links" aria-label="Contact">
          {[...primary, ...freelance].map((link) => (
            <li key={link.slug}>
              <SocialLink link={link} location="footer" />
            </li>
          ))}
        </ul>
        <nav aria-label="Footer navigation">
          <ul className="foot-links">
            {getFooterNavigationLinks(navLinks).map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="foot-end">
        <p>
          &copy; {new Date().getFullYear()} {profile.name}. Visits are measured
          only if you agree.
        </p>
        <CookiePreferencesButton />
      </div>
    </footer>
  );
}
