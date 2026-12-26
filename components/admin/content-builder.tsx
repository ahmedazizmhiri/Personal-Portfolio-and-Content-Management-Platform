import Link from "next/link";
import { useMemo, useState } from "react";
import { FiEdit2, FiPlus } from "react-icons/fi";

import {
  cmsBlockRegistry,
  normalizeCmsBlockType,
} from "@/lib/cms-block-registry";
import { getProjectCompleteness } from "@/lib/content-completeness";
import { isSceneId, sceneForProject } from "@/lib/scenes";

import {
  buttonClass,
  mainButtonClass,
  noteClass,
  worldRowClass,
} from "./admin-buttons";
import { MoveButtons, SiteLink } from "./content-list";
import { SceneImage } from "./scene-picker";

type Row = Record<string, unknown>;

export type BuilderTable =
  | "pages"
  | "page_sections"
  | "page_section_items"
  | "projects"
  | "project_sections"
  | "project_section_items"
  | "project_media";

type BuilderCallbacks = {
  records: Record<string, Row[]>;
  status: string;
  onEdit: (table: BuilderTable, id: string) => void;
  onAdd: (table: BuilderTable, defaults: Row) => void;
  onDuplicate: (table: BuilderTable, id: string) => void;
  onMove: (
    table: BuilderTable,
    id: string,
    direction: "up" | "down",
  ) => void;
  onToggle: (table: BuilderTable, id: string) => void;
  onArchive: (table: BuilderTable, id: string) => void;
  /** Puts the projects in a new order, by their ids. */
  onReorder: (ids: string[]) => void;
};

const rowId = (row: Row) => String(row.id ?? "");
const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";
const number = (value: unknown) =>
  Number.isFinite(Number(value)) ? Number(value) : 0;

