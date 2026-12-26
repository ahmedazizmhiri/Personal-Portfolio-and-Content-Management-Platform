import type { SceneId } from "@/components/flight/route";
import { sceneDescriptions } from "@/lib/scenes";

const file = (scene: SceneId, shape: "wide" | "tall", width: number) =>
  `/flight/v1/stills/${scene}-${shape}-${width}.webp`;

/**
 * Picture of a scene. It shows straight away, and stays where the 3D view
 * cannot run or is not wanted.
 */
export function Still({
  scene,
  described = false,
  priority = false,
}: {
  scene: SceneId;
  /** Gives the picture a text of its own, for people who cannot see it. */
  described?: boolean;
  priority?: boolean;
}) {
  return (
    <picture className="still">
      <source
        media="(max-aspect-ratio: 9/10)"
        srcSet={`${file(scene, "tall", 720)} 720w, ${file(scene, "tall", 1080)} 1080w`}
        // Phones have very fine screens. Two thirds of their pixels are enough.
        sizes="67vw"
        width={1080}
        height={1920}
      />
      {scene === "takeoff" ? (
        // The name must not lose its first and last letters on squarer screens.
        <source
          media="(max-aspect-ratio: 3/2)"
          srcSet="/flight/v1/stills/takeoff-square-1280.webp"
          width={1280}
          height={960}
        />
      ) : null}
      {/* Sized files are committed: no image optimisation is needed. */}
      <img
        src={file(scene, "wide", 1280)}
        srcSet={`${file(scene, "wide", 1280)} 1280w, ${file(scene, "wide", 1920)} 1920w`}
        sizes="100vw"
        width={1920}
        height={1080}
        alt={described ? sceneDescriptions[scene] : ""}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}
