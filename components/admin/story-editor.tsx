import { FiEdit2, FiPlus } from "react-icons/fi";

import type { SceneId } from "@/components/flight/route";
import { opening, story as builtIn } from "@/data/story";
import { isSceneId, sceneNames } from "@/lib/scenes";

import {
  buttonClass,
  mainButtonClass,
  noteClass,
  worldRowClass,
} from "./admin-buttons";
import { EntryActions, isShown, SiteLink } from "./content-list";
import type { Row } from "./content-sections";
import { SceneImage } from "./scene-picker";

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const sceneOf = (row: Row): SceneId =>
  isSceneId(row.scene) ? row.scene : "sky";

/** The Earth ends the flight, whatever its place in the list. */
export const inFlightOrder = (rows: Row[]) => {
  const sorted = [...rows].sort(
    (left, right) =>
      Number(left.sort_order ?? 0) - Number(right.sort_order ?? 0),
  );
  const earth = sorted.findLast((row) => row.scene === "world");
  return earth ? [...sorted.filter((row) => row !== earth), earth] : sorted;
};

/** The flight of the home page, as a list of its stops. */
export function StoryEditor({
  rows,
  intro,
  role,
  notesOf,
  onStart,
  onAdd,
  onEditIntro,
  onMove,
  onToggle,
  onEdit,
  onRemove,
}: {
  rows: Row[];
  intro: Row | undefined;
  /** Job title below the name. */
  role: string;
  notesOf: (row: Row) => string[];
  onStart: () => void;
  onAdd: () => void;
  onEditIntro: () => void;
  onMove: (row: Row, step: -1 | 1) => void;
  onToggle: (row: Row) => void;
  onEdit: (row: Row) => void;
  onRemove: (row: Row) => void;
}) {
  const chapters = inFlightOrder(rows);
  const started = chapters.length > 0;
  // The last chapter that can move: the Earth stays where it is.
  const lastMovable =
    chapters.length - (chapters.at(-1)?.scene === "world" ? 2 : 1);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Home story</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
            The chapters of the flight, in the order in which visitors meet
            them. Each one has a world, a title and a short text.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <SiteLink path="/" />
          {started ? (
            <button type="button" className={mainButtonClass} onClick={onAdd}>
              <FiPlus aria-hidden="true" />
              Add a chapter
            </button>
          ) : null}
        </div>
      </div>

      {started ? null : (
        <div className="mt-6 rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-4">
          <p className="text-sm leading-6 text-gray-200">
            The site tells the story below, which came with the design. Copy it
            here once, and you can change every chapter and add new ones.
          </p>
          <button
            type="button"
            className={`mt-3 ${mainButtonClass}`}
            onClick={onStart}
          >
            Copy the story to edit it
          </button>
        </div>
      )}

      <ol className="mt-6 grid gap-3">
        <li className={worldRowClass}>
          <SceneImage scene="takeoff" className="h-16 w-16 xl:h-20 xl:w-20" />
          <div className="min-w-0">
            <h3 className="font-semibold text-white">
              {text(intro?.opening_line) || opening.line}
            </h3>
            <p className="mt-1 text-sm text-gray-400">
              {[role, text(intro?.opening_button) || opening.button]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
          <div className="col-span-2 xl:col-span-1">
            <button
              type="button"
              className={buttonClass}
              aria-label="Edit the start and the last links"
              onClick={onEditIntro}
            >
              <FiEdit2 aria-hidden="true" />
              Edit
            </button>
          </div>
        </li>
        {started
          ? chapters.map((row, index) => (
              <Chapter
                key={String(row.id)}
                scene={sceneOf(row)}
                place={text(row.place)}
                title={text(row.title)}
                body={text(row.body)}
                link={text(row.link_label)}
                notes={[
                  ...(isShown(row) ? [] : ["Not on the site"]),
                  ...notesOf(row),
                ]}
              >
                <EntryActions
                  title={text(row.title)}
                  shown={isShown(row)}
                  first={index === 0 || index > lastMovable}
                  last={index >= lastMovable}
                  onMove={(step) => onMove(row, step)}
                  onToggle={() => onToggle(row)}
                  onEdit={() => onEdit(row)}
                  onRemove={() => onRemove(row)}
                />
              </Chapter>
            ))
          : builtIn.map((chapter) => (
              <Chapter
                key={chapter.scene}
                scene={chapter.scene}
                place={chapter.place}
                title={chapter.title}
                body={chapter.text}
                link={chapter.linkLabel}
              />
            ))}
      </ol>
      <p className="mt-4 text-sm leading-6 text-gray-400">
        The day goes by along the flight, from sunset to night. The Earth is
        always the last stop, at sunrise.
      </p>
    </div>
  );
}

function Chapter({
  scene,
  place,
  title,
  body,
  link,
  notes = [],
  children,
}: {
  scene: SceneId;
  place: string;
  title: string;
  body: string;
  link: string;
  notes?: string[];
  children?: React.ReactNode;
}) {
  return (
    <li className={worldRowClass}>
      <SceneImage scene={scene} className="h-16 w-16 xl:h-20 xl:w-20" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-white">{title}</h3>
          {notes.map((note) => (
            <span key={note} className={noteClass}>
              {note}
            </span>
          ))}
        </div>
        <p className="mt-1 text-sm leading-6 text-gray-300">{body}</p>
        <p className="mt-1 text-xs leading-5 text-gray-400">
          {[place, sceneNames[scene], link && `Link: ${link}`]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>
      {children ? (
        <div className="col-span-2 xl:col-span-1">{children}</div>
      ) : null}
    </li>
  );
}
