import type {
  CertificationContent,
  EducationContent,
  ExperienceContent,
  ProfileContent,
  ProjectContent,
  SocialLinkContent,
} from "@/lib/cms-types";
import { siteSeo } from "@/lib/seo/config";
import { absoluteUrl, resolveMediaUrl } from "@/lib/seo/urls";
import {
  createProfileSocialLinkFallback,
  getSocialSameAsLinks,
} from "@/lib/social-links";

/*
 * Structured data. Every value comes from published content, so what search
 * engines and AI assistants read is exactly what visitors read.
 */

const personId = `${siteSeo.url}/#person`;
const websiteId = `${siteSeo.url}/#website`;
const personReference = { "@id": personId };

type Career = {
  experience?: readonly ExperienceContent[];
  education?: readonly EducationContent[];
};

const organizations = (names: string[]) =>
  [...new Set(names.map((name) => name.trim()).filter(Boolean))].map(
    (name) => ({ "@type": "Organization", name }),
  );

export const personSchema = (
  profile: ProfileContent,
  socialLinks: readonly SocialLinkContent[] =
    createProfileSocialLinkFallback(profile),
  { experience = [], education = [] }: Career = {},
) => {
  const knowsAbout = profile.aboutFocus
    .map((topic) => topic.trim())
    .filter(Boolean);
  const sameAs = getSocialSameAsLinks(socialLinks);
  const employers = organizations(
    experience
      .filter((role) => /present/i.test(role.date))
      .map((role) => role.company),
  );
  const schools = [
    ...new Set(education.map((item) => item.institution.trim())),
  ].filter(Boolean);
  const [locality, country] = profile.location
    .split(",")
    .map((part) => part.trim());

  return {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    url: siteSeo.url,
    mainEntityOfPage: absoluteUrl("/about"),
    ...(profile.mainTitle ? { jobTitle: profile.mainTitle } : {}),
    ...(profile.avatarPath
      ? { image: resolveMediaUrl(profile.avatarPath) }
      : {}),
    ...(profile.shortProfile ? { description: profile.shortProfile } : {}),
    ...(profile.email ? { email: `mailto:${profile.email}` } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(locality
      ? {
          address: {
            "@type": "PostalAddress",
            addressLocality: locality,
            ...(country ? { addressCountry: country } : {}),
          },
        }
      : {}),
    ...(employers.length > 0 ? { worksFor: employers } : {}),
    ...(schools.length > 0
      ? {
          alumniOf: schools.map((name) => ({
            "@type": "CollegeOrUniversity",
            name,
          })),
        }
      : {}),
    ...(knowsAbout.length > 0 ? { knowsAbout } : {}),
    knowsLanguage: ["ar", "fr", "en"],
  };
};

export const websiteSchema = () => ({
  "@type": "WebSite",
  "@id": websiteId,
  url: siteSeo.url,
  name: siteSeo.siteName,
  description: siteSeo.description,
  inLanguage: "en",
  publisher: personReference,
});

/** Shared by every page: who this is, and which site this is. */
export const siteGraph = (
  profile: ProfileContent,
  socialLinks: readonly SocialLinkContent[],
  career: Career = {},
) => [websiteSchema(), personSchema(profile, socialLinks, career)];

export const breadcrumbSchema = (items: { name: string; href: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.href),
  })),
});

export const profilePageSchema = (profile: ProfileContent) => ({
  "@type": "ProfilePage",
  "@id": `${absoluteUrl("/about")}#profile-page`,
  url: absoluteUrl("/about"),
  name: `About ${profile.name}`,
  mainEntity: personReference,
  ...(profile.shortProfile ? { description: profile.shortProfile } : {}),
  isPartOf: { "@id": websiteId },
  inLanguage: "en",
});

const isCollaborativeProject = (project: ProjectContent) =>
  project.slug === "vermeg-ai-ready-e-learning-platform" ||
  project.slug === "ai-ready-elearning-platform" ||
  project.tags.some((tag) => tag.trim().toLowerCase() === "team project");

export const projectSchema = (project: ProjectContent) => {
  const url = absoluteUrl(`/projects/${project.slug}`);
  // Team work is never presented as the work of one person.
  const attribution = isCollaborativeProject(project)
    ? { contributor: personReference }
    : { creator: personReference, author: personReference };

  return {
    "@type": "CreativeWork",
    "@id": `${url}#project`,
    name: project.title,
    headline: project.title,
    description: project.description,
    url,
    image:
      project.openGraphImage
        ? resolveMediaUrl(project.openGraphImage)
        : `${url}/social-image`,
    ...attribution,
    ...(project.type ? { genre: project.type } : {}),
    ...(project.tags.length > 0 ? { keywords: project.tags.join(", ") } : {}),
    ...(project.createdAt ? { datePublished: project.createdAt } : {}),
    ...(project.updatedAt ? { dateModified: project.updatedAt } : {}),
    inLanguage: "en",
    isPartOf: { "@id": websiteId },
    mainEntityOfPage: url,
  };
};

export const projectListSchema = (projects: readonly ProjectContent[]) => ({
  "@type": "ItemList",
  "@id": `${absoluteUrl("/projects")}#list`,
  name: "Projects",
  numberOfItems: projects.length,
  itemListElement: projects.map((project, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: project.title,
    url: absoluteUrl(`/projects/${project.slug}`),
  })),
});

export const credentialSchema = (
  certification: CertificationContent,
  index: number,
) => ({
  "@type": "EducationalOccupationalCredential",
  "@id": `${absoluteUrl("/certifications")}#credential-${index + 1}`,
  name: certification.name,
  ...(certification.description
    ? { description: certification.description }
    : {}),
  ...(certification.issuer
    ? {
        recognizedBy: {
          "@type": "Organization",
          name: certification.issuer,
        },
      }
    : {}),
  ...(certification.credentialId
    ? { identifier: certification.credentialId }
    : {}),
  ...(certification.credentialUrl ? { url: certification.credentialUrl } : {}),
  credentialCategory: "Professional certification",
});
