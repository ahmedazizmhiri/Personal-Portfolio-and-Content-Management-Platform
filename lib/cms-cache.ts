import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { after } from "next/server";

import { getPublicSiteUrl } from "@/lib/firebase/config";
import { loadCollection, type Row } from "@/lib/firebase/database";

/**
 * Published content cache.
 *
 * Firestore bills every document it returns, so pages never query it directly.
 * Each CMS collection is read once, kept in the Next.js data cache, and read
 * again only after the CMS changes that collection.
 *
 * Saves mark a collection as stale instead of deleting it. If the next read
 * fails (quota reached, network, outage), Next.js keeps serving the last good
 * copy, so visitors never see an empty or outdated fallback page.
 */
const SAFETY_REFRESH_SECONDS = 24 * 60 * 60;
const EARLY_RETRY_SECONDS = 5 * 60;

const publicTag = (table: string) => `cms-public:${table}`;
const adminTag = (table: string) => `cms-admin:${table}`;

export const isProductionBuild = () =>
  process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;

// A build renders every page in a row, so one Firestore read per collection is
// enough. The map lives on globalThis because each route has its own module
// instances. It sits below unstable_cache on purpose: every page must still call
// unstable_cache itself, or it is not refreshed when the collection changes.
const store = globalThis as typeof globalThis & {
  cmsBuildReads?: Map<string, Promise<Row[]>>;
  cmsLastFailureAt?: number;
};

const readCollection = async (table: string): Promise<Row[]> => {
  if (isProductionBuild()) {
    const reads = (store.cmsBuildReads ??= new Map());
    const read = reads.get(table) ?? loadCollection(table);
    reads.set(table, read);
    return read;
  }
  try {
    return await loadCollection(table);
  } catch (error) {
    store.cmsLastFailureAt = Date.now();
    throw error;
  }
};

/** Last good copy of a collection, for public pages. */
export const readPublishedCollection = (table: string): Promise<Row[]> =>
  unstable_cache(
    async () => readCollection(table),
    ["cms-public-collection", "v1", table],
    { revalidate: SAFETY_REFRESH_SECONDS, tags: [publicTag(table)] },
  )();

/** Copy of a collection for the CMS. Always current after a save. */
export const readAdminCollection = (table: string): Promise<Row[]> =>
  unstable_cache(
    async () => loadCollection(table),
    ["cms-admin-collection", "v1", table],
    { revalidate: SAFETY_REFRESH_SECONDS, tags: [adminTag(table)] },
  )();

/**
 * True when a read just failed. The page was then built from the last good
 * copy, which may miss the latest edit.
 */
export const isServingLastGoodCopy = () =>
  Date.now() - (store.cmsLastFailureAt ?? 0) < 15_000;

/** Makes the page being generated try the CMS again after a few minutes. */
export const requestEarlyRefresh = async () => {
  await unstable_cache(async () => true, ["cms-early-refresh", "v1"], {
    revalidate: EARLY_RETRY_SECONDS,
  })();
};

/** Collections whose rows can change together with the edited one. */
const relatedCollections: Record<string, readonly string[]> = {
  projects: ["project_slug_history"],
  project_sections: ["project_section_items", "project_media"],
  pages: ["page_sections", "page_section_items"],
  page_sections: ["page_section_items"],
};

const publicPaths = [
  "/projects",
  "/experience",
  "/expertise",
  "/about",
  "/education",
  "/certifications",
  "/resume",
  "/contact",
] as const;

const pause = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * The first request after a change still gets the previous page while the new
 * one is prepared. Making that request here means the owner sees the change on
 * the first visit. The home page goes first, so the changed collection is read
 * once and the other pages reuse it.
 */
const refreshPublicPages = () => {
  if (process.env.VERCEL_ENV !== "production") return;
  const visit = (path: string) =>
    fetch(new URL(path, getPublicSiteUrl()), {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
  after(async () => {
    await pause(1_000);
    await visit("/").catch(() => undefined);
    await pause(2_500);
    await Promise.allSettled(publicPaths.map(visit));
  });
};

/**
 * Publishes a CMS change: only the collections it touched are read again.
 *
 * `removal` is for content taken offline (unpublished, archived, deleted). It
 * drops the previous copy immediately, because showing removed content is worse
 * than a short wait.
 */
export const publishContentChange = (
  tables: readonly string[],
  { removal = false }: { removal?: boolean } = {},
) => {
  const affected = new Set(
    tables.flatMap((table) => [table, ...(relatedCollections[table] ?? [])]),
  );
  for (const table of affected) {
    revalidateTag(adminTag(table), { expire: 0 });
    revalidateTag(publicTag(table), removal ? { expire: 0 } : "max");
  }
  refreshPublicPages();
};

/** True when visitors cannot see a row. */
export const isOffline = (row: Record<string, unknown> | null | undefined) =>
  !row
  || row.published === false
  || row.is_published === false
  || row.is_visible === false
  || row.is_archived === true
  || row.archived === true
  || (typeof row.status === "string" && "slug" in row && row.status !== "published");

/** True when an edit hides or deletes something visitors could see before. */
export const wentOffline = (
  previous: Record<string, unknown> | null | undefined,
  next: Record<string, unknown> | null | undefined,
) => !isOffline(previous) && isOffline(next);
