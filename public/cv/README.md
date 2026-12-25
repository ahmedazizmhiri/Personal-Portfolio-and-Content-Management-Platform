# Public CV asset policy

Only validated English, French, and Italian CV variants may be published by the portfolio. The Master CV is private and must never be placed in the public download flow. ATS and Canadian variants are deprecated and must not be linked or published.

## Current asset status

- English and French (PDF and DOCX): current versions of 25 December 2026. `data/content-snapshot.ts` links to them when the CMS cannot be read. The CMS links to its own uploads.
- Italian: withdrawn.
- Master: private; no public asset is expected.
- ATS and Canadian: deprecated legacy assets and CMS URLs must not be restored.

The selected migration serves public files from this repository and does not require Firebase Storage. Historical copies remain under the Git-ignored `.artifacts/firebase-migration-baseline/legacy-cvs` folder; see `docs/LEGACY_CV_REVIEW.md`. Never copy private source backups into this public folder.
