import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  emptyRow,
  isUsedByBlock,
  sectionOf,
  sections,
} from "@/components/admin/content-sections";
import { inFlightOrder, StoryEditor } from "@/components/admin/story-editor";
import { chapterLimits, story } from "@/data/story";
import { cmsBlockTypes } from "@/lib/cms-block-registry";
import {
  isEditableCmsTable,
  listMutationSchema,
  validateCmsRow,
} from "@/lib/security/validation";

const actions = {
  notesOf: () => [],
  onStart: vi.fn(),
  onAdd: vi.fn(),
  onEditIntro: vi.fn(),
  onMove: vi.fn(),
  onToggle: vi.fn(),
  onEdit: vi.fn(),
  onRemove: vi.fn(),
};
const chapter = (id: string, scene: string, sort_order: number) => ({
  id,
  scene,
  sort_order,
  place: id,
  title: `Chapter ${id}`,
  body: "A text.",
  link_label: "",
  link_url: "",
  published: true,
});

describe("editing the story of the home page", () => {
  it("shows the built-in story until it is copied", () => {
    const markup = renderToStaticMarkup(
      createElement(StoryEditor, {
        ...actions,
        rows: [],
        intro: undefined,
        role: "Project Manager",
      }),
    );

    for (const { title } of story) expect(markup).toContain(title);
    expect(markup).toContain("Copy the story to edit it");
    expect(markup).not.toContain("Add a chapter");
  });

  it("shows the chapters in the order of the flight, the Earth last", () => {
    const rows = [
      chapter("earth", "world", 0),
      chapter("second", "hotel", 20),
      { ...chapter("first", "london", 10), published: false },
    ];
    const markup = renderToStaticMarkup(
      createElement(StoryEditor, {
        ...actions,
        rows,
        intro: { opening_line: "Come with me." },
        role: "Project Manager",
      }),
    );

    expect(inFlightOrder(rows).map(({ id }) => id)).toEqual([
      "first",
      "second",
      "earth",
    ]);
    expect(markup).toContain("Come with me.");
    expect(markup).toContain("Add a chapter");
    expect(markup).toMatch(/Chapter first[\s\S]*Not on the site[\s\S]*Chapter second/);
    // The Earth cannot move, and nothing moves below it.
    for (const name of [
      "Move Chapter earth up",
      "Move Chapter earth down",
      "Move Chapter second down",
      "Move Chapter first up",
    ]) {
      expect(markup).toMatch(
        new RegExp(`aria-label="${name}"[^>]*disabled|disabled[^>]*aria-label="${name}"`),
      );
    }
  });

  it("keeps the texts short enough for every screen", () => {
    const row = {
      scene: "sky",
      place: "Rome",
      title: "A week in Rome",
      body: "A text.",
      link_label: "",
      link_url: "",
    };
    const isValid = (values: Record<string, unknown>) =>
      validateCmsRow("story_chapters", { ...row, ...values }).success;

    expect(isValid({})).toBe(true);
    expect(isValid({ body: "x".repeat(chapterLimits.body) })).toBe(true);
    expect(isValid({ body: "x".repeat(chapterLimits.body + 1) })).toBe(false);
    expect(isValid({ title: "" })).toBe(false);
    expect(isValid({ scene: "mars" })).toBe(false);
    expect(isValid({ link_label: "More" })).toBe(false);
    expect(isValid({ link_label: "More", link_url: "/about" })).toBe(true);
    expect(isValid({ link_label: "More", link_url: "javascript:1" })).toBe(false);
  });
});

describe("forms of the back office", () => {
  it("starts every new entry with values the server accepts", () => {
    for (const section of sections) {
      if (!isEditableCmsTable(section.table)) throw new Error(section.table);
      const filled = Object.fromEntries(
        section.fields
          .filter(({ required }) => required)
          .map(({ key, kind }) => [key, kind === "select" ? undefined : key]),
      );
      const parsed = validateCmsRow(section.table, {
        ...emptyRow(section),
        ...filled,
      });
      // Only what the owner still has to choose may be missing.
      const missing = parsed.error?.issues.map(({ path }) => String(path[0]));
      expect(
        (missing ?? []).filter(
          (key) => !/_id$|_url$|_key$|^url$|^scene$|_type$|^link_group$/.test(key),
        ),
        section.table,
      ).toEqual([]);
    }
  });

  it("puts new entries on the site, and new projects into a draft", () => {
    const fresh = (table: string) => emptyRow(sectionOf(table)!);

    for (const table of ["experience", "certifications", "story_chapters"]) {
      expect(fresh(table).published, table).toBe(true);
    }
    expect(fresh("projects")).toMatchObject({
      published: false,
      status: "draft",
    });
  });

  it("knows for every kind of block which texts it shows", () => {
    for (const type of cmsBlockTypes) {
      expect(isUsedByBlock(type, "title"), type).toBe(true);
      expect(isUsedByBlock(type, "is_visible"), type).toBe(true);
      expect(isUsedByBlock(type, "cta_label"), type).toBe(type === "cta");
    }
  });

  it("accepts an order only for lists that have one", () => {
    const ids = [crypto.randomUUID(), crypto.randomUUID()];
    const accepts = (value: unknown) =>
      listMutationSchema.safeParse(value).success;

    expect(accepts({ action: "reorder", table: "experience", ids })).toBe(true);
    expect(accepts({ action: "reorder", table: "profile", ids })).toBe(false);
    expect(accepts({ action: "reorder", table: "experience", ids: [] })).toBe(
      false,
    );
    expect(accepts({ action: "start_story" })).toBe(true);
    expect(accepts({ action: "start_story", table: "projects" })).toBe(false);
  });
});
