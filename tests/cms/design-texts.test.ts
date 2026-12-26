import { describe, expect, it } from "vitest";

import { contentSnapshot } from "@/data/content-snapshot";
import { DESIGN_TEXTS_KEY, offersDesignTexts } from "@/lib/design-texts";
import type { Row } from "@/lib/firebase/database";
import {
  applyContentMutation,
  collectionsForMutation,
  type ContentState,
} from "@/lib/firebase/mutations";
import { isEditableCmsTable, validateCmsRow } from "@/lib/security/validation";
import { builtInRows } from "@/lib/story";

const long = "A long sentence from before the new design. ".repeat(6).trim();
const updatedAt = "2026-12-26T08:00:00.000Z";

/** The CMS before the new design: the same facts, with many more words. */
const before = (): ContentState => {
  const state = structuredClone(contentSnapshot) as ContentState;
  const id = (value: unknown) => `cms-${value}`;
  for (const rows of Object.values(state)) {
    for (const row of rows) {
      row.id = id(row.id);
      for (const key of ["project_id", "page_id", "page_section_id"]) {
        if (row[key]) row[key] = id(row[key]);
      }
      row.created_at = updatedAt;
      row.updated_at = updatedAt;
    }
  }
  const words = (row: Row, fields: string[]) =>
    fields.forEach((field) => {
      row[field] = Array.isArray(row[field]) ? [long, long] : long;
    });

  words(state.profile[0], ["short_bio", "headline"]);
  state.projects.forEach((row) => {
    words(row, ["summary", "seo_description", "tags"]);
    delete row.role;
    row.open_graph_image = "https://example.com/old.jpg";
    row.github_url = "https://github.com/example/project";
  });
  state.project_sections = state.projects.flatMap((project) =>
    Array.from({ length: 11 }, (_, index) => ({
      id: `${project.id}-long-${index}`,
      project_id: project.id,
      title: `Long section ${index}`,
      body: long,
      bullets: index % 2 ? [long] : [],
      section_type: "rich_text",
      layout_variant: "default",
      sort_order: (index + 1) * 10,
      is_visible: index !== 4,
      is_archived: false,
      created_at: updatedAt,
      updated_at: updatedAt,
    })),
  );
  state.experience.forEach((row) => words(row, ["points"]));
  state.education.reverse().forEach((row) => {
    words(row, ["status", "institution"]);
    delete row.description;
  });
  state.certifications[1].name = "IHEC Code Lab 2024 — Certificate";
  state.certifications.forEach((row) => {
    words(row, ["description"]);
    row.image_url = "/certificates/old.jpg";
  });
  state.resumes.forEach((row) => {
    row.label = "Professional CV";
    row.pdf_url = "/cv/old.pdf";
  });
  state.skills = [
    ...state.skills.filter(({ name }) => name !== "Email Marketing"),
    { ...state.skills[0], id: "cms-extra", name: "ELK Stack", sort_order: 99 },
  ];
  const block = (page_id: string, section_type: string, index: number) => ({
    id: `${page_id}-${section_type}`,
    page_id,
    section_key: section_type.replaceAll("_", "-"),
    section_type,
    title: long.slice(0, 200),
    display_order: index * 10,
    layout_variant: "default",
    is_visible: true,
    is_archived: false,
    updated_at: updatedAt,
  });
  state.page_sections = state.page_sections
    .filter(({ section_type }) => section_type !== "education_list")
    .map((row) => ({
      ...row,
      section_key: row.section_type.replaceAll("_", "-"),
    }))
    .concat(
      ["featured_projects", "experience_list", "skills", "cta"].map(
        (kind, index) => block("cms-page-home", kind, index + 1),
      ),
      block("cms-page-education", "custom_cards", 0),
    );
  return {
    ...state,
    admins: [{ user_id: "owner" }],
    story_chapters: [],
    site_settings: [],
    uploads: [],
  };
};

const decide = (state: ContentState, decision: "use" | "keep") => {
  const projects = ["projects", "project_sections"];
  const rest = Object.keys(state).filter(
    (table) => isEditableCmsTable(table) && !projects.includes(table),
  );
  const run = (p_tables: string[], p_decision: string | null) =>
    applyContentMutation(state, "use_design_texts", {
      p_actor_user_id: "owner",
      p_tables,
      p_decision,
    });
  return decision === "keep"
    ? [run([], decision)]
    : [run(projects, null), run(rest, decision)];
};

const shown = (state: ContentState, table: string) =>
  state[table].filter(
    (row) =>
      row.published !== false &&
      row.is_visible !== false &&
      row.is_archived !== true,
  );

