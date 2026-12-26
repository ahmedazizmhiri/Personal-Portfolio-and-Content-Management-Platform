"use client";

import { useState } from "react";
import { FiPlus, FiSave, FiTrash2 } from "react-icons/fi";

import {
  adminApiError,
  adminFetch,
  messageOf,
  readJsonObject,
  saveOrder,
} from "@/components/admin/admin-api";
import {
  buttonClass,
  dangerClass,
  mainButtonClass,
} from "@/components/admin/admin-buttons";
import {
  type CmsField,
  CmsFieldInput,
  imageMimeTypes,
} from "@/components/admin/cms-field-input";
import { imageAccept } from "@/components/admin/content-sections";
import { MoveButtons } from "@/components/admin/content-list";
import type {
  ProjectWorkspaceMedia,
  ProjectWorkspaceSection,
} from "@/lib/projects/project-workspace-types";

type Draft = Pick<
  ProjectWorkspaceMedia,
  | "project_section_id"
  | "media_url"
  | "alt_text"
  | "media_type"
  | "display_order"
  | "is_visible"
> & { caption: string };

const cardClass = "rounded-xl border border-white/10 bg-white/5 p-5";

const emptyDraft = (order: number): Draft => ({
  project_section_id: null,
  media_url: "",
  alt_text: "",
  caption: "",
  media_type: "image",
  display_order: order,
  is_visible: true,
});

const draftOf = (item: ProjectWorkspaceMedia): Draft => ({
  project_section_id: item.project_section_id,
  media_url: item.media_url,
  alt_text: item.alt_text,
  caption: item.caption ?? "",
  media_type: item.media_type,
  display_order: item.display_order,
  is_visible: item.is_visible,
});

const inOrder = (media: ProjectWorkspaceMedia[]) =>
  [...media].sort(
    (left, right) =>
      left.display_order - right.display_order ||
      left.id.localeCompare(right.id),
  );

const fieldsFor = (
  draft: Draft,
  sections: ProjectWorkspaceSection[],
): CmsField[] => [
  {
    key: "media_type",
    label: "Kind",
    kind: "select",
    required: true,
    options: [
      { label: "Picture", value: "image" },
      { label: "Video", value: "video" },
      { label: "Document", value: "document" },
    ],
  },
  {
    key: "project_section_id",
    label: "Place on the page",
    kind: "select",
    emptyLabel: "At the end of the page",
    options: sections.map(({ id, title }) => ({ label: title, value: id })),
  },
  draft.media_type === "image"
    ? {
        key: "media_url",
        label: "Picture",
        kind: "asset-image",
        bucket: "project-images",
        accept: imageAccept,
        allowedMimeTypes: imageMimeTypes,
        required: true,
      }
    : {
        key: "media_url",
        label: "Address of the file",
        kind: "external-url",
        required: true,
        placeholder: "https://...",
        helpText: "Videos and documents are linked, not uploaded.",
      },
  {
    key: "alt_text",
    label: "What it shows",
    required: true,
    helpText: "For people who cannot see it, and for search engines.",
    example: "The home page of the media library, with photos of 16 hotels",
  },
  { key: "caption", label: "Caption", kind: "textarea" },
  { key: "is_visible", label: "Show on the site", kind: "checkbox" },
];

