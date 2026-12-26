import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { adminApiError } from "@/components/admin/admin-api";
import { sectionOf } from "@/components/admin/content-sections";
import { projectWorkspaceMutationSchema } from "@/lib/projects/project-workspace-validation";
import {
  assetUrlSchema,
  builderCompoundMutationSchema,
  contentMutationSchema,
  fieldIssue,
  validateCmsRow,
} from "@/lib/security/validation";

describe("what the owner reads when something is wrong", () => {
  it("names the field in the words of the form", () => {
    const { error } = validateCmsRow("story_chapters", {
      scene: "sky",
      place: "Rome",
      title: "A week in Rome",
      body: "A text.",
      link_label: "",
      link_url: "rome",
    });
    const message = fieldIssue(error!);

    expect(message).toMatch(/^Link url: /);
    expect(
      adminApiError(
        { code: "validation_error", error: message },
        sectionOf("story_chapters")?.fields,
      ),
    ).toBe(message.replace("Link url", "Page of the link"));
    // Another form does not know the field: the message stays readable.
    expect(adminApiError({ code: "validation_error", error: message })).toBe(
      message,
    );
  });

  it("names the field itself when it stands in a list", () => {
    const { error } = projectWorkspaceMutationSchema.safeParse({
      expectedUpdatedAt: "2026-12-26T08:00:00.000Z",
      values: {},
      links: [{ link_type: "demo", label: "", url: "ftp://x", display_order: 0, is_visible: true }],
    });

    expect(
      fieldIssue({
        issues: error!.issues.filter(({ path }) => path[0] === "links"),
      } as typeof error & object),
    ).toMatch(/^Url: /);
  });
});

describe("legacy CMS optimistic-lock timestamps", () => {
  it("accepts historical text as a concurrency token but never an empty token", () => {
    expect(contentMutationSchema.safeParse({
      table: "resumes", values: { label: "CV", variant: "en" },
      expectedUpdatedAt: "2026-11-04 08:00:00",
    }).success).toBe(true);
    expect(contentMutationSchema.safeParse({
      table: "resumes", values: {}, expectedUpdatedAt: "",
    }).success).toBe(false);
  });
  it("accepts a historical timestamp for a builder operation", () => {
    expect(builderCompoundMutationSchema.safeParse({
      action: "duplicate", table: "project_sections",
      id: "9304053f-445d-45a7-bf74-a95a8148c101",
      idempotencyKey: "74e4a348-7b4b-4cc5-ae9a-1d38cf088e40",
      expectedUpdatedAt: "2026-11-04 08:00:00",
    }).success).toBe(true);
  });
});

describe("internal CMS URL validation", () => {
  beforeEach(() => {
    vi.stubEnv(
      "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
      "demo-portfolio.firebasestorage.app",
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    "/\\evil.example",
    "/%5cevil.example",
    "/%255cevil.example",
    "//evil.example/path",
    "/%2f%2fevil.example",
    "/\u0000control",
  ])("rejects authority-confusing path %s", (value) => {
    expect(assetUrlSchema.safeParse(value).success).toBe(false);
  });

  it.each([
    "/projects/commercial-analytics",
    "/assets/report.webp",
    "https://portfolio.public.blob.vercel-storage.com/resumes/cv.pdf",
    "https://firebasestorage.googleapis.com/v0/b/demo-portfolio.firebasestorage.app/o/public-assets%2Freport.webp?alt=media",
    "",
  ])("accepts safe asset URL %s", (value) => {
    expect(assetUrlSchema.safeParse(value).success).toBe(true);
  });

  it("rejects external asset hosts that the CSP would block", () => {
    expect(assetUrlSchema.safeParse("https://example.com/asset.webp").success).toBe(false);
    expect(assetUrlSchema.safeParse("https://portfolio.public.blob.vercel-storage.com.evil.example.com/image.webp").success).toBe(false);
    expect(assetUrlSchema.safeParse("http://portfolio.public.blob.vercel-storage.com/image.webp").success).toBe(false);
  });
});