function BuilderSelect({
  label,
  rows,
  value,
  onChange,
  getLabel,
}: {
  label: string;
  rows: Row[];
  value: string;
  onChange: (value: string) => void;
  getLabel: (row: Row) => string;
}) {
  return (
    <label className="grid gap-2 text-sm text-gray-300">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-lg border border-white/10 bg-[#151030] px-3 py-2.5 text-white outline-none focus:border-cyan-300/60"
      >
        {rows.map((row) => (
          <option key={rowId(row)} value={rowId(row)}>
            {getLabel(row)}
          </option>
        ))}
      </select>
    </label>
  );
}

function PublicationChecklist({
  blockers,
  warnings,
}: {
  blockers: string[];
  warnings: string[];
}) {
  return (
    <section
      aria-labelledby="builder-publication-checklist"
      className={`rounded-lg border p-4 ${
        blockers.length
          ? "border-amber-300/20 bg-amber-500/10"
          : "border-emerald-300/20 bg-emerald-500/10"
      }`}
    >
      <h3
        id="builder-publication-checklist"
        className="font-semibold text-white"
      >
        Publication checklist
      </h3>
      <p className="mt-1 text-sm text-gray-300">
        {blockers.length
          ? "Resolve the blockers before publishing."
          : "No publication blockers detected."}
      </p>
      {blockers.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-100">
          {blockers.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {warnings.length > 0 && (
        <>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-300">
            Warnings
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-300">
            {warnings.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function OrderedBlockActions({
  table,
  id,
  index,
  count,
  visible,
  callbacks,
}: {
  table: "page_sections" | "project_sections";
  id: string;
  index: number;
  count: number;
  visible: boolean;
  callbacks: Pick<
    BuilderCallbacks,
    "onEdit" | "onDuplicate" | "onMove" | "onToggle" | "onArchive"
  >;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={buttonClass}
        onClick={() => callbacks.onEdit(table, id)}
      >
        Edit
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => callbacks.onDuplicate(table, id)}
      >
        Duplicate
      </button>
      <button
        type="button"
        className={buttonClass}
        disabled={index === 0}
        onClick={() => callbacks.onMove(table, id, "up")}
      >
        Move up
      </button>
      <button
        type="button"
        className={buttonClass}
        disabled={index === count - 1}
        onClick={() => callbacks.onMove(table, id, "down")}
      >
        Move down
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => callbacks.onToggle(table, id)}
      >
        {visible ? "Hide" : "Show"}
      </button>
      <button
        type="button"
        className={`${buttonClass} border-red-300/20 bg-red-500/10 text-red-100 hover:bg-red-500/20`}
        onClick={() => callbacks.onArchive(table, id)}
      >
        Archive
      </button>
    </div>
  );
}

function SupportingItemActions({
  table,
  id,
  visible,
  callbacks,
}: {
  table:
    | "page_section_items"
    | "project_section_items"
    | "project_media";
  id: string;
  visible: boolean;
  callbacks: Pick<BuilderCallbacks, "onEdit" | "onToggle" | "onArchive">;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={buttonClass}
        onClick={() => callbacks.onEdit(table, id)}
      >
        Edit
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={() => callbacks.onToggle(table, id)}
      >
        {visible ? "Hide" : "Show"}
      </button>
      <button
        type="button"
        className={`${buttonClass} border-red-300/20 bg-red-500/10 text-red-100 hover:bg-red-500/20`}
        onClick={() => callbacks.onArchive(table, id)}
      >
        Remove
      </button>
    </div>
  );
}

export function PageBuilder(callbacks: Omit<BuilderCallbacks, "onReorder">) {
  const pages = useMemo(
    () =>
      [...(callbacks.records.pages ?? [])].sort(
        (left, right) =>
          number(left.navigation_order) - number(right.navigation_order) ||
          text(left.title).localeCompare(text(right.title)),
      ),
    [callbacks.records.pages],
  );
  const [selectedId, setSelectedId] = useState(() => rowId(pages[0] ?? {}));
  const activeSelectedId = pages.some(
    (page) => rowId(page) === selectedId,
  )
    ? selectedId
    : rowId(pages[0] ?? {});

  const page = pages.find(
    (candidate) => rowId(candidate) === activeSelectedId,
  );
  const blocks = [...(callbacks.records.page_sections ?? [])]
    .filter(
      (section) =>
        String(section.page_id ?? "") === activeSelectedId &&
        section.is_archived !== true,
    )
    .sort(
      (left, right) =>
        number(left.display_order) - number(right.display_order),
    );
  const visibleBlocks = blocks.filter((block) => block.is_visible !== false);
  const blockers = [
    !text(page?.title) ? "Add a public page title." : "",
    page?.is_published === true && visibleBlocks.length === 0
      ? "Add at least one visible block to this published page."
      : "",
  ].filter(Boolean);
  const warnings = [
    !text(page?.seo_title) ? "Add a concise SEO title." : "",
    !text(page?.seo_description) ? "Add a useful search description." : "",
    page?.show_in_navigation === true && !text(page?.navigation_label)
      ? "Add a short navigation label."
      : "",
    page?.is_published !== true ? "This page is currently unpublished." : "",
  ].filter(Boolean);

  if (!page) {
    return (
      <div>
        <h2 className="text-2xl font-bold text-white">Page Builder</h2>
        <p className="mt-3 text-sm text-gray-400">
          No canonical pages are available. Apply the approved migrations before
          editing page layouts.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Page Builder</h2>
          <p className="mt-2 max-w-2xl text-sm text-gray-400">
            Choose a page by name, review its settings, then arrange controlled
            content blocks. Canonical routes and stable keys remain protected.
          </p>
        </div>
        <BuilderSelect
          label="Page"
          rows={pages}
          value={activeSelectedId}
          onChange={setSelectedId}
          getLabel={(row) => text(row.title) || text(row.page_key)}
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="rounded-lg border border-white/10 bg-white/5 p-4">
          <h3 className="font-semibold text-white">Page settings</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-gray-400">Title</dt>
              <dd className="text-gray-200">{text(page.title) || "Not set"}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Canonical path</dt>
              <dd className="font-mono text-gray-200">
                {text(page.slug) || "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-gray-400">Publication</dt>
              <dd className="text-gray-200">
                {page.is_published === true ? "Published" : "Draft"}
              </dd>
            </div>
          </dl>
        </section>
        <section className="rounded-lg border border-white/10 bg-white/5 p-4">
          <h3 className="font-semibold text-white">SEO & social preview</h3>
          <p className="mt-3 text-sm font-medium text-cyan-100">
            {text(page.seo_title) || "SEO title not set"}
          </p>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-400">
            {text(page.seo_description) || "Search description not set."}
          </p>
          <p className="mt-3 text-xs text-gray-400">
            {text(page.open_graph_image)
              ? "Shared links show your own picture"
              : "Shared links show the site's 3D picture"}
          </p>
        </section>
        <section className="rounded-lg border border-white/10 bg-white/5 p-4">
          <h3 className="font-semibold text-white">Navigation</h3>
          <dl className="mt-3 space-y-2 text-sm text-gray-300">
            <div className="flex justify-between gap-4">
              <dt>Label</dt>
              <dd>{text(page.navigation_label) || text(page.title)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Order</dt>
              <dd>{number(page.navigation_order)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Primary navigation</dt>
              <dd>{page.show_in_navigation === true ? "Shown" : "Hidden"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Footer</dt>
              <dd>{page.show_in_footer === true ? "Shown" : "Hidden"}</dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          className={buttonClass}
          onClick={() => callbacks.onEdit("pages", activeSelectedId)}
        >
          Edit page settings
        </button>
        <button
          type="button"
          className="button-primary inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white"
          onClick={() =>
            callbacks.onAdd("page_sections", {
              page_id: activeSelectedId,
              section_key: `block-${Date.now().toString(36)}`,
              section_type: "rich_text",
              layout_variant: "default",
              display_order: (blocks.at(-1)
                ? number(blocks.at(-1)?.display_order) + 10
                : 0),
              is_visible: true,
              is_archived: false,
            })
          }
        >
          Add block
        </button>
        <Link
          href={text(page.slug) || "/"}
          target="_blank"
          className={buttonClass}
        >
          Preview published page
        </Link>
      </div>

      <div className="mt-6">
        <PublicationChecklist blockers={blockers} warnings={warnings} />
      </div>

      <section className="mt-8" aria-labelledby="ordered-page-blocks">
        <h3 id="ordered-page-blocks" className="text-xl font-semibold text-white">
          Ordered blocks
        </h3>
        <div className="mt-4 grid gap-4">
          {blocks.map((block, index) => {
            const blockType = normalizeCmsBlockType(block.section_type);
            const definition = cmsBlockRegistry[blockType];
            const items = [...(callbacks.records.page_section_items ?? [])]
              .filter(
                (item) =>
                  String(item.page_section_id ?? "") === rowId(block),
              )
              .sort(
                (left, right) =>
                  number(left.display_order) - number(right.display_order),
              );
            return (
              <article
                key={rowId(block)}
                className="rounded-lg border border-white/10 bg-white/5 p-4"
              >
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-300/10 px-2 py-1 text-xs text-cyan-100">
                        {index + 1}
                      </span>
                      <h4 className="font-semibold text-white">
                        {text(block.title) || definition.label}
                      </h4>
                      <span className="text-xs text-gray-400">
                        {definition.label}
                      </span>
                      {block.is_visible === false && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-1 text-xs text-amber-100">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-400">
                      {definition.description}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-gray-400">
                      Example: {definition.example}
                    </p>
                  </div>
                  <OrderedBlockActions
                    table="page_sections"
                    id={rowId(block)}
                    index={index}
                    count={blocks.length}
                    visible={block.is_visible !== false}
                    callbacks={callbacks}
                  />
                </div>
                {definition.usesItems && (
                  <section
                    aria-label={`${text(block.title) || definition.label} supporting items`}
                    className="mt-4 border-t border-white/10 pt-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h5 className="font-medium text-white">
                          Supporting cards, facts & media
                        </h5>
                        <p className="mt-1 text-xs text-gray-400">
                          Manage the repeatable content used by this block.
                        </p>
                      </div>
                      <button
                        type="button"
                        className={buttonClass}
                        onClick={() =>
                          callbacks.onAdd("page_section_items", {
                            page_section_id: rowId(block),
                            display_order: items.at(-1)
                              ? number(items.at(-1)?.display_order) + 10
                              : 0,
                            is_visible: true,
                          })
                        }
                      >
                        Add supporting item
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3">
                      {items.map((item, itemIndex) => (
                        <div
                          key={rowId(item)}
                          className="flex flex-col gap-3 rounded-lg border border-white/10 bg-black/10 p-3 lg:flex-row lg:items-center lg:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-100">
                              {text(item.title)
                                || text(item.subtitle)
                                || text(item.media_alt)
                                || text(item.link_label)
                                || `Supporting item ${itemIndex + 1}`}
                            </p>
                            {text(item.description) && (
                              <p className="mt-1 line-clamp-2 text-xs text-gray-400">
                                {text(item.description)}
                              </p>
                            )}
                          </div>
                          <SupportingItemActions
                            table="page_section_items"
                            id={rowId(item)}
                            visible={item.is_visible !== false}
                            callbacks={callbacks}
                          />
                        </div>
                      ))}
                      {items.length === 0 && (
                        <p className="text-sm text-gray-400">
                          No supporting items yet.
                        </p>
                      )}
                    </div>
                  </section>
                )}
              </article>
            );
          })}
          {blocks.length === 0 && (
            <p className="rounded-lg border border-dashed border-white/10 p-6 text-center text-sm text-gray-400">
              No blocks yet. Add the first controlled block.
            </p>
          )}
        </div>
      </section>
      <p className="mt-5 text-sm text-cyan-100" aria-live="polite">
        {callbacks.status}
      </p>
    </div>
  );
}

/** Case-study sections of a project, with what stands inside them. */
const sectionsOf = (project: Row, records: Record<string, Row[]>) => {
  const inside = (table: string, section: Row) =>
    (records[table] ?? []).filter(
      (row) =>
        row.project_section_id === section.id && row.is_visible !== false,
    );
  return (records.project_sections ?? [])
    .filter((section) => section.project_id === project.id)
    .map((section) => ({
      ...section,
      items: inside("project_section_items", section),
      media:
        section.section_type === "media_gallery"
          ? inside("project_media", section)
          : [],
    }));
};

/** All projects with their worlds, in the order of the Projects page. */
export function ProjectBuilder({
  records,
  status,
  onAdd,
  onReorder,
}: Pick<BuilderCallbacks, "records" | "status" | "onAdd" | "onReorder">) {
  const isArchived = (row: Row) => row.status === "archived";
  const projects = [...(records.projects ?? [])].sort(
    (left, right) =>
      Number(isArchived(left)) - Number(isArchived(right)) ||
      number(left.projects_page_order) - number(right.projects_page_order) ||
      text(left.title).localeCompare(text(right.title)),
  );
  const listed = projects.filter((row) => !isArchived(row));
  const move = (index: number, step: -1 | 1) => {
    const ids = listed.map(rowId);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    onReorder(ids);
  };

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Project Hub</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
            Every project with its 3D world, in the order of the Projects page.
            Edit opens its texts, links, pictures and publication.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <SiteLink path="/projects" />
          <button
            type="button"
            className={mainButtonClass}
            onClick={() => onAdd("projects", {})}
          >
            <FiPlus aria-hidden="true" />
            Add a project
          </button>
        </div>
      </div>
      <p className="mt-4 text-sm text-cyan-100" aria-live="polite">
        {status}
      </p>

      {projects.length === 0 ? (
        <p className="mt-6 text-sm text-gray-400">There is no project yet.</p>
      ) : null}
      <ol className="mt-4 grid gap-3">
        {projects.map((row, index) => {
          const title = text(row.title) || text(row.slug);
          const isPublic = row.published === true && row.status === "published";
          const missing =
            isPublic || isArchived(row)
              ? []
              : getProjectCompleteness(
                  { ...row, status: "published", published: true },
                  sectionsOf(row, records),
                ).blockingIssues;
          return (
            <li
              key={rowId(row)}
              className={worldRowClass}
            >
              <SceneImage
                scene={sceneForProject({
                  slug: text(row.slug),
                  scene: isSceneId(row.scene) ? row.scene : undefined,
                })}
                className="h-16 w-16 xl:h-20 xl:w-20"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-white">{title}</h3>
                  {isPublic ? null : (
                    <span className={noteClass}>
                      {isArchived(row) ? "Archived" : "Not on the site"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-400">{text(row.type)}</p>
                {missing.length > 0 ? (
                  <ul
                    aria-label="Still missing"
                    className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-100"
                  >
                    {missing.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div className="col-span-2 flex flex-wrap gap-2 xl:col-span-1">
                {isArchived(row) ? null : (
                  <MoveButtons
                    title={title}
                    first={index === 0}
                    last={index === listed.length - 1}
                    onMove={(step) => move(index, step)}
                  />
                )}
                <Link
                  href={`/admin/projects/${rowId(row)}`}
                  className={buttonClass}
                  aria-label={`Edit ${title}`}
                >
                  <FiEdit2 aria-hidden="true" />
                  Edit
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
