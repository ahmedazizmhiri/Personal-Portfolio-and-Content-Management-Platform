"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FiExternalLink,
  FiPlus,
  FiSave,
  FiTrash2,
} from "react-icons/fi";

import {
  adminApiError,
  adminFetch,
  readJsonObject,
} from "@/components/admin/admin-api";

import {
  type CmsField,
  CmsFieldInput,
  imageMimeTypes,
} from "@/components/admin/cms-field-input";

import {
  buttonClass,
  dangerClass,
  mainButtonClass,
} from "@/components/admin/admin-buttons";
import { image, sectionOf } from "@/components/admin/content-sections";
import { ScenePicker } from "@/components/admin/scene-picker";
import { ProjectCaseStudyEditor } from "@/components/admin/projects/project-case-study-editor";
import { ProjectMediaManager } from "@/components/admin/projects/project-media-manager";

import { getProjectCompleteness } from "@/lib/content-completeness";
import { sceneForProject, sceneIds } from "@/lib/scenes";

import type {
  ProjectWorkspaceLink,
  ProjectWorkspaceMedia,
  ProjectWorkspaceProject,
  ProjectWorkspaceSection,
  ProjectWorkspaceStatus,
} from "@/lib/projects/project-workspace-types";

type WorkspaceTab =
  | "overview"
  | "links"
  | "media"
  | "case_study"
  | "seo"
  | "publishing";

type Draft = {
  title: string;
  type: string;
  scene: string;
  summary: string;
  description: string;

  cover_image_url: string;
  card_image_url: string;
  open_graph_image: string;

  tags: string[];
  tools: string[];

  seo_title: string;
  seo_description: string;

  project_group: string;
  organisation: string;

  status: ProjectWorkspaceStatus;

  home_featured_order:
    | number
    | null;

  projects_page_order: number;

  featured: boolean;
  published: boolean;

  sort_order: number;

  role: string;

  start_date: string;
  end_date: string;

  machine_summary: string;
};

const imageAccept =
  ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

const projectGroups = [
  "Featured Projects",
  "Professional Projects",
  "Additional Projects",
  "Technical Foundations",
  "Preparation",
  "Archived",
] as const;

/** The site has its own words for the first three. */
const linkFields: CmsField[] = [
  {
    key: "link_type",
    label: "Kind",
    kind: "select",
    required: true,
    options: [
      { label: "Demo, as “Open the demo”", value: "demo" },
      { label: "GitHub, as “See the code”", value: "github" },
      { label: "LinkedIn, as “See the LinkedIn post”", value: "linkedin" },
      { label: "Another page, with your own text", value: "external" },
    ],
  },
  {
    key: "url",
    label: "Address",
    kind: "external-url",
    required: true,
    placeholder: "https://...",
  },
  {
    key: "label",
    label: "Text of the link",
    maxLength: 120,
    placeholder: "Visit the website",
  },
  { key: "is_visible", label: "Show on the site", kind: "checkbox" },
];

const inputClass =
  "min-h-11 w-full rounded-lg border border-white/10 bg-[#151030] px-3 py-2.5 text-white outline-none transition focus:border-cyan-300/60";

const textareaClass =
  `${inputClass} min-h-32 resize-y`;

const cardClass =
  "rounded-xl border border-white/10 bg-white/5 p-5";

const toDraft = (
  project:
    ProjectWorkspaceProject,
): Draft => ({
  title:
    project.title ?? "",

  type:
    project.type ?? "",

  scene:
    project.scene ?? "",

  summary:
    project.summary ?? "",

  description:
    project.description ?? "",

  cover_image_url:
    project.cover_image_url ??
    "",

  card_image_url:
    project.card_image_url ??
    "",

  open_graph_image:
    project.open_graph_image ??
    "",

  tags:
    Array.isArray(project.tags)
      ? project.tags
      : [],

  tools:
    Array.isArray(project.tools)
      ? project.tools
      : [],

  seo_title:
    project.seo_title ?? "",

  seo_description:
    project.seo_description ??
    "",

  project_group:
    project.project_group ||
    "Additional Projects",

  organisation:
    project.organisation ?? "",

  status:
    project.status,

  home_featured_order:
    project.home_featured_order,

  projects_page_order:
    project.projects_page_order ??
    0,

  featured:
    Boolean(project.featured),

  published:
    Boolean(project.published),

  sort_order:
    project.sort_order ?? 0,

  role:
    project.role ?? "",

  start_date:
    project.start_date ?? "",

  end_date:
    project.end_date ?? "",

  machine_summary:
    project.machine_summary ?? "",
});

