import { describe, expect, it } from "vitest";

import {
  applyContentMutation,
  collectionsForMutation,
  type ContentState,
} from "@/lib/firebase/mutations";
import { builtInRows } from "@/lib/story";

const updatedAt = "2026-12-26T08:00:00.000Z";
const row = (id: string, values: Record<string, unknown>) => ({
  id,
  updated_at: updatedAt,
  ...values,
});
const stateWith = (tables: ContentState): ContentState => ({
  admins: [{ user_id: "admin" }],
  uploads: [],
  ...tables,
});
const reorder = (state: ContentState, table: string, ids: string[]) =>
  applyContentMutation(state, "reorder_cms_list", {
    p_actor_user_id: "admin",
    p_table: table,
    p_ids: ids,
  });
const inOrder = (state: ContentState, table: string, column = "sort_order") =>
  [...state[table]]
    .sort((left, right) => left[column] - right[column])
    .map(({ id }) => id);

describe("lists the owner sorts by hand", () => {
  it("saves a new order, and changes only the entries that moved", () => {
    const state = stateWith({
      experience: [
        row("first", { sort_order: 0 }),
        row("second", { sort_order: 10 }),
        row("third", { sort_order: 20 }),
      ],
    });

    const { rows } = reorder(state, "experience", ["first", "third", "second"]);

    expect(inOrder(state, "experience")).toEqual(["first", "third", "second"]);
    expect(rows.map(({ id }: { id: string }) => id)).toEqual([
      "third",
      "second",
    ]);
    expect(state.cms_content_revisions).toHaveLength(2);
    expect(state.experience.find(({ id }) => id === "first")?.updated_at).toBe(
      updatedAt,
    );
  });

  it("sorts entries that had the same number", () => {
    const state = stateWith({
      skills: ["a", "b", "c"].map((id) => row(id, { sort_order: 0 })),
    });

    reorder(state, "skills", ["c", "a", "b"]);

    expect(inOrder(state, "skills")).toEqual(["c", "a", "b"]);
  });

  it("refuses an order that misses an entry or names a strange one", () => {
    const experience = ["a", "b", "c"].map((id, index) =>
      row(id, { sort_order: index }),
    );
    for (const ids of [["b", "a"], ["b", "a", "a"], ["b", "a", "x"]]) {
      expect(() =>
        reorder(stateWith({ experience: [...experience] }), "experience", ids),
      ).toThrowError("cms_list_changed");
    }
    expect(() =>
      reorder(stateWith({ profile: [] }), "profile", ["a", "b"]),
    ).toThrowError("cms_list_without_order");
  });

  it("sorts the sections of one project, and leaves the others alone", () => {
    const section = (id: string, project_id: string, sort_order: number) =>
      row(id, {
        project_id,
        sort_order,
        title: id,
        body: "A text.",
        is_visible: true,
        is_archived: false,
      });
    const project = (id: string) =>
      row(id, {
        slug: id,
        title: id,
        summary: "A summary.",
        type: "Website",
        tags: ["Travel"],
        status: "published",
        published: true,
        deletion_status: "active",
        projects_page_order: id === "one" ? 0 : 10,
      });
    const state = stateWith({
      projects: [project("one"), project("two")],
      project_sections: [
        section("a", "one", 0),
        section("b", "one", 10),
        section("other", "two", 0),
        { ...section("old", "one", 20), is_archived: true, is_visible: false },
      ],
    });

    reorder(state, "project_sections", ["b", "a"]);

    expect(
      state.project_sections
        .filter(({ project_id, is_archived }) => project_id === "one" && !is_archived)
        .sort((left, right) => left.sort_order - right.sort_order)
        .map(({ id }) => id),
    ).toEqual(["b", "a"]);
    expect(
      state.project_sections.find(({ id }) => id === "other")?.updated_at,
    ).toBe(updatedAt);

    reorder(state, "projects", ["two", "one"]);
    expect(inOrder(state, "projects", "projects_page_order")).toEqual([
      "two",
      "one",
    ]);
  });

  it("reads no more than the list needs", () => {
    const reads = (table: string) =>
      collectionsForMutation("reorder_cms_list", { p_table: table });

    expect(reads("experience")).toEqual(["admins", "experience", "uploads"]);
    expect(reads("page_sections")).not.toContain("project_sections");
    expect(reads("projects")).not.toContain("skills");
  });
});

describe("the story of the home page", () => {
  const start = (state: ContentState) =>
    applyContentMutation(state, "start_home_story", {
      p_actor_user_id: "admin",
      p_table: "story_chapters",
      p_chapters: builtInRows(),
    });

  it("is copied into the CMS once, as it is told", () => {
    const state = stateWith({ story_chapters: [] });

    start(state);

    expect(
      [...state.story_chapters]
        .sort((left, right) => left.sort_order - right.sort_order)
        .map(({ title, published }) => [title, published]),
    ).toEqual(builtInRows().map(({ title }) => [title, true]));
    expect(new Set(state.story_chapters.map(({ id }) => id)).size).toBe(
      builtInRows().length,
    );
    expect(() => start(state)).toThrowError("cms_story_started");
  });
});

describe("links of a project", () => {
  it("keeps the words of the owner for links without words of their own", () => {
    const state = stateWith({
      projects: [
        row("project", {
          slug: "example",
          title: "Example",
          status: "draft",
          published: false,
          deletion_status: "active",
        }),
      ],
    });
    const link = (link_type: string, label: string, is_visible = true) => ({
      link_type,
      label,
      url: `https://example.com/${link_type}`,
      display_order: 0,
      is_visible,
    });

    const { project } = applyContentMutation(state, "mutate_project_workspace", {
      p_actor_user_id: "admin",
      p_project_id: "project",
      p_expected_updated_at: updatedAt,
      p_values: { title: "Example", status: "draft", published: false },
      p_links: [
        link("demo", ""),
        link("external", "Visit the website"),
        link("case_study", "Read more", false),
      ],
    });

    expect(project).toMatchObject({
      demo_url: "https://example.com/demo",
      github_url: "",
      extra_links: [
        { label: "Visit the website", url: "https://example.com/external" },
      ],
    });
  });
});
