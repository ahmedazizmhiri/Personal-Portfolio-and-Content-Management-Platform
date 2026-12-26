"use client";

import { useState } from "react";
import { FiPlus, FiSave, FiTrash2 } from "react-icons/fi";

import {
  adminFetch,
  deleteEntry,
  messageOf,
  saveEntry,
  saveOrder,
} from "@/components/admin/admin-api";
import {
  buttonClass,
  dangerClass,
  mainButtonClass,
  noteClass,
} from "@/components/admin/admin-buttons";
import {
  type CmsField,
  CmsFieldInput,
} from "@/components/admin/cms-field-input";
import { MoveButtons } from "@/components/admin/content-list";
import type {
  ProjectWorkspaceSection,
  ProjectWorkspaceSectionItem,
} from "@/lib/projects/project-workspace-types";

type Draft = Record<string, unknown>;

const NEW = "new";

const cardClass = "rounded-xl border border-white/10 bg-white/5 p-5";

const visible: CmsField = {
  key: "is_visible",
  label: "Show on the site",
  kind: "checkbox",
};

const sectionFields: CmsField[] = [
  { key: "title", label: "Title", required: true, example: "What I built" },
  {
    key: "section_type",
    label: "Kind",
    kind: "select",
    required: true,
    options: [
      { label: "Text", value: "rich_text" },
      { label: "Pictures only", value: "media_gallery" },
    ],
  },
  {
    key: "body",
    label: "Text",
    kind: "textarea",
    helpText: "A new line starts a new paragraph.",
  },
  { key: "bullets", label: "Points", kind: "list" },
  visible,
];

const factFields: CmsField[] = [
  { key: "label", label: "Name", example: "Hotels" },
  { key: "value", label: "Figure or fact", example: "40" },
  { key: "description", label: "Text", kind: "textarea" },
  visible,
];

const draftOf = (fields: CmsField[], row: object): Draft =>
  Object.fromEntries(
    fields.map(({ key, kind }) => [
      key,
      (row as Draft)[key] ?? (kind === "list" ? [] : ""),
    ]),
  );

const emptySection: Draft = {
  title: "",
  section_type: "rich_text",
  body: "",
  bullets: [],
  is_visible: true,
};
const emptyFact: Draft = {
  label: "",
  value: "",
  description: "",
  is_visible: true,
};

const isSame = (left: Draft, right: Draft) =>
  JSON.stringify(left) === JSON.stringify(right);

/** Puts an entry in the place of its earlier version, or at the end. */
const withEntry = <Entry extends { id: string }>(
  entries: Entry[],
  entry: Entry,
) =>
  entries.some(({ id }) => id === entry.id)
    ? entries.map((other) => (other.id === entry.id ? entry : other))
    : [...entries, entry];

const swapped = (ids: string[], index: number, step: -1 | 1) => {
  const next = [...ids];
  [next[index], next[index + step]] = [next[index + step], next[index]];
  return next;
};