/** Pictures, videos and documents on the page of a project. */
export function ProjectMediaManager({
  projectId,
  media,
  sections,
  onChange,
}: {
  projectId: string;
  media: ProjectWorkspaceMedia[];
  sections: ProjectWorkspaceSection[];
  onChange: (media: ProjectWorkspaceMedia[]) => void;
}) {
  const items = inOrder(media);
  const places = sections.filter((section) => !section.is_archived);
  const [status, setStatus] = useState("");
  const [added, setAdded] = useState(0);

  /** Returns the stored item, or null after a removal. */
  const send = async (
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown>,
  ) => {
    const response = await adminFetch(
      `/api/admin/projects/${projectId}/media`,
      {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    ).catch(() => {
      throw new Error("The change could not be sent. Please try again.");
    });
    const data = await readJsonObject(response);
    if (!response.ok || data.ok !== true) throw new Error(adminApiError(data));
    return data.row as ProjectWorkspaceMedia | null;
  };

  const move = async (index: number, step: -1 | 1) => {
    const ids = items.map(({ id }) => id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    setStatus("Moving...");
    try {
      const rows = await saveOrder<ProjectWorkspaceMedia>("project_media", ids);
      const moved = new Map(rows.map((row) => [row.id, row]));
      onChange(items.map((item) => moved.get(item.id) ?? item));
      setStatus("Order saved.");
    } catch (error) {
      setStatus(messageOf(error));
    }
  };

  return (
    <div className="mt-5 grid gap-5">
      <section className={cardClass}>
        <h2 className="text-xl font-semibold text-white">
          Pictures and files of the page
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-400">
          Each one stands in a section of the page, or at its end.
        </p>
        <p className="mt-2 text-sm text-cyan-100" aria-live="polite">
          {status}
        </p>
        <MediaForm
          // An empty form for the next picture, once one is added.
          key={`new-${added}`}
          initial={emptyDraft(
            Math.max(-10, ...items.map(({ display_order }) => display_order)) +
              10,
          )}
          sections={places}
          onSave={async (values) => {
            const row = await send("POST", { values });
            if (row) onChange([...items, row]);
            setAdded(added + 1);
            setStatus("Added.");
          }}
        />
      </section>

      {items.map((item, index) => (
        <section
          key={item.id}
          className={cardClass}
          aria-label={item.alt_text}
        >
          <MediaForm
            initial={draftOf(item)}
            sections={places}
            isStored
            onSave={async (values) => {
              const row = await send("PATCH", {
                id: item.id,
                expectedUpdatedAt: item.updated_at,
                values,
              });
              if (!row) return;
              onChange(
                items.map((other) => (other.id === row.id ? row : other)),
              );
            }}
          >
            <MoveButtons
              title={item.alt_text}
              first={index === 0}
              last={index === items.length - 1}
              onMove={(step) => void move(index, step)}
            />
            <button
              type="button"
              className={dangerClass}
              aria-label={`Remove ${item.alt_text}`}
              onClick={async () => {
                const isSure = window.confirm(
                  "Remove it from this project? The file stays in the media library.",
                );
                if (!isSure) return;
                try {
                  await send("DELETE", {
                    id: item.id,
                    expectedUpdatedAt: item.updated_at,
                  });
                  onChange(items.filter(({ id }) => id !== item.id));
                  setStatus("Removed.");
                } catch (error) {
                  setStatus(messageOf(error));
                }
              }}
            >
              <FiTrash2 aria-hidden="true" />
              Remove
            </button>
          </MediaForm>
        </section>
      ))}
    </div>
  );
}

function MediaForm({
  initial,
  sections,
  isStored = false,
  onSave,
  children,
}: React.PropsWithChildren<{
  initial: Draft;
  sections: ProjectWorkspaceSection[];
  isStored?: boolean;
  onSave: (values: Draft) => Promise<void>;
}>) {
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  // The order can change while the form is open.
  const values = { ...draft, display_order: initial.display_order };
  const isChanged = JSON.stringify(values) !== JSON.stringify(initial);

  const change = (key: string, value: unknown) =>
    setDraft((current) => ({
      ...current,
      [key]: key === "project_section_id" ? value || null : value,
      // A picture and a link do not fit into the same field.
      ...(key === "media_type" ? { media_url: "" } : {}),
    }));

  return (
    <form
      className="mt-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setStatus("Saving...");
        try {
          await onSave(values);
          setStatus("Saved.");
        } catch (error) {
          setStatus(messageOf(error, fieldsFor(draft, sections)));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {fieldsFor(draft, sections).map((field) => (
          <CmsFieldInput
            key={`${field.key}-${field.kind}`}
            field={field}
            value={draft[field.key as keyof Draft]}
            request={adminFetch}
            onChange={(value) => change(field.key, value)}
          />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className={isStored ? buttonClass : mainButtonClass}
          disabled={busy || !isChanged}
        >
          {isStored ? (
            <FiSave aria-hidden="true" />
          ) : (
            <FiPlus aria-hidden="true" />
          )}
          {isStored ? "Save" : "Add to the page"}
        </button>
        {children}
        <p className="text-sm text-cyan-100" aria-live="polite">
          {status}
        </p>
      </div>
    </form>
  );
}
