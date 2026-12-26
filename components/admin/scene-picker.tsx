import type { SceneId } from "@/components/flight/route";
import { sceneNames } from "@/lib/scenes";

/** A small picture of a 3D world. The text beside it names it. */
export function SceneImage({
  scene,
  className,
}: {
  scene: SceneId;
  className?: string;
}) {
  return (
    // Sized files are committed: no image optimisation is needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flight/v1/worlds/${scene}-160.webp`}
      width={160}
      height={160}
      alt=""
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

/** Choosing a 3D world by its picture. */
export function ScenePicker({
  name,
  label,
  help,
  value,
  scenes,
  automatic,
  onChange,
}: {
  name: string;
  label: string;
  help?: string;
  value: string;
  scenes: readonly SceneId[];
  /** What the site shows as long as nothing is chosen. */
  automatic?: SceneId;
  onChange: (scene: SceneId | "") => void;
}) {
  const options: { value: SceneId | ""; scene: SceneId; text: string }[] = [
    ...(automatic
      ? [
          {
            value: "" as const,
            scene: automatic,
            text: `Chosen by the site: ${sceneNames[automatic]}`,
          },
        ]
      : []),
    ...scenes.map((scene) => ({
      value: scene,
      scene,
      text: sceneNames[scene],
    })),
  ];

  return (
    <fieldset className="grid gap-3 md:col-span-2">
      <legend className="text-sm text-gray-300">{label}</legend>
      {help ? <p className="text-xs leading-5 text-gray-400">{help}</p> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
        {options.map((option) => (
          <label
            key={option.value || "automatic"}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-white/10 bg-[#151030] p-3 text-center text-sm text-gray-200 transition hover:border-white/30 has-[:checked]:border-cyan-300 has-[:checked]:bg-cyan-300/10 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan-300"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <SceneImage scene={option.scene} className="h-24 w-24" />
            {option.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
