import { beforeEach, describe, expect, it, vi } from "vitest";

import { publishContentChange, wentOffline } from "@/lib/cms-cache";

const state = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  after: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidateTag: state.revalidateTag,
  unstable_cache: (loader: () => unknown) => loader,
}));
vi.mock("next/server", () => ({ after: state.after }));
vi.mock("@/lib/firebase/database", () => ({ loadCollection: vi.fn() }));

const tagCalls = () =>
  Object.fromEntries(
    state.revalidateTag.mock.calls.map(([tag, profile]) => [tag, profile]),
  );

describe("content cache refresh", () => {
  beforeEach(() => {
    state.revalidateTag.mockClear();
    state.after.mockClear();
    vi.unstubAllEnvs();
  });

  it("refreshes only the edited collection and keeps its last good copy", () => {
    publishContentChange(["skills"]);

    // "max" serves the previous copy until a new read succeeds.
    expect(tagCalls()).toEqual({
      "cms-public:skills": "max",
      "cms-admin:skills": { expire: 0 },
    });
  });

  it("includes the rows that change with their parent", () => {
    publishContentChange(["page_sections"]);

    expect(Object.keys(tagCalls())).toContain("cms-public:page_section_items");
    expect(Object.keys(tagCalls())).not.toContain("cms-public:projects");
  });

  it("removes hidden content immediately", () => {
    publishContentChange(["projects"], { removal: true });

    expect(tagCalls()["cms-public:projects"]).toEqual({ expire: 0 });
  });

  it("prepares the new pages only in production", () => {
    publishContentChange(["skills"]);
    expect(state.after).not.toHaveBeenCalled();

    vi.stubEnv("VERCEL_ENV", "production");
    publishContentChange(["skills"]);
    expect(state.after).toHaveBeenCalledOnce();
  });

  it("detects when visitors lose access to a row", () => {
    expect(wentOffline({ published: true }, { published: false })).toBe(true);
    expect(wentOffline({ is_visible: true }, null)).toBe(true);
    expect(wentOffline(null, { published: false })).toBe(false);
    expect(wentOffline({ published: false }, { published: false })).toBe(false);
    expect(
      wentOffline(
        { slug: "a", published: true, status: "published" },
        { slug: "a", published: false, status: "archived" },
      ),
    ).toBe(true);
  });
});