/** The texts of a project page: its sections, in their order, and their facts. */
export function ProjectCaseStudyEditor({
  projectId,
  sections,
  onChange,
}: {
  projectId: string;
  sections: ProjectWorkspaceSection[];
  onChange: (sections: ProjectWorkspaceSection[]) => void;
}) {
  const active = sections.filter((section) => !section.is_archived);
  const archived = sections.filter((section) => section.is_archived);
  const [selectedId, setSelectedId] = useState(active[0]?.id ?? NEW);
  const [draft, setDraft] = useState<Draft>(() =>
    active[0] ? draftOf(sectionFields, active[0]) : emptySection,
  );
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = sections.find(({ id }) => id === selectedId);
  const saved = selected ? draftOf(sectionFields, selected) : emptySection;
  const isChanged = !isSame(draft, saved);

  const change = async (message: string, task: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setStatus(message);
    try {
      setStatus(await task());
    } catch (error) {
      setStatus(messageOf(error, sectionFields));
    } finally {
      setBusy(false);
    }
  };

  const open = (section: ProjectWorkspaceSection | null) => {
    if (
      isChanged &&
      !window.confirm("Leave this section without saving your changes?")
    ) {
      return;
    }
    setSelectedId(section?.id ?? NEW);
    setDraft(section ? draftOf(sectionFields, section) : emptySection);
    setStatus("");
  };

  /** The answer of the server does not hold the facts of a section. */
  const keep = (
    row: ProjectWorkspaceSection,
    before: ProjectWorkspaceSection | undefined,
  ): ProjectWorkspaceSection => ({
    ...row,
    items: before?.items ?? [],
    definition: before?.definition ?? null,
  });

  const save = () =>
    change("Saving...", async () => {
      const row = await saveEntry<ProjectWorkspaceSection>(
        "project_sections",
        {
          ...(selected ? { id: selected.id } : {}),
          ...draft,
          project_id: projectId,
          layout_variant: "default",
          sort_order:
            selected?.sort_order ??
            Math.max(-10, ...active.map(({ sort_order }) => sort_order)) + 10,
          is_archived: false,
        },
        selected?.updated_at,
      );
      const next = keep(row, selected);
      onChange(withEntry(sections, next));
      setSelectedId(next.id);
      setDraft(draftOf(sectionFields, next));
      return next.is_visible
        ? "Saved. It is on the page of the project once the project is online."
        : "Saved. It is hidden.";
    });

  const archive = (section: ProjectWorkspaceSection) =>
    change("Archiving...", async () => {
      const { row } = await deleteEntry("project_sections", section);
      const next = keep(row as ProjectWorkspaceSection, section);
      onChange(withEntry(sections, next));
      const other = active.find(({ id }) => id !== section.id);
      setSelectedId(other?.id ?? NEW);
      setDraft(other ? draftOf(sectionFields, other) : emptySection);
      return "Archived. You can bring it back below the list.";
    });

  const restore = (section: ProjectWorkspaceSection) =>
    change("Bringing it back...", async () => {
      const row = await saveEntry<ProjectWorkspaceSection>(
        "project_sections",
        {
          id: section.id,
          ...draftOf(sectionFields, section),
          project_id: projectId,
          layout_variant: section.layout_variant || "default",
          sort_order: section.sort_order,
          is_visible: false,
          is_archived: false,
        },
        section.updated_at,
      );
      onChange(withEntry(sections, keep(row, section)));
      return "It is back in the list, still hidden.";
    });

  const move = (index: number, step: -1 | 1) =>
    change("Moving...", async () => {
      const ids = swapped(
        active.map(({ id }) => id),
        index,
        step,
      );
      const rows = await saveOrder<ProjectWorkspaceSection>(
        "project_sections",
        ids,
      );
      const moved = new Map(rows.map((row) => [row.id, row]));
      onChange(
        sections
          .map((section) => {
            const row = moved.get(section.id);
            return row ? keep(row, section) : section;
          })
          .sort((left, right) => left.sort_order - right.sort_order),
      );
      return "Order saved.";
    });

  return (
    <div className="mt-5 grid gap-5 xl:grid-cols-[21rem_minmax(0,1fr)]">
      <aside className={`${cardClass} h-fit`}>
        <h2 className="text-lg font-semibold text-white">
          Sections of the page
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-400">
          Visitors read them from top to bottom. A project needs at least one
          to go online.
        </p>
        <ol className="mt-5 grid gap-2">
          {active.map((section, index) => (
            <li
              key={section.id}
              className={`rounded-lg border p-3 ${
                section.id === selectedId
                  ? "border-cyan-300/40 bg-cyan-300/10"
                  : "border-white/10 bg-black/10"
              }`}
            >
              <button
                type="button"
                className="flex w-full flex-wrap items-center gap-2 text-left text-sm font-medium text-white"
                aria-current={section.id === selectedId || undefined}
                onClick={() => open(section)}
              >
                {section.title}
                {section.is_visible ? null : (
                  <span className={noteClass}>Hidden</span>
                )}
              </button>
              <div className="mt-2 flex gap-2">
                <MoveButtons
                  title={section.title}
                  first={busy || index === 0}
                  last={busy || index === active.length - 1}
                  onMove={(step) => void move(index, step)}
                />
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={`mt-4 w-full ${buttonClass}`}
          onClick={() => open(null)}
        >
          <FiPlus aria-hidden="true" />
          Add a section
        </button>
        {archived.length > 0 ? (
          <details className="mt-5 border-t border-white/10 pt-4 text-sm text-gray-300">
            <summary className="cursor-pointer">
              Archived ({archived.length})
            </summary>
            <ul className="mt-3 grid gap-2">
              {archived.map((section) => (
                <li
                  key={section.id}
                  className="flex items-center justify-between gap-3"
                >
                  {section.title}
                  <button
                    type="button"
                    className={buttonClass}
                    aria-label={`Bring back ${section.title}`}
                    onClick={() => void restore(section)}
                  >
                    Bring back
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </aside>

      <div className="grid min-w-0 content-start gap-5">
        <form
          className={cardClass}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <h2 className="text-2xl font-semibold text-white">
            {selected ? selected.title : "New section"}
          </h2>
          {selected?.definition?.description ? (
            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-400">
              {selected.definition.description}
            </p>
          ) : null}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {sectionFields.map((field) => (
              <CmsFieldInput
                key={field.key}
                field={field}
                value={draft[field.key]}
                request={adminFetch}
                onChange={(value) =>
                  setDraft((current) => ({ ...current, [field.key]: value }))
                }
              />
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className={mainButtonClass}
              disabled={busy || !isChanged}
            >
              <FiSave aria-hidden="true" />
              Save section
            </button>
            {selected && !selected.definition?.is_required ? (
              <button
                type="button"
                className={dangerClass}
                disabled={busy}
                onClick={() => void archive(selected)}
              >
                <FiTrash2 aria-hidden="true" />
                Archive
              </button>
            ) : null}
            <p className="text-sm text-cyan-100" aria-live="polite">
              {status}
            </p>
          </div>
        </form>

        {selected ? (
          <Facts
            key={selected.id}
            section={selected}
            onChange={(items) =>
              onChange(withEntry(sections, { ...selected, items }))
            }
          />
        ) : null}
      </div>
    </div>
  );
}

/** Short facts below the text of a section, such as "Hotels: 40". */
function Facts({
  section,
  onChange,
}: {
  section: ProjectWorkspaceSection;
  onChange: (items: ProjectWorkspaceSectionItem[]) => void;
}) {
  const { items } = section;
  const [status, setStatus] = useState("");
  const [added, setAdded] = useState(0);

  const move = async (index: number, step: -1 | 1) => {
    setStatus("Moving...");
    try {
      const rows = await saveOrder<ProjectWorkspaceSectionItem>(
        "project_section_items",
        swapped(
          items.map(({ id }) => id),
          index,
          step,
        ),
      );
      onChange(
        [...rows.reduce(withEntry, items)].sort(
          (left, right) => left.display_order - right.display_order,
        ),
      );
      setStatus("Order saved.");
    } catch (error) {
      setStatus(messageOf(error));
    }
  };

  return (
    <section className={cardClass}>
      <h3 className="text-xl font-semibold text-white">Facts</h3>
      <p className="mt-2 text-sm leading-6 text-gray-400">
        Figures and short facts below the text of this section.
      </p>
      <p className="mt-2 text-sm text-cyan-100" aria-live="polite">
        {status}
      </p>
      <div className="mt-4 grid gap-4">
        {items.map((item, index) => (
          <FactForm
            key={item.id}
            sectionId={section.id}
            item={item}
            order={item.display_order}
            onSaved={(saved) => onChange(withEntry(items, saved))}
            onDeleted={() => {
              onChange(items.filter(({ id }) => id !== item.id));
              setStatus("Deleted.");
            }}
          >
            <MoveButtons
              title={item.label || item.value || "this fact"}
              first={index === 0}
              last={index === items.length - 1}
              onMove={(step) => void move(index, step)}
            />
          </FactForm>
        ))}
        <FactForm
          // A new form for the next fact, once one is added.
          key={`${NEW}-${added}`}
          sectionId={section.id}
          order={
            Math.max(-10, ...items.map(({ display_order }) => display_order)) +
            10
          }
          onSaved={(saved) => {
            onChange([...items, saved]);
            setAdded(added + 1);
            setStatus("Added.");
          }}
        />
      </div>
    </section>
  );
}

function FactForm({
  sectionId,
  item,
  order,
  onSaved,
  onDeleted,
  children,
}: React.PropsWithChildren<{
  sectionId: string;
  /** Without it, the form adds a new fact. */
  item?: ProjectWorkspaceSectionItem;
  order: number;
  onSaved: (item: ProjectWorkspaceSectionItem) => void;
  onDeleted?: () => void;
}>) {
  const saved = item ? draftOf(factFields, item) : emptyFact;
  const [draft, setDraft] = useState<Draft>(saved);
  const [status, setStatus] = useState("");
  const isEmpty = !draft.label && !draft.value && !draft.description;

  const save = async () => {
    setStatus("Saving...");
    try {
      const row = await saveEntry<ProjectWorkspaceSectionItem>(
        "project_section_items",
        {
          ...(item ? { id: item.id } : {}),
          ...draft,
          project_section_id: sectionId,
          display_order: order,
        },
        item?.updated_at,
      );
      setStatus("Saved.");
      onSaved(row);
    } catch (error) {
      setStatus(messageOf(error, factFields));
    }
  };

  const remove = async () => {
    if (!item || !window.confirm("Delete this fact for good?")) return;
    setStatus("Deleting...");
    try {
      await deleteEntry("project_section_items", item);
      onDeleted?.();
    } catch (error) {
      setStatus(messageOf(error));
    }
  };

  return (
    <form
      className={`rounded-lg border p-4 ${
        item ? "border-white/10 bg-black/10" : "border-cyan-300/15 bg-cyan-300/5"
      }`}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {item ? null : (
        <h4 className="mb-4 font-semibold text-white">Add a fact</h4>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {factFields.map((field) => (
          <CmsFieldInput
            key={field.key}
            field={field}
            value={draft[field.key]}
            request={adminFetch}
            onChange={(value) =>
              setDraft((current) => ({ ...current, [field.key]: value }))
            }
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className={buttonClass}
          disabled={isEmpty || (Boolean(item) && isSame(draft, saved))}
        >
          {item ? (
            <FiSave aria-hidden="true" />
          ) : (
            <FiPlus aria-hidden="true" />
          )}
          {item ? "Save" : "Add"}
        </button>
        {children}
        {item ? (
          <button
            type="button"
            className={dangerClass}
            aria-label={`Delete ${item.label || item.value || "this fact"}`}
            onClick={() => void remove()}
          >
            <FiTrash2 aria-hidden="true" />
          </button>
        ) : null}
        <p className="text-sm text-cyan-100" aria-live="polite">
          {status}
        </p>
      </div>
    </form>
  );
}
