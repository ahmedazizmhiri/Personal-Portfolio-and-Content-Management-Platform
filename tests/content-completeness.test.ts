import { describe, expect, it } from "vitest";

import {
  getProjectCompleteness,
  hasMeaningfulProjectSection,
} from "@/lib/content-completeness";

describe("project completeness", () => {
  it("rejects visible title-only section skeletons", () => {
    const result = getProjectCompleteness(
      {
        slug: "commercial-analytics",
        title: "Commercial analytics",
        type: "Business Analytics",
        tags: ["Commercial Analytics"],
        summary: "A measurable commercial analytics engagement.",
        status: "published",
        published: true,
      },
      [{ body: "", bullets: [], items: [], is_visible: true }],
    );

    expect(result.publishable).toBe(false);
    expect(result.blockingIssues.join(" ")).toContain("sections is empty");
  });

  it("accepts body, list-item, or media content", () => {
    expect(hasMeaningfulProjectSection({ body: "Result" })).toBe(true);
    expect(
      hasMeaningfulProjectSection({
        items: [{ label: "Revenue", value: "+12%" }],
      }),
    ).toBe(true);
    expect(
      hasMeaningfulProjectSection({ media: [{ mediaUrl: "/result.webp" }] }),
    ).toBe(true);
    expect(
      hasMeaningfulProjectSection({
        items: [{
          id: "item-id",
          project_section_id: "section-id",
          label: "Label only",
        }],
      }),
    ).toBe(false);
  });

  it("ignores hidden or archived skeletons but requires public evidence", () => {
    const result = getProjectCompleteness(
      {
        slug: "draft",
        title: "Draft",
        summary: "Draft summary",
        status: "draft",
      },
      [
        { body: "", is_visible: false },
        { body: "", is_archived: true },
      ],
    );

    expect(result.publishable).toBe(false);
    expect(result.blockingIssues.join(" ")).toContain("at least one section");
  });

  it("reports metadata as warnings without preventing draft saves", () => {
    const result = getProjectCompleteness({
      slug: "draft",
      title: "Draft",
      summary: "Draft summary",
      status: "draft",
    }, [{ body: "Draft evidence", is_visible: true }]);

    expect(result.publishable).toBe(true);
    expect(result.warnings).toHaveLength(5);
  });

  it("blocks inconsistent publication state and invalid CTA URLs", () => {
    const result = getProjectCompleteness({
      slug: "bad-links",
      title: "Bad links",
      summary: "Summary",
      status: "published",
      published: false,
      demo_url: "javascript:alert(1)",
    }, [{ body: "Evidence", is_visible: true }]);

    expect(result.publishable).toBe(false);
    expect(result.blockingIssues.join(" ")).toContain("do not match");
    expect(result.blockingIssues.join(" ")).toContain("under Links");
  });
  it("blocks consistently published projects without required recommendation metadata", () => {
    const result = getProjectCompleteness({
      slug: "published-project",
      title: "Published Project",
      type: "",
      tags: [],
      tools: [],
      summary: "Published summary",
      status: "published",
      published: true,
    }, [{ body: "Published evidence", is_visible: true }]);

    expect(result.publishable).toBe(false);
    expect(result.blockingIssues).toContain(
      "Write the type of the project, under Overview.",
    );
    expect(result.blockingIssues).toContain(
      "Write at least one topic, under Overview.",
    );
    expect(result.warnings).toContain(
      "Write the tools, under Overview.",
    );
  });

  it("allows published projects with type and domain tags while keeping tools optional", () => {
    const result = getProjectCompleteness({
      slug: "revenue-intelligence",
      title: "Revenue Intelligence",
      type: "Business Analytics",
      tags: ["Revenue Analytics"],
      tools: [],
      summary: "Commercial analytics evidence.",
      status: "published",
      published: true,
    }, [{ body: "Evidence", is_visible: true }]);

    expect(result.publishable).toBe(true);
    expect(result.warnings).toContain(
      "Write the tools, under Overview.",
    );
    expect(result.blockingIssues).not.toContain(
      "Write the type of the project, under Overview.",
    );
    expect(result.blockingIssues).not.toContain(
      "Write at least one topic, under Overview.",
    );
  });
});
