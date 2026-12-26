import { dynamicTitles, profile } from "@/constants/portfolio";
import { primaryNavigation } from "@/data/navigation";
import type { PortfolioContent } from "@/lib/cms-types";
import { createProfileSocialLinkFallback } from "@/lib/social-links";

/**
 * Default component props. Pages always pass CMS content; when the CMS cannot
 * be read they use data/content-snapshot.ts, never these values.
 */
const fallbackProfile: PortfolioContent["profile"] = {
  ...profile,
  aboutFocus: [...profile.aboutFocus],
};

export const fallbackPortfolioContent: PortfolioContent = {
  profile: fallbackProfile,
  hero: {
    openingLine: "",
    openingButton: "",
    eyebrow: "Hotels · Travel Agencies · Data · Automation",
    title: fallbackProfile.name,
    subtitle: "Digital Transformation for Travel & Tourism",
    tagline: fallbackProfile.tagline,
    dynamicTitles: [...dynamicTitles],
    primaryCtaLabel: "See the projects",
    primaryCtaHref: "/projects",
    secondaryCtaLabel: "Get my CV",
    secondaryCtaHref: "/resume",
  },
  story: [],
  about: {
    title:
      "I turn the daily problems of hotels and travel agencies into digital projects people use.",
    body: fallbackProfile.about,
    highlights: [...fallbackProfile.aboutFocus],
    avatarUrl: fallbackProfile.avatarPath,
  },
  skillCategories: [],
  projects: [],
  projectSections: [],
  experience: [],
  education: [],
  certifications: [],
  resumes: [],
  socialLinks: createProfileSocialLinkFallback(fallbackProfile),
  pages: [],
  volunteering: [],
  navLinks: primaryNavigation,
};
