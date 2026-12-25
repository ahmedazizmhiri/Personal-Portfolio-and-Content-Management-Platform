import type { MetadataRoute } from "next";

import { getPortfolioContent } from "@/lib/cms";
import { createSitemapEntries } from "@/lib/seo/discoverability";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return createSitemapEntries(await getPortfolioContent());
}
