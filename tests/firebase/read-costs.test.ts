import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDataClient } from "@/lib/firebase/database";
import { collectionsForMutation } from "@/lib/firebase/mutations";

type Filter = { field: string; operator: string; value: unknown };
type Read = { collection: string; filters: Filter[]; limit: number | null };

const state = vi.hoisted(() => ({
  documents: {} as Record<string, Array<Record<string, unknown>>>,
  reads: [] as Read[],
}));

const query = (collection: string, filters: Filter[] = [], limit: number | null = null) => ({
  where: (field: string, operator: string, value: unknown) =>
    query(collection, [...filters, { field, operator, value }], limit),
  limit: (value: number) => query(collection, filters, value),
  get: async () => {
    state.reads.push({ collection, filters, limit });
    const rows = (state.documents[collection] ?? [])
      .filter((row) =>
        filters.every(({ field, operator, value }) =>
          operator === "in"
            ? (value as unknown[]).includes(row[field])
            : row[field] === value,
        ),
      )
      .slice(0, limit ?? undefined);
    return { size: rows.length, docs: rows.map((row) => ({ data: () => row })) };
  },
});

vi.mock("@/lib/firebase/core", () => ({
  firestore: () => ({ collection: (name: string) => query(name) }),
}));

describe("Firestore read costs", () => {
  beforeEach(() => {
    state.reads.length = 0;
    state.documents = {
      cms_content_revisions: Array.from({ length: 900 }, (_, index) => ({
        id: `revision-${index}`,
        table_name: "skills",
        record_id: `record-${index % 3}`,
      })),
      admin_remembered_devices: Array.from({ length: 40 }, (_, index) => ({
        id: `device-${index}`,
        user_id: "admin",
        token_hash: `hash-${index}`,
        revoked_at: null,
      })),
      project_section_items: Array.from({ length: 120 }, (_, index) => ({
        id: `item-${index}`,
        project_section_id: `section-${index % 40}`,
      })),
    };
  });

  it("checks that the revision history exists with a single read", async () => {
    const result = await createDataClient(false)
      .from("cms_content_revisions")
      .select("id")
      .limit(1);

    expect(result.data).toHaveLength(1);
    expect(state.reads).toEqual([
      { collection: "cms_content_revisions", filters: [], limit: 1 },
    ]);
  });

  it("sends the most selective filter to the server", async () => {
    const device = await createDataClient(false)
      .from("admin_remembered_devices")
      .select("id")
      .eq("user_id", "admin")
      .eq("token_hash", "hash-7")
      .is("revoked_at", null)
      .maybeSingle();

    expect(device.data).toEqual({ id: "device-7" });
    expect(state.reads[0]?.filters).toEqual([
      { field: "token_hash", operator: "==", value: "hash-7" },
    ]);
  });

  it("reads only the matching children of a few parents", async () => {
    const items = await createDataClient(false)
      .from("project_section_items")
      .select("id")
      .in("project_section_id", ["section-1", "section-2"]);

    expect(items.data).toHaveLength(6);
    expect(state.reads[0]?.filters[0]?.operator).toBe("in");
  });

  it("never applies the row limit before every filter has run", async () => {
    state.documents.projects = [
      { id: "a", slug: "a", published: false },
      { id: "b", slug: "b", published: true },
    ];
    const result = await createDataClient(false)
      .from("projects")
      .select("id")
      .eq("published", true)
      .neq("id", "a")
      .limit(1);

    expect(result.data).toEqual([{ id: "b" }]);
    expect(state.reads[0]?.limit).toBeGreaterThan(1);
  });

  it("reads each public collection once, through the shared cache", async () => {
    const readTable = vi.fn(async (table: string) =>
      table === "pages"
        ? [{ id: "page", is_published: true, title: "Home" }]
        : [{ id: "section", page_id: "page", is_visible: true, is_archived: false }],
    );
    const client = createDataClient(true, readTable);

    await client.from("page_sections").select("id").eq("is_visible", true);
    await client.from("page_sections").select("id").eq("is_archived", false);
    await client.from("pages").select("id").eq("is_published", true);

    expect(readTable.mock.calls.map(([table]) => table).sort()).toEqual([
      "page_sections",
      "pages",
    ]);
    expect(state.reads).toEqual([]);
  });

  it("loads only the collections an edit can affect", () => {
    const save = (table: string) =>
      collectionsForMutation("mutate_cms_content", { p_table: table });

    expect(save("skills")).toEqual(["admins", "skills", "uploads"]);
    expect(save("page_sections")).not.toContain("project_sections");
    expect(save("page_sections")).toContain("projects");
    expect(save("projects")).toContain("project_sections");
    expect(save("projects")).not.toContain("skills");
    expect(save("projects")).not.toContain("contact_messages");
  });
});