const normalizeLinks = (
  links:
    ProjectWorkspaceLink[],
) =>
  [...links]
    .sort(
      (left, right) =>
        left.display_order -
        right.display_order,
    )
    .map((link) => ({
      ...link,

      label:
        link.label ?? "",

      is_visible:
        link.is_visible !== false,
    }));

const comparable = (
  draft: Draft,
  links:
    ProjectWorkspaceLink[],
) =>
  JSON.stringify({
    draft,

    links:
      normalizeLinks(links).map(
        ({
          link_type,
          label,
          url,
          display_order,
          is_visible,
        }) => ({
          link_type,
          label,
          url,
          display_order,
          is_visible,
        }),
      ),
  });

const ogImageField: CmsField = {
  key:
    "open_graph_image",

  label:
    "Social preview image",

  helpText:
    "Leave it empty: the site then draws one with the project's 3D world.",

  kind:
    "asset-image",

  bucket:
    "project-images",

  accept:
    imageAccept,

  allowedMimeTypes:
    imageMimeTypes,
};

const pageOrderField: CmsField = {
  key: "projects_page_order",
  label: "Projects page",
  kind: "number",
};

const featuredOrderField: CmsField = {
  key: "home_featured_order",
  label: "Featured projects",
  kind: "number",
};

const featuredField: CmsField = {
  key: "featured",
  label: "Featured project",
  kind: "checkbox",
};

/** The same fields as for a new project. World and address are elsewhere. */
const mainFields = (sectionOf("projects")?.fields ?? []).filter(
  ({ key }) => key !== "slug" && key !== "scene",
);

const unusedFields: CmsField[] = [
  {
    key: "description",
    label: "Full description",
    kind: "textarea",
    helpText: "Only used when the summary is empty.",
  },
  { key: "organisation", label: "Organisation or client" },
  {
    key: "project_group",
    label: "Project group",
    kind: "select",
    options: projectGroups,
  },
  { key: "start_date", label: "Start", kind: "date" },
  { key: "end_date", label: "End", kind: "date" },
  image("cover_image_url", "Cover image", "project-images"),
  image("card_image_url", "Card image", "project-images"),
];

