import type { MetadataRoute } from "next";

import { isProductionDeployment } from "@/lib/seo/config";
import { absoluteUrl } from "@/lib/seo/urls";

const privatePaths = ["/admin/", "/api/", "/auth/"];

/**
 * Crawlers of AI assistants and AI search. They already fall under "*"; naming
 * them makes the permission explicit, and some of them look for their own name.
 */
const assistants = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "MistralAI-User",
  "meta-externalagent",
  "Amazonbot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  if (!isProductionDeployment) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privatePaths },
      { userAgent: assistants, allow: "/", disallow: privatePaths },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