describe("taking over the short texts of the design", () => {
  it("makes the pages say what the design says", () => {
    const state = before();
    expect(offersDesignTexts(state)).toBe(true);

    const steps = decide(state, "use");

    const texts = (rows: Row[], fields: string[]) =>
      rows
        .map((row) => fields.map((field) => row[field] ?? ""))
        .sort((left, right) =>
          JSON.stringify(left).localeCompare(JSON.stringify(right)),
        );
    for (const [table, fields] of Object.entries({
      projects: ["slug", "title", "role", "summary", "tags", "seo_description"],
      project_sections: ["title", "body", "bullets", "sort_order"],
      experience: ["company", "role", "points"],
      education: ["institution", "degree", "status", "description"],
      certifications: ["name", "issuer", "date"],
      skills: ["name", "category", "sort_order"],
      pages: ["page_key", "title", "seo_title", "show_in_navigation"],
      resumes: ["label", "variant"],
    })) {
      expect(texts(shown(state, table), fields), table).toEqual(
        texts(contentSnapshot[table], fields),
      );
    }
    expect(state.profile[0].headline).toBe(contentSnapshot.profile[0].headline);
    expect(
      shown(state, "page_sections").map(({ section_type }) => section_type).sort(),
    ).toEqual(
      contentSnapshot.page_sections.map(({ section_type }) => section_type).sort(),
    );
    expect(state.story_chapters).toHaveLength(builtInRows().length);

    // Small enough for one Firestore transaction each, with the revisions.
    for (const { changed } of steps) expect(changed * 2).toBeLessThan(400);
  });

  it("keeps links, pictures, files and everything it hides", () => {
    const state = before();
    decide(state, "use");

    expect(state.projects[0].github_url).toBe(
      "https://github.com/example/project",
    );
    expect(state.certifications[0].image_url).toBe(
      "/certificates/old.jpg",
    );
    expect(state.resumes[0].pdf_url).toBe("/cv/old.pdf");
    expect(state.project_sections.filter((row) => row.is_archived).length).toBe(
      9 * 10 - contentSnapshot.project_sections.length,
    );
    expect(state.skills.find(({ name }) => name === "ELK Stack")).toMatchObject({
      published: false,
    });
    // The words from before can come back from the history.
    expect(
      state.cms_content_revisions.some(
        ({ table_name, previous_values }) =>
          table_name === "project_sections" && previous_values?.body === long,
      ),
    ).toBe(true);
  });

  it("only writes what the forms would accept", () => {
    const state = before();
    decide(state, "use");

    for (const { table_name, next_values } of state.cms_content_revisions) {
      if (!isEditableCmsTable(table_name)) throw new Error(table_name);
      const { id: _id, ...values } = next_values;
      const issues = validateCmsRow(table_name, values).error?.issues.filter(
        // The ids of this test are no real ones.
        ({ path }) => !String(path[0]).endsWith("_id"),
      );
      expect(issues ?? [], `${table_name} ${values.title ?? values.name}`).toEqual(
        [],
      );
    }
  });

  it("is offered once, whatever the answer is", () => {
    for (const decision of ["use", "keep"] as const) {
      const state = before();
      const headline = state.profile[0].headline;
      decide(state, decision);

      expect(offersDesignTexts(state)).toBe(false);
      expect(state.site_settings).toEqual([
        expect.objectContaining({
          key: DESIGN_TEXTS_KEY,
          value: { public: false, decision },
        }),
      ]);
      expect(state.profile[0].headline === headline).toBe(decision === "keep");
      expect(() => decide(state, decision)).toThrowError(
        "cms_design_texts_decided",
      );
    }
  });

  it("does nothing twice when the first try was interrupted", () => {
    const state = before();
    const first = () =>
      applyContentMutation(state, "use_design_texts", {
        p_actor_user_id: "owner",
        p_tables: ["projects", "project_sections"],
        p_decision: null,
      });

    expect(first().changed).toBeGreaterThan(0);
    expect(first().changed).toBe(0);
    expect(offersDesignTexts(state)).toBe(true);
  });

  it("is not offered when the CMS already has the texts", () => {
    const state = structuredClone(contentSnapshot) as ContentState;
    state.story_chapters = builtInRows().map((row, index) => ({
      ...row,
      id: String(index),
    }));
    expect(offersDesignTexts(state)).toBe(false);
  });

  it("reads every list, because every list can change", () => {
    const reads = collectionsForMutation("use_design_texts", {});
    for (const table of ["skills", "pages", "projects", "site_settings"]) {
      expect(reads).toContain(table);
    }
    expect(reads).not.toContain("contact_messages");
  });
});
