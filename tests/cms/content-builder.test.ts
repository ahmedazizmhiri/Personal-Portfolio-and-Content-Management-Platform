import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  PageBuilder,
  ProjectBuilder,
} from "@/components/admin/content-builder";

const callbacks = {
  status: "",
  onEdit: vi.fn(),
  onAdd: vi.fn(),
  onDuplicate: vi.fn(),
  onMove: vi.fn(),
  onToggle: vi.fn(),
  onArchive: vi.fn(),
  onReorder: vi.fn(),
};

describe("owner-facing CMS builders", () => {
  it("shows grouped page settings and controlled ordered-block actions", () => {
    const pageId = "0d2e84ea-3b4e-4d19-969f-27269be950b9";
    const markup = renderToStaticMarkup(
      createElement(PageBuilder, {
        ...callbacks,
        records: {
          pages: [
            {
              id: pageId,
              page_key: "projects",
              title: "Projects",
              slug: "/projects",
              seo_title: "Analytics projects",
              seo_description: "Evidence-based analytics and automation work.",
              navigation_label: "Projects",
              navigation_order: 10,
              show_in_navigation: true,
              show_in_footer: true,
              is_published: true,
            },
          ],
          page_sections: [
            {
              id: "1d2e84ea-3b4e-4d19-969f-27269be950b9",
              page_id: pageId,
              section_key: "selected-work",
              section_type: "featured_projects",
              layout_variant: "grid-3",
              title: "Selected work",
              display_order: 10,
              is_visible: true,
              is_archived: false,
            },
            {
              id: "4d2e84ea-3b4e-4d19-969f-27269be950b9",
              page_id: pageId,
              section_key: "services",
              section_type: "custom_cards",
              layout_variant: "grid-2",
              title: "Services",
              display_order: 20,
              is_visible: true,
              is_archived: false,
            },
          ],
          page_section_items: [
            {
              id: "5d2e84ea-3b4e-4d19-969f-27269be950b9",
              page_section_id: "4d2e84ea-3b4e-4d19-969f-27269be950b9",
              title: "Commercial analytics",
              description: "Decision-ready analysis.",
              display_order: 0,
              is_visible: true,
            },
          ],
        },
      }),
    );

    expect(markup).toContain("Page Builder");
    expect(markup).toContain("SEO &amp; social preview");
    expect(markup).toContain("Navigation");
    expect(markup).toContain("Featured projects");
    expect(markup).toContain("Add block");
    expect(markup).toContain("Duplicate");
    expect(markup).toContain("Move up");
    expect(markup).toContain("Move down");
    expect(markup).toContain("Hide");
    expect(markup).toContain("Archive");
    expect(markup).toContain("Supporting cards, facts &amp; media");
    expect(markup).toContain("Commercial analytics");
    expect(markup).toContain("Add supporting item");
    expect(markup).toContain("Remove");
  });

  it("shows every project with its world, and what a draft still needs", () => {
    const project = (values: Record<string, unknown>) => ({
      type: "Process automation",
      summary: "Validated workflow scope.",
      tags: ["RPA"],
      tools: ["UiPath"],
      ...values,
    });
    const markup = renderToStaticMarkup(
      createElement(ProjectBuilder, {
        ...callbacks,
        records: {
          projects: [
            project({
              id: "draft",
              title: "Draft workflow",
              slug: "draft-workflow",
              status: "preparation",
              published: false,
              projects_page_order: 20,
            }),
            project({
              id: "online",
              title: "RPA workflow",
              slug: "rpa-workflow",
              scene: "london",
              status: "published",
              published: true,
              projects_page_order: 10,
            }),
            project({
              id: "old",
              title: "Old workflow",
              slug: "old-workflow",
              status: "archived",
              published: false,
              projects_page_order: null,
            }),
          ],
          project_sections: [],
          project_section_items: [],
          project_media: [],
        },
      }),
    );
    const [, online, draft, old] = markup.split("<li class=\"grid");

    expect(online).toContain("RPA workflow");
    expect(online).toContain("/flight/v1/worlds/london-160.webp");
    expect(online).toContain('href="/admin/projects/online"');
    expect(online).not.toContain("Not on the site");
    expect(draft).toContain("Draft workflow");
    expect(draft).toContain("/flight/v1/worlds/sky-160.webp");
    expect(draft).toContain("Not on the site");
    expect(draft).toContain("Write at least one section, under Case Study.");
    expect(old).toContain("Archived");
    expect(old).not.toContain("Move Old workflow");
    expect(markup).toContain("Add a project");
  });
});
