import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
const t = JSON.parse(readFileSync("node_modules/world-atlas/land-110m.json"));
const g = feature(t, t.objects.land);
const out = [];
for (const f of g.features ?? [g])
  for (const p of f.geometry.type === "Polygon"
    ? [f.geometry.coordinates]
    : f.geometry.coordinates)
    out.push(p.map((ring) => ring.slice(0, -1)));
writeFileSync(
  new URL("out/continents.json", import.meta.url),
  JSON.stringify(out),
);
console.log(
  out.length,
  "pieces",
  out.flat(2).length,
  "points",
  out.filter((p) => p.length > 1).length,
  "with lakes",
);
