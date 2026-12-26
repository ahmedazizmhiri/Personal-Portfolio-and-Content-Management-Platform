/**
 * The back office is only tested in an isolated project: with a signed-in
 * owner, and never against the database of the real site.
 */
const productionProject =
  process.env.PRODUCTION_FIREBASE_PROJECT_ID ?? "portfolio-cb36f";

export const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "";
export const ownerState = process.env.E2E_ADMIN_STORAGE_STATE ?? "";
export const firebaseProjectId = process.env.E2E_FIREBASE_PROJECT_ID ?? "";

export const isIsolated =
  Boolean(baseURL && ownerState && firebaseProjectId) &&
  firebaseProjectId !== productionProject &&
  process.env.ALLOW_E2E_DATABASE_MUTATIONS === "true";

export const whyNot =
  "Requires an AAL2 admin storage state and an explicitly mutation-enabled non-production Firebase project.";
