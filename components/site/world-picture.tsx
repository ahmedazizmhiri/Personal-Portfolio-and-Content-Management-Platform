import type { SceneId } from "@/components/flight/route";

const file = (scene: SceneId, width: number) =>
  `/flight/v1/worlds/${scene}-${width}.webp`;

/** A small world cut out of the sky, for lists. The text beside it names it. */
export function WorldPicture({
  scene,
  sizes,
}: {
  scene: SceneId;
  sizes: string;
}) {
  return (
    // Sized files are committed: no image optimisation is needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="world-picture"
      src={file(scene, 480)}
      srcSet={`${file(scene, 160)} 160w, ${file(scene, 480)} 480w, ${file(scene, 960)} 960w`}
      sizes={sizes}
      width={480}
      height={480}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
