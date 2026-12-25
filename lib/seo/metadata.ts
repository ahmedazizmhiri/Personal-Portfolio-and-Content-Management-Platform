import type { Metadata } from "next";

import type { PortfolioContent } from "@/lib/cms-types";
import {
  isProductionDeployment,
  publicIdentity,
  siteSeo,
} from "@/lib/seo/config";
import { absoluteUrl, resolveMediaUrl } from "@/lib/seo/urls";

/** Default titles and descriptions. The CMS "Page settings" override them. */
export const publicPageDefinitions = [
  {
    pageKey: "home",
    path: "/",
    title: "Ahmed Aziz Mhiri | Digital Transformation for Travel & Tourism",
    description:
      "Ahmed Aziz Mhiri leads digital projects for hotels and travel agencies from Sousse, Tunisia: automation, booking platforms, websites and analytics.",
  },
  {
    pageKey: "about",
    path: "/about",
    title: "About Ahmed Aziz Mhiri, Digital Transformation Project Manager",
    description:
      "Ahmed Aziz Mhiri is a Digital Transformation Project Manager at El Mouradi Hotels in Sousse, Tunisia. He works on the digital side of travel and tourism.",
  },
  {
    pageKey: "expertise",
    path: "/expertise",
    title: "Expertise in Hotel Operations, Automation & Analytics",
    description:
      "What Ahmed Aziz Mhiri works with: hotel contracts and rates, booking and invoice control, process automation, business intelligence, digital marketing and applied AI.",
  },
  {
    pageKey: "projects",
    path: "/projects",
    title: "Digital Projects for Hotels & Travel Agencies",
    description:
      "Digital projects by Ahmed Aziz Mhiri: hotel invoice control, a UK travel agency relaunch, a hotel media library, an excursion booking platform and more.",
  },
  {
    pageKey: "experience",
    path: "/experience",
    title: "Experience in Hotels, Travel Agencies & Digital Projects",
    description:
      "The career of Ahmed Aziz Mhiri: El Mouradi Hotels, Sunshine Holiday Group, freelance work in Tunisia and France, and internships at VERMEG and ArabSoft.",
  },
  {
    pageKey: "education",
    path: "/education",
    title: "Education in Business Intelligence & Big Data",
    description:
      "Ahmed Aziz Mhiri studies Big Data Analytics and E-Commerce (Master's) at IHEC Carthage, after a Bachelor's in Business Intelligence with an average of 17.11/20.",
  },
  {
    pageKey: "certifications",
    path: "/certifications",
    title: "Certifications in Agile, Scrum & Digital Marketing",
    description:
      "Certifications of Ahmed Aziz Mhiri in Agile project management, Scrum and digital marketing.",
  },
  {
    pageKey: "resume",
    path: "/resume",
    title: "CV of Ahmed Aziz Mhiri in English and French",
    description:
      "Download the CV of Ahmed Aziz Mhiri, Digital Transformation Project Manager in travel and tourism. English and French, PDF and Word.",
  },
  {
    pageKey: "contact",
    path: "/contact",
    title: "Contact Ahmed Aziz Mhiri about a Hotel or Travel Project",
    description:
      "Write to Ahmed Aziz Mhiri about a digital project for a hotel or a travel agency, a freelance mission or a full-time role.",
  },
] as const;

export type PublicPageKey = (typeof publicPageDefinitions)[number]["pageKey"];

type PageMetadata = {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
  openGraphTitle?: string;
  openGraphDescription?: string;
  /** Set for case studies: search engines and AI assistants favour dated pages. */
  article?: { publishedAt?: string; updatedAt?: string };
};

const MAX_DESCRIPTION = 160;
const fitDescription = (text: string) => {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= MAX_DESCRIPTION) return clean;
  const cut = clean.slice(0, MAX_DESCRIPTION - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")}…`;
};

const createMetadataTitle = (title: string): Metadata["title"] =>
  title.includes(publicIdentity.name)
    ? { absolute: title }
    : title;

const createOpenGraphImageAlt = (openGraphTitle: string) =>
  openGraphTitle.includes(publicIdentity.name)
    ? openGraphTitle
    : `${openGraphTitle} — ${publicIdentity.name}`;
export const createPageMetadata = ({
  title,
  description,
  path,
  image = siteSeo.socialImage,
  noindex = false,
  openGraphTitle = title,
  openGraphDescription = description,
  article,
}: PageMetadata): Metadata => {
  const canonical = absoluteUrl(path);
  const shouldIndex = isProductionDeployment && !noindex;
  const images = [
    {
      url: resolveMediaUrl(image),
      width: 1200,
      height: 630,
      alt: createOpenGraphImageAlt(openGraphTitle),
    },
  ];
  const shared = {
    title: openGraphTitle,
    description: fitDescription(openGraphDescription),
    url: canonical,
    siteName: siteSeo.siteName,
    locale: siteSeo.locale,
    images,
  };

  return {
    title: createMetadataTitle(title),
    description: fitDescription(description),
    alternates: { canonical },
    robots: {
      index: shouldIndex,
      follow: shouldIndex,
      nocache: !shouldIndex,
      ...(shouldIndex
        ? {
            googleBot: {
              index: true,
              follow: true,
              "max-image-preview": "large",
              "max-snippet": -1,
              "max-video-preview": -1,
            },
          }
        : {}),
    },
    openGraph: article
      ? {
          ...shared,
          type: "article",
          authors: [absoluteUrl("/about")],
          ...(article.publishedAt
            ? { publishedTime: article.publishedAt }
            : {}),
          ...(article.updatedAt ? { modifiedTime: article.updatedAt } : {}),
        }
      : { ...shared, type: "website" },
    twitter: {
      card: "summary_large_image",
      title: openGraphTitle,
      description: fitDescription(openGraphDescription),
      images: images.map(({ url }) => url),
    },
  };
};

export const getPublicPageDefinition = (pageKey: PublicPageKey) =>
  publicPageDefinitions.find((definition) => definition.pageKey === pageKey)!;

export const getPublishedPublicPages = (
  content: Pick<PortfolioContent, "pages">,
) => {
  const pagesByKey = new Map(
    content.pages
      .filter((page) => page.isPublished)
      .map((page) => [page.pageKey, page]),
  );

  return publicPageDefinitions.flatMap((definition) => {
    const page = pagesByKey.get(definition.pageKey);
    return page ? [{ definition, page }] : [];
  });
};

export const createCmsPageMetadata = (
  content: Pick<PortfolioContent, "pages">,
  pageKey: PublicPageKey,
) => {
  const definition = getPublicPageDefinition(pageKey);
  const page = content.pages.find(
    (candidate) =>
      candidate.pageKey === pageKey &&
      candidate.isPublished,
  );

  return createPageMetadata({
    title: page?.seoTitle || definition.title,
    description: page?.seoDescription || definition.description,
    path: definition.path,
    image: page?.openGraphImage || siteSeo.socialImage,
    openGraphTitle: page?.openGraphTitle || page?.seoTitle || definition.title,
    openGraphDescription:
      page?.openGraphDescription ||
      page?.seoDescription ||
      definition.description,
    noindex: !page,
  });
};