export function ProjectWorkspace({
  initialProject,
  initialLinks,
  initialSections,
  initialMedia,
}: {
  initialProject: ProjectWorkspaceProject;
  initialLinks: ProjectWorkspaceLink[];
  initialSections: ProjectWorkspaceSection[];
  initialMedia: ProjectWorkspaceMedia[];
}) {
  const router = useRouter();
  const [project, setProject] =
    useState(initialProject);

  const [draft, setDraft] =
    useState<Draft>(
      () =>
        toDraft(
          initialProject,
        ),
    );

  const [links, setLinks] =
    useState<
      ProjectWorkspaceLink[]
    >(
      () =>
        normalizeLinks(
          initialLinks,
        ),
    );

  const [baseline, setBaseline] =
    useState(
      () =>
        comparable(
          toDraft(
            initialProject,
          ),
          initialLinks,
        ),
    );

  const [tab, setTab] =
    useState<WorkspaceTab>(
      "overview",
    );

  const [status, setStatus] =
    useState("");

   const [saving, setSaving] =
    useState(false);

  const [
    slugDraft,
    setSlugDraft,
  ] = useState(
    initialProject.slug,
  );

  const [
    slugStatus,
    setSlugStatus,
  ] = useState("");

   const [
    renamingSlug,
    setRenamingSlug,
  ] = useState(false);

  const [
    deletingProject,
    setDeletingProject,
  ] = useState(false);

  const [
    deleteConfirmSlug,
    setDeleteConfirmSlug,
  ] = useState("");

  const [
    deleteStatus,
    setDeleteStatus,
  ] = useState("");

  const [sections, setSections] = useState(initialSections);
  const [media, setMedia] = useState(initialMedia);

  // The first visit after a change still gets the page from before. It is made
  // here, so that the owner finds the new one.
  const isUnchanged = useRef(true);
  useEffect(() => {
    if (isUnchanged.current) {
      isUnchanged.current = false;
      return;
    }
    if (!project.published) return;
    const visit = setTimeout(() => {
      void fetch(`/projects/${project.slug}`, { cache: "no-store" }).catch(
        () => undefined,
      );
    }, 1_500);
    return () => clearTimeout(visit);
  }, [media, project, sections]);

  const normalizedSlugDraft =
    slugDraft.trim();

  const slugChanged =
    normalizedSlugDraft !==
    project.slug;

  const slugValid =
    normalizedSlugDraft.length >=
      1 &&
    normalizedSlugDraft.length <=
      200 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
      normalizedSlugDraft,
    );

  const activeSections = sections.filter(({ is_archived }) => !is_archived);

  const dirty = useMemo(
    () =>
      comparable(
        draft,
        links,
      ) !== baseline,
    [
      baseline,
      draft,
      links,
    ],
  );
  /** What is missing before visitors can see the project. */
  const completeness = getProjectCompleteness(
    { ...draft, slug: project.slug, status: "published", published: true },
    activeSections.map((section) => ({
      ...section,
      items: section.items.filter(({ is_visible }) => is_visible),
      media:
        section.section_type === "media_gallery"
          ? media.filter(
              (item) =>
                item.project_section_id === section.id && item.is_visible,
            )
          : [],
    })),
  );
  const hardDeleteStateReady =
    project.status ===
      "archived" &&
    project.published ===
      false;

  const deleteConfirmationMatches =
    deleteConfirmSlug ===
    project.slug;

  const hardDeleteReady =
    hardDeleteStateReady &&
    !dirty &&
    !slugChanged &&
    !saving &&
    !renamingSlug &&
    !deletingProject &&
    deleteConfirmationMatches;

  const setField = <
    Key extends keyof Draft,
  >(
    key: Key,
    value: Draft[Key],
  ) => {
    setDraft(
      (current) => ({
        ...current,
        [key]: value,
      }),
    );
  };

  /** A project that is online must stay complete. */
  const isMissingSomething =
    draft.status === "published" && !completeness.publishable;
  const cannotSave =
    saving || deletingProject || !dirty || isMissingSomething;

  const draftInput = (field: CmsField) => (
    <CmsFieldInput
      key={field.key}
      field={field}
      value={draft[field.key as keyof Draft]}
      request={adminFetch}
      onChange={(value) =>
        setDraft((current) => ({ ...current, [field.key]: value }))
      }
    />
  );

  const setWorkflowState = (
    value:
      ProjectWorkspaceStatus,
  ) => {
    setDraft(
      (current) => ({
        ...current,

        status: value,

        published:
          value ===
          "published",

        featured:
          value ===
          "archived"
            ? false
            : current.featured,

        project_group:
          value ===
          "archived"
            ? "Archived"
            : current.project_group,
      }),
    );
  };

  const updateLink = (
    index: number,
    changes:
      Partial<ProjectWorkspaceLink>,
  ) => {
    setLinks(
      (current) =>
        current.map(
          (link, linkIndex) =>
            linkIndex === index
              ? {
                  ...link,
                  ...changes,
                }
              : link,
        ),
    );
  };

  const addLink = () => {
    setLinks(
      (current) => [
        ...current,

        {
          link_type:
            "demo",

          label:
            "",

          url: "",

          display_order:
            current.length
              ? Math.max(
                  ...current.map(
                    (link) =>
                      link.display_order,
                  ),
                ) + 10
              : 10,

          is_visible:
            true,
        },
      ],
    );
  };

    const removeLink = (
    index: number,
  ) => {
    setLinks(
      (current) =>
        current.filter(
          (_, linkIndex) =>
            linkIndex !== index,
        ),
    );
  };

  const renameSlug =
    async () => {
           if (
        renamingSlug ||
        deletingProject ||
        saving ||
        dirty ||
        !slugChanged ||
        !slugValid
      ) {
        return;
      }

      const nextSlug =
        normalizedSlugDraft;

      const confirmed =
        window.confirm(
          [
            `Rename project slug?`,
            ``,
            `Current: /projects/${project.slug}`,
            `New: /projects/${nextSlug}`,
            ``,
            `The old URL will become a permanent redirect to the new URL.`,
            `The old slug will also remain permanently reserved.`,
          ].join("\n"),
        );

      if (!confirmed) {
        return;
      }

      setRenamingSlug(
        true,
      );

      setSlugStatus(
        "Renaming project slug...",
      );

      try {
        const response =
          await adminFetch(
            `/api/admin/projects/${project.id}/slug`,
            {
              method:
                "PATCH",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify({
                  expectedUpdatedAt:
                    project.updated_at,

                  slug:
                    nextSlug,
                }),
            },
          );

        const data =
          await readJsonObject(
            response,
          );

        const savedProject =
          data.project &&
          typeof data.project ===
            "object" &&
          !Array.isArray(
            data.project,
          )
            ? data.project as
                unknown as
                ProjectWorkspaceProject
            : null;

        if (
          !response.ok ||
          data.ok !== true ||
          !savedProject
        ) {
          setSlugStatus(
            adminApiError(
              data,
            ),
          );

          return;
        }

        const previousSlug =
          typeof data.previousSlug ===
            "string"
            ? data.previousSlug
            : project.slug;

        setProject(
          savedProject,
        );

        setSlugDraft(
          savedProject.slug,
        );

        setSlugStatus(
          `Slug renamed from /projects/${previousSlug} to /projects/${savedProject.slug}.`,
        );
      } catch {
        setSlugStatus(
          "The project slug could not be renamed.",
        );
      } finally {
        setRenamingSlug(
          false,
        );
      }
    };

    const hardDeleteProject =
    async () => {
      if (
        !hardDeleteReady
      ) {
        return;
      }

      const actionTitle =
        project
          .deletion_status ===
        "pending"
          ? "Resume permanent project deletion?"
          : project
                .deletion_status ===
              "failed"
            ? "Retry permanent project deletion?"
            : "Permanently delete this project?";

      const confirmed =
        window.confirm(
          [
            actionTitle,
            "",
            `Project: ${project.title}`,
            `Slug: ${project.slug}`,
            "",
            "This action permanently deletes the project database content.",
            "Uploads used only by this project may also be permanently removed from Storage.",
            "Shared files are preserved.",
            "",
            "The current slug and all historical slugs remain permanently reserved.",
            "",
            "This action cannot be undone.",
          ].join("\n"),
        );

      if (!confirmed) {
        return;
      }

      setDeletingProject(
        true,
      );

      setDeleteStatus(
        project
          .deletion_status ===
        "pending"
          ? "Resuming permanent project deletion..."
          : project
                .deletion_status ===
              "failed"
            ? "Retrying permanent project deletion..."
            : "Permanently deleting project...",
      );

      try {
        const response =
          await adminFetch(
            `/api/admin/projects/${project.id}/hard-delete`,
            {
              method:
                "DELETE",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify({
                  expectedUpdatedAt:
                    project.updated_at,

                  confirmSlug:
                    deleteConfirmSlug,
                }),
            },
          );

        const data =
          await readJsonObject(
            response,
          );

        if (
          !response.ok ||
          data.ok !== true ||
          data.phase !==
            "deleted"
        ) {
          setDeleteStatus(
            `${adminApiError(
              data,
            )} Reload this workspace before trying again.`,
          );

          return;
        }

        setDeleteStatus(
          "Project permanently deleted. Returning to the CMS...",
        );

        router.push(
          "/admin",
        );
      } catch {
        setDeleteStatus(
          "The permanent deletion request could not be completed. Reload this workspace before trying again.",
        );
      } finally {
        setDeletingProject(
          false,
        );
      }
    };

    const save = async () => {
    if (
      saving ||
      deletingProject ||
      !dirty
    ) {
      return;
    }
    setSaving(true);
    setStatus(
      "Saving project workspace...",
    );

    try {
      const response =
        await adminFetch(
          `/api/admin/projects/${project.id}`,
          {
            method:
              "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                expectedUpdatedAt:
                  project.updated_at,

                values: {
                  ...draft,

                  start_date:
                    draft.start_date ||
                    null,

                  end_date:
                    draft.end_date ||
                    null,
                },

                links:
                  links.map(
                    ({
                      link_type,
                      label,
                      url,
                      display_order,
                      is_visible,
                    }) => ({
                      link_type,
                      label:
                        label ??
                        "",
                      url,
                      display_order,
                      is_visible,
                    }),
                  ),
              }),
          },
        );

      const data =
        await readJsonObject(
          response,
        );

      const savedProject =
        data.project &&
        typeof data.project ===
          "object" &&
        !Array.isArray(
          data.project,
        )
          ? data.project as
              unknown as
              ProjectWorkspaceProject
          : null;

      const savedLinks =
        Array.isArray(
          data.links,
        )
          ? data.links as
              ProjectWorkspaceLink[]
          : null;

      if (
        !response.ok ||
        data.ok !== true ||
        !savedProject ||
        !savedLinks
      ) {
        setStatus(
          adminApiError(data, [...mainFields, ...unusedFields, ...linkFields]),
        );

        return;
      }

      const nextDraft =
        toDraft(
          savedProject,
        );

      const nextLinks =
        normalizeLinks(
          savedLinks,
        );

      setProject(
        savedProject,
      );

      setDraft(
        nextDraft,
      );

      setLinks(
        nextLinks,
      );

      setBaseline(
        comparable(
          nextDraft,
          nextLinks,
        ),
      );

      setStatus("");
    } catch {
      setStatus(
        "The project workspace could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  };

    const tabs:
    Array<{
      id: WorkspaceTab;
      label: string;
    }> = [
      {
        id: "overview",
        label: "Overview",
      },

      {
        id: "links",
        label: "Links",
      },

      {
        id: "media",
        label:
          `Media (${media.length})`,
      },

      {
        id: "case_study",
        label:
          `Case Study (${activeSections.length})`,
      },

      {
        id: "seo",
        label: "SEO & AI",
      },

      {
        id: "publishing",
        label: "Publishing",
      },
    ];

  return (
    <div className="mt-6">
      <header className="rounded-xl border border-white/10 bg-[#100b24]/90 p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-100">
              Project Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-white">
              {draft.title ||
                "Untitled project"}
            </h1>

            <p className="mt-2 break-all font-mono text-xs text-gray-500">
              /projects/
              {project.slug}
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/5 px-3 py-1 text-gray-300">
                {
                  draft.status
                }
              </span>

              <span className="rounded-full bg-white/5 px-3 py-1 text-gray-300">
                {
                  activeSections.length
                }{" "}
                sections
              </span>

                <span className="rounded-full bg-white/5 px-3 py-1 text-gray-300">
                {
                  media.length
                }{" "}
                media
              </span>

              {dirty && (
                <span className="rounded-full bg-amber-500/15 px-3 py-1 text-amber-100">
                  Unsaved changes
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {project.published &&
              project.status ===
                "published" && (
                <Link
                  href={`/projects/${project.slug}`}
                  target="_blank"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-100 hover:bg-white/10"
                >
                  <FiExternalLink
                    aria-hidden="true"
                  />

                  Preview
                </Link>
              )}
          </div>
        </div>

        <nav
          aria-label="Project workspace"
          className="mt-6 flex gap-2 overflow-x-auto border-t border-white/10 pt-4"
        >
          {tabs.map(
            (item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setTab(
                    item.id,
                  )
                }
                className={`min-h-11 shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  tab ===
                  item.id
                    ? "bg-cyan-300/15 text-cyan-100"
                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {
                  item.label
                }
              </button>
            ),
          )}
        </nav>
      </header>

      {tab === "overview" && (
        <div className="mt-5 grid gap-5">
          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">What it is</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {mainFields.map(draftInput)}
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">3D world</h2>
            <p className="mb-5 mt-2 max-w-3xl text-sm leading-6 text-gray-400">
              It stands for the project on its page, in the lists of projects,
              and in the picture that shows when somebody shares the link.
            </p>
            <ScenePicker
              name="project-scene"
              label="World of this project"
              value={draft.scene}
              scenes={sceneIds}
              automatic={sceneForProject({ slug: project.slug })}
              onChange={(scene) => setField("scene", scene)}
            />
          </section>

          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">Address</h2>
            <label className="mt-5 grid max-w-2xl gap-2 text-sm text-gray-300">
              End of the page&apos;s address
              <input
                value={slugDraft}
                onChange={(event) => setSlugDraft(event.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={200}
                className={inputClass}
              />
            </label>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-gray-400">
              Small letters, numbers and hyphens. Links to the old address keep
              working.
            </p>
            {slugChanged && !slugValid ? (
              <p className="mt-2 text-xs text-red-200">
                This cannot be an address. A good one:
                personal-portfolio-platform
              </p>
            ) : null}
            {slugChanged && dirty ? (
              <p className="mt-2 text-xs text-amber-200">
                Save the other changes first.
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void renameSlug()}
                disabled={
                  renamingSlug ||
                  deletingProject ||
                  saving ||
                  dirty ||
                  !slugChanged ||
                  !slugValid
                }
                className={buttonClass}
              >
                {renamingSlug ? "Changing..." : "Change the address"}
              </button>
              <p aria-live="polite" className="text-sm text-cyan-100">
                {slugStatus}
              </p>
            </div>
          </section>

          <details className={cardClass}>
            <summary className="cursor-pointer text-sm font-medium text-gray-300">
              Not shown in the present design
            </summary>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {unusedFields.map(draftInput)}
            </div>
          </details>
        </div>
      )}

      {tab === "links" && (
        <section className={`mt-5 ${cardClass}`}>
          <h2 className="text-xl font-semibold text-white">
            Links of the project
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-400">
            They stand below the title of the project page. The first one is a
            button.
          </p>
          <ol className="mt-5 grid gap-4">
            {links.map((link, index) => {
              const hasOwnText = !["demo", "github", "linkedin"].includes(
                link.link_type,
              );
              return (
                <li
                  key={`${link.id ?? "new"}-${index}`}
                  className="rounded-lg border border-white/10 bg-black/10 p-4"
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    {linkFields
                      .filter(({ key }) => key !== "label" || hasOwnText)
                      .map((field) => (
                        <CmsFieldInput
                          key={field.key}
                          field={field}
                          value={
                            // An older kind of link that also has its own text.
                            link.link_type === "case_study" &&
                            field.key === "link_type"
                              ? "external"
                              : link[field.key as keyof ProjectWorkspaceLink]
                          }
                          request={adminFetch}
                          onChange={(value) =>
                            updateLink(index, { [field.key]: value })
                          }
                        />
                      ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLink(index)}
                    aria-label={`Remove the link to ${link.url || "nowhere"}`}
                    className={`mt-4 ${dangerClass}`}
                  >
                    <FiTrash2 aria-hidden="true" />
                    Remove
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={addLink} className={buttonClass}>
              <FiPlus aria-hidden="true" />
              Add a link
            </button>
            <p className="text-sm text-gray-400">
              Save when you are done.
            </p>
          </div>
        </section>
      )}

      {/* Both stay open, so that a text begun there is still there later. */}
      <div hidden={tab !== "media"}>
        <ProjectMediaManager
          projectId={project.id}
          media={media}
          sections={sections}
          onChange={setMedia}
        />
      </div>
      <div hidden={tab !== "case_study"}>
        <ProjectCaseStudyEditor
          projectId={project.id}
          sections={sections}
          onChange={setSections}
        />
      </div>

      {tab === "seo" && (
        <div className="mt-5 grid gap-5">
          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">
              Search metadata
            </h2>

            <div className="mt-5 grid gap-4">
              <label className="grid gap-2 text-sm text-gray-300">
                <span>
                  SEO title
                </span>

                <input
                  value={
                    draft.seo_title
                  }
                  onChange={(
                    event,
                  ) =>
                    setField(
                      "seo_title",
                      event
                        .target
                        .value,
                    )
                  }
                  className={
                    inputClass
                  }
                />
              </label>

              <label className="grid gap-2 text-sm text-gray-300">
                <span>
                  SEO description
                </span>

                <textarea
                  value={
                    draft.seo_description
                  }
                  onChange={(
                    event,
                  ) =>
                    setField(
                      "seo_description",
                      event
                        .target
                        .value,
                    )
                  }
                  className={
                    textareaClass
                  }
                />
              </label>

              <CmsFieldInput
                field={
                  ogImageField
                }
                value={
                  draft.open_graph_image
                }
                request={
                  adminFetch
                }
                onChange={(
                  value,
                ) =>
                  setField(
                    "open_graph_image",
                    typeof value ===
                      "string"
                      ? value
                      : "",
                  )
                }
              />
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">
              AI-readable summary
            </h2>

            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-400">
              The site does not use it yet. Search engines and AI assistants
              read the summary and the sections of the project.
            </p>

            <textarea
              value={
                draft.machine_summary
              }
              onChange={(
                event,
              ) =>
                setField(
                  "machine_summary",
                  event
                    .target
                    .value,
                )
              }
              maxLength={
                2000
              }
              className={`mt-5 ${textareaClass}`}
            />

            <p className="mt-2 text-right text-xs text-gray-500">
              {
                draft
                  .machine_summary
                  .length
              }
              /2000
            </p>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-semibold text-white">
              Preview
            </h2>

            <p className="mt-4 text-lg font-medium text-cyan-100">
              {draft.seo_title ||
                draft.title}
            </p>

            <p className="mt-1 text-sm text-emerald-200">
              ahmedaziz-portfolio.vercel.app/projects/
              {project.slug}
            </p>

            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-300">
              {draft.seo_description ||
                draft.summary ||
                "No search description yet."}
            </p>
          </section>
        </div>
      )}

      {tab === "publishing" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">
              Who can see it
            </h2>
            <label className="mt-5 grid gap-2 text-sm text-gray-300">
              State
              <select
                value={draft.status}
                onChange={(event) =>
                  setWorkflowState(event.target.value as ProjectWorkspaceStatus)
                }
                className={inputClass}
              >
                <option value="draft">Draft, only you see it</option>
                <option value="preparation">
                  In preparation, only you see it
                </option>
                <option value="published">Online, everybody sees it</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <p className="mt-4 text-sm leading-6 text-gray-400">
              Save after you have changed the state.
            </p>
          </section>

          <section className={cardClass}>
            <h2 className="text-xl font-semibold text-white">
              Before it goes online
            </h2>
            {completeness.publishable ? (
              <p className="mt-4 text-sm leading-6 text-emerald-200">
                {project.status === "published"
                  ? "Everything is there, and the project is online."
                  : "Everything is there. Choose Online and save."}
              </p>
            ) : (
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-100">
                {completeness.blockingIssues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            )}
            {completeness.warnings.length > 0 ? (
              <>
                <h3 className="mt-5 text-sm font-medium text-white">
                  It would also help to
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-gray-300">
                  {completeness.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>

          <details className={`${cardClass} lg:col-span-2`}>
            <summary className="cursor-pointer text-sm font-medium text-gray-300">
              Order numbers
            </summary>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-400">
              The order of the Projects page is easier to change in the Project
              Hub, with the arrows. The featured ones only appear on pages with
              a block of featured projects.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <CmsFieldInput
                field={pageOrderField}
                value={draft.projects_page_order}
                request={adminFetch}
                onChange={(value) =>
                  setField("projects_page_order", Number(value))
                }
              />
              <CmsFieldInput
                field={featuredOrderField}
                value={draft.home_featured_order ?? ""}
                request={adminFetch}
                onChange={(value) =>
                  setField("home_featured_order", Number(value))
                }
              />
              <CmsFieldInput
                field={{
                  ...featuredField,
                  readOnly: draft.status === "archived",
                }}
                value={draft.featured}
                request={adminFetch}
                onChange={(value) => setField("featured", value === true)}
              />
            </div>
          </details>

        <section className="rounded-xl border border-red-400/30 bg-red-500/5 p-5 lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-200">
              Danger Zone
            </p>

            <h2 className="mt-2 text-xl font-semibold text-white">
              Permanent project
              deletion
            </h2>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-300">
              Permanently delete
              this project and
              remove managed files
              that are exclusive to
              it. Files referenced
              by other CMS content
              or other projects are
              preserved.
            </p>

            <div className="mt-5 rounded-lg border border-red-300/15 bg-black/20 p-4 text-sm text-gray-300">
              <p>
                Required project
                state:{" "}
                <strong className="text-white">
                  archived +
                  unpublished
                </strong>
              </p>

              <p className="mt-2">
                Saved state:{" "}
                <strong
                  className={
                    hardDeleteStateReady
                      ? "text-emerald-200"
                      : "text-amber-200"
                  }
                >
                  {project.status}
                  {" / "}
                  {project.published
                    ? "published"
                    : "unpublished"}
                </strong>
              </p>

              <p className="mt-2">
                Deletion
                lifecycle:{" "}
                <strong className="text-white">
                  {
                    project.deletion_status
                  }
                </strong>
              </p>

              {project
                .deletion_requested_at && (
                <p className="mt-2">
                  Deletion
                  requested at:{" "}
                  {
                    project
                      .deletion_requested_at
                  }
                </p>
              )}

              {project
                .deletion_error_code && (
                <p className="mt-2 text-red-200">
                  Last deletion
                  error:{" "}
                  {
                    project
                      .deletion_error_code
                  }
                </p>
              )}
            </div>

            {!hardDeleteStateReady && (
              <p className="mt-4 text-sm text-amber-200">
                Archive and
                unpublish this
                project, then save
                the Workspace
                before permanent
                deletion becomes
                available.
              </p>
            )}

            {dirty && (
              <p className="mt-3 text-sm text-amber-200">
                Save all Workspace
                changes before
                permanently
                deleting this
                project.
              </p>
            )}

            {slugChanged && (
              <p className="mt-3 text-sm text-amber-200">
                The slug field has
                an unapplied
                change. Rename it
                or restore the
                saved slug before
                permanent
                deletion.
              </p>
            )}

            {project
              .deletion_status ===
              "pending" && (
              <p className="mt-3 text-sm text-amber-200">
                A previous
                permanent
                deletion reached
                the pending stage.
                The action below
                will resume and
                reconcile that
                deletion.
              </p>
            )}

            {project
              .deletion_status ===
              "failed" && (
              <p className="mt-3 text-sm text-red-200">
                A previous
                permanent
                deletion failed.
                Reloaded state can
                be retried after
                reviewing the
                recorded error.
              </p>
            )}

            <label className="mt-5 grid max-w-2xl gap-2 text-sm text-gray-300">
              <span>
                Type the current
                slug exactly to
                confirm:
              </span>

              <code className="break-all rounded-md border border-red-300/15 bg-black/30 px-3 py-2 text-red-100">
                {
                  project.slug
                }
              </code>

              <input
                value={
                  deleteConfirmSlug
                }
                onChange={(
                  event,
                ) =>
                  setDeleteConfirmSlug(
                    event.target
                      .value,
                  )
                }
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={
                  false
                }
                disabled={
                  deletingProject ||
                  !hardDeleteStateReady ||
                  dirty ||
                  slugChanged ||
                  saving ||
                  renamingSlug
                }
                className={
                  inputClass
                }
                placeholder={
                  project.slug
                }
              />
            </label>

            {deleteConfirmSlug &&
              !deleteConfirmationMatches && (
                <p className="mt-2 text-xs text-red-200">
                  The confirmation
                  does not exactly
                  match the current
                  project slug.
                </p>
              )}

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  void hardDeleteProject()
                }
                disabled={
                  !hardDeleteReady
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-300/30 bg-red-500/15 px-5 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiTrash2
                  aria-hidden="true"
                />

                {deletingProject
                  ? "Deleting permanently..."
                  : project
                        .deletion_status ===
                      "pending"
                    ? "Resume permanent deletion"
                    : project
                          .deletion_status ===
                        "failed"
                      ? "Retry permanent deletion"
                      : "Permanently delete project"}
              </button>

              <p className="text-xs leading-5 text-gray-500">
                This action cannot
                be undone.
              </p>
            </div>

            <p
              aria-live="polite"
              className="mt-4 min-h-5 text-sm text-red-100"
            >
              {
                deleteStatus
              }
            </p>
          </section>
        </div>
      )}
      {/* Texts and pictures have their own buttons. */}
      {dirty || !["media", "case_study"].includes(tab) ? (
        <div className="sticky bottom-4 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#100b24]/95 p-4 shadow-2xl backdrop-blur">
          <p aria-live="polite" className="text-sm text-cyan-100">
            {dirty
              ? status ||
                (isMissingSomething
                  ? "Something is still missing. See the list under Publishing."
                  : "You have unsaved changes.")
              : project.published
                ? "Everything is saved. The site shows changes in a few seconds."
                : "Everything is saved. The project is not on the site yet."}
          </p>
          <button
            type="button"
            onClick={() => void save()}
            disabled={cannotSave}
            className={mainButtonClass}
          >
            <FiSave aria-hidden="true" />
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
