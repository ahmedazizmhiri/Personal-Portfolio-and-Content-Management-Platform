import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from "three";

export type WorldMeta = {
  lo: [number, number, number];
  size: number;
  R: number;
  vertices: number;
  indices: number;
  gi: number;
  lamp: number;
  /** Distance from the centre to the shore, by direction. */
  coast: number[];
};

export type Model = { geometry: BufferGeometry; meta: WorldMeta };

/** Reads a packed model: byte planes of differences, compressed with gzip. */
export async function loadModel(
  url: string,
  signal?: AbortSignal,
): Promise<Model> {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error(`Could not load ${url}`);
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const head = new DataView(bytes.buffer).getUint32(0, true);
  const meta = JSON.parse(
    new TextDecoder().decode(bytes.subarray(4, 4 + head)),
  ) as WorldMeta;
  const count = meta.vertices;
  let at = 4 + head;
  const plane = (length: number) => bytes.subarray(at, (at += length));

  const position = new Uint16Array(count * 4);
  for (let axis = 0; axis < 4; axis += 1) {
    const low = plane(count);
    const high = plane(count);
    let last = 0;
    for (let i = 0; i < count; i += 1) {
      const step = low[i] | (high[i] << 8);
      last = (last + ((step >>> 1) ^ -(step & 1))) & 0xffff;
      position[i * 4 + axis] = last;
    }
  }
  const bytesOf = <T extends Uint8Array | Int8Array>(target: T) => {
    for (let part = 0; part < 4; part += 1) {
      const source = plane(count);
      let last = 0;
      for (let i = 0; i < count; i += 1) {
        last = (last + source[i]) & 255;
        target[i * 4 + part] = last;
      }
    }
    return target;
  };
  const geometry = new BufferGeometry();
  geometry.setAttribute("aPos", new BufferAttribute(position, 4, true));
  geometry.setAttribute(
    "aNor",
    new BufferAttribute(bytesOf(new Int8Array(count * 4)), 4, true),
  );
  geometry.setAttribute(
    "aCol",
    new BufferAttribute(bytesOf(new Uint8Array(count * 4)), 4, true),
  );
  geometry.setAttribute(
    "aGi",
    new BufferAttribute(bytesOf(new Uint8Array(count * 4)), 4, true),
  );
  geometry.setAttribute(
    "aLamp",
    new BufferAttribute(bytesOf(new Uint8Array(count * 4)), 4, true),
  );

  const total = meta.indices;
  const [a, b, c] = [plane(total), plane(total), plane(total)];
  const index = new Uint32Array(total);
  let next = 0;
  for (let i = 0; i < total; i += 1) {
    const back = a[i] | (b[i] << 8) | (c[i] << 16);
    index[i] = next - back;
    if (back === 0) next += 1;
  }
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.boundingSphere = new Sphere(
    new Vector3(...meta.lo).addScalar(meta.size / 2),
    meta.size * 0.87,
  );
  return { geometry, meta };
}
