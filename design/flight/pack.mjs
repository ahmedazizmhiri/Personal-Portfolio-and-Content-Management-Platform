// Orders the mesh for the graphics card, then packs it: byte planes, differences, gzip.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer";
const name = process.argv[2],
  base = new URL(`out/${name}`, import.meta.url).pathname;
await MeshoptEncoder.ready;
const meta = JSON.parse(readFileSync(base + ".json"));
const n = meta.vertices;
const buf = (e) => {
  const b = readFileSync(base + e);
  return new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const index = new Uint32Array(buf(".idx").buffer);
const [remap, used] = MeshoptEncoder.reorderMesh(index, true, true);
const streams = [
  [".pos", 8],
  [".nor", 4],
  [".col", 4],
  [".gi", 4],
  [".lamp", 4],
  [".sway", 1],
].map(([e, s]) => {
  const a = buf(e),
    o = new Uint8Array(used * s);
  for (let i = 0; i < n; i++) {
    const t = remap[i];
    if (t !== 0xffffffff) o.set(a.subarray(i * s, i * s + s), t * s);
  }
  return [o, s];
});
// the wind value travels in the free 16 bits next to the position
for (let i = 0; i < used; i++) {
  streams[0][0][i * 8 + 6] = streams[5][0][i];
  streams[0][0][i * 8 + 7] = streams[5][0][i];
}
streams.pop();
const parts = [];
for (const [a, s] of streams)
  for (let p = 0; p < s; p++) {
    const plane = new Uint8Array(used);
    let last = 0;
    for (let i = 0; i < used; i++) {
      const v = a[i * s + p];
      plane[i] = v - last;
      last = v;
    }
    parts.push(plane);
  }
// 16-bit positions: differences over the whole number, split in low and high bytes
{
  const view = new Uint16Array(streams[0][0].buffer);
  for (let c = 0; c < 4; c++) {
    const lo = parts[c * 2],
      hi = parts[c * 2 + 1];
    let last = 0;
    for (let i = 0; i < used; i++) {
      const v = view[i * 4 + c];
      let d = (v - last) & 0xffff;
      d = ((d << 1) ^ (d & 0x8000 ? 0xffff : 0)) & 0xffff;
      lo[i] = d & 255;
      hi[i] = d >> 8;
      last = v;
    }
  }
}
let high = 0;
const il = new Uint8Array(index.length),
  ih = new Uint8Array(index.length),
  ix = new Uint8Array(index.length);
for (let i = 0; i < index.length; i++) {
  const d = high - index[i];
  if (d === 0) high++;
  il[i] = d & 255;
  ih[i] = (d >> 8) & 255;
  ix[i] = d >> 16;
}
parts.push(il, ih, ix);
const head = Buffer.from(
  JSON.stringify({ ...meta, vertices: used, indices: index.length }),
);
const len = Buffer.alloc(4);
len.writeUInt32LE(head.length);
const packed = gzipSync(
  Buffer.concat([len, head, ...parts.map((p) => Buffer.from(p))]),
  { level: 9 },
);
writeFileSync(process.argv[3], packed);
console.log(
  name,
  used,
  "vertices",
  index.length / 3,
  "triangles",
  (packed.length / 1024).toFixed(0),
  "KB",
);
