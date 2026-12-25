import type { Metadata } from "next";
import {
  isProductionDeployment,
  publicIdentity,
  siteSeo,
} from "@/lib/seo/config";
import { absoluteUrl } from "@/lib/seo/urls";

const bingSiteVerification =
  process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();
const googleSiteVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
const verification: Metadata["verification"] = {
  ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
  ...(bingSiteVerification
    ? { other: { "msvalidate.01": bingSiteVerification } }
    : {}),
};

export const siteConfig: Metadata = {
  metadataBase: new URL(siteSeo.url),
  title: {
    default: `${siteSeo.name} | Digital Transformation for Travel & Tourism`,
    template: siteSeo.titleTemplate,
  },
  description: siteSeo.description,
  keywords: [
    "Ahmed Aziz Mhiri",
    "Digital Transformation Project Manager",
    "Digital Transformation in Tourism",
    "Hotel Digital Transformation",
    "Travel Agency Digital Projects",
    "Hotel Process Automation",
    "Hotel Contracts and Rates",
    "Business Intelligence",
    "El Mouradi Hotels",
    "Sousse Tunisia",
  ],
  authors: {
    name: publicIdentity.name,
    url: publicIdentity.linkedInUrl,
  },
  creator: publicIdentity.name,
  publisher: publicIdentity.name,
  alternates: { canonical: absoluteUrl("/") },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.ico", apple: "/apple-icon.png" },
  robots: {
    index: isProductionDeployment,
    follow: isProductionDeployment,
    nocache: !isProductionDeployment,
  },
  ...(googleSiteVerification || bingSiteVerification
    ? { verification }
    : {}),
  openGraph: {
    title: `${publicIdentity.name} | Digital Transformation for Travel & Tourism`,
    description: siteSeo.description,
    type: "website",
    url: absoluteUrl("/"),
    siteName: siteSeo.siteName,
    locale: siteSeo.locale,
    images: [
      {
        url: absoluteUrl(siteSeo.socialImage),
        width: 1200,
        height: 630,
        alt: siteSeo.siteName,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${publicIdentity.name} | Digital Transformation for Travel & Tourism`,
    description: siteSeo.description,
    images: [absoluteUrl(siteSeo.socialImage)],
  },
} as const;
