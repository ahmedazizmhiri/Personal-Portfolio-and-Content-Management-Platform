import type { PageContent, PortfolioContent } from "@/lib/cms-types";

export type CmsPageRouteResolution =
  | {
      mode: "cms";
      page: PageContent;
    }
  | {
      mode: "not-found";
      page: null;
    };

/**
 * Resolves a code-owned route against the CMS publication registry. Missing or
 * unpublished pages fail closed. An unreadable CMS never reaches this point:
 * the content loader throws and the last good page stays online.
 */
export const resolveCmsPageRoute = (
  content: Pick<PortfolioContent, "pages">,
  pageKey: string,
): CmsPageRouteResolution => {
  const page =
    content.pages.find(
      (candidate) =>
        candidate.pageKey === pageKey && candidate.isPublished,
    ) ?? null;

  return page
    ? { mode: "cms", page }
    : { mode: "not-found", page: null };
};
