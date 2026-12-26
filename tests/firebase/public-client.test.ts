import { describe, expect, it, vi } from "vitest";

import { createFirebasePublicClient } from "@/lib/firebase/server";

const state = vi.hoisted(() => ({
  readPublishedCollection: vi.fn(),
  firestore: vi.fn(() => {
    throw new Error("Public pages must not query Firestore directly.");
  }),
}));

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/cms-cache", () => ({
  readPublishedCollection: state.readPublishedCollection,
}));
vi.mock("@/lib/firebase/core", () => ({
  firestore: state.firestore,
  firebaseAuth: vi.fn(),
  firebaseBucket: vi.fn(),
  getFirebaseApp: vi.fn(),
}));

describe("public content client", () => {
  it("reads through the shared cache, never directly from Firestore", async () => {
    state.readPublishedCollection.mockResolvedValue([
      { id: "visible", name: "Visible", published: true },
      { id: "draft", name: "Draft", published: false },
    ]);

    const result = await createFirebasePublicClient()
      .from("skills")
      .select("id");

    expect(result.data).toEqual([{ id: "visible" }]);
    expect(state.readPublishedCollection).toHaveBeenCalledExactlyOnceWith("skills");
    expect(state.firestore).not.toHaveBeenCalled();
  });
});
