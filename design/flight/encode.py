"""npz from bake.py -> raw streams for pack.mjs"""

import json
import pathlib
import sys

import numpy as np

ROOT = pathlib.Path(__file__).parent
name = sys.argv[1]
D = np.load(ROOT / "out" / f"{name}.npz")
pos, nor, col, par, vid, gi, lamps, fc = (
    D[k] for k in ("pos", "nor", "col", "par", "vid", "gi", "lamps", "faces")
)
R = float(D["R"])
nor = nor / np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
q = np.round(nor * 127).astype(np.int8)
c8 = np.clip(
    np.round(
        np.where(col <= 0.0031308, col * 12.92, 1.055 * np.maximum(col, 1e-9) ** (1 / 2.4) - 0.055)
        * 255
    ),
    0,
    255,
).astype(np.uint8)
p8 = (
    np.stack(
        [
            np.clip(par[:, 0] * 255, 0, 255),
            np.clip(par[:, 1] / 6 * 255, 0, 255),
            np.clip(par[:, 2] * 255, 0, 255),
            np.clip(par[:, 3] * 255, 0, 255),
        ],
        1,
    )
    .round()
    .astype(np.uint8)
)
key = np.concatenate(
    [vid[:, None].astype(np.int64), q.astype(np.int64), c8.astype(np.int64), p8.astype(np.int64)], 1
)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.ravel()
n = len(first)
cnt = np.bincount(inv, minlength=n)[:, None]
mean = lambda a: np.stack([np.bincount(inv, a[:, i], n) for i in range(3)], 1) / cnt
gi, lamps = mean(np.minimum(gi, 4)), mean(np.minimum(lamps, 6))
# light on dense, smooth ground is averaged with the neighbours: less grain
idx = []
at = 0
for f in fc:
    for i in range(1, f - 1):
        idx.append((at, at + i, at + i + 1))
    at += f
tri = inv[np.array(idx)]
tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
e = np.concatenate([e, e[:, ::-1]])


def relax(a, w=0.5):
    s = np.stack([np.bincount(e[:, 0], a[e[:, 1], i], n) for i in range(3)], 1)
    k = np.bincount(e[:, 0], minlength=n)[:, None]
    return a * (1 - w) + w * s / np.maximum(k, 1)


gi = relax(gi, 0.45)
lamps = relax(lamps, 0.45)
if name.startswith("title"):
    gi = np.maximum(
        gi, 0.55 * np.median(gi, axis=0)
    )  # the narrow inner sides of letters, where no light was measured
P = pos[first]
lo, hi = P.min(0), P.max(0)
size = float((hi - lo).max())
enc = lambda a, r: np.clip(np.sqrt(np.clip(a / r, 0, 1)) * 255, 0, 255).round().astype(np.uint8)
GR, LR = 2.0, 4.0
out = str(ROOT / "out" / name)
np.concatenate(
    [((P - lo) / size * 65535).round().astype(np.uint16), np.zeros((n, 1), np.uint16)], 1
).tofile(out + ".pos")
np.concatenate([q[first], np.zeros((n, 1), np.int8)], 1).tofile(out + ".nor")
np.concatenate([c8[first], p8[first][:, :1]], 1).tofile(out + ".col")
np.concatenate([enc(gi, GR), p8[first][:, 1:2]], 1).tofile(out + ".gi")
np.concatenate([enc(lamps, LR), p8[first][:, 3:4]], 1).tofile(out + ".lamp")
p8[first][:, 2].tofile(out + ".sway")
tri.astype(np.uint32).tofile(out + ".idx")
coast = D["coast"].round(3).tolist() if "coast" in D else []
json.dump(
    {
        "coast": coast,
        "lo": lo.tolist(),
        "size": size,
        "R": R,
        "vertices": n,
        "triangles": len(tri),
        "gi": GR,
        "lamp": LR,
    },
    open(out + ".json", "w"),
)
print(name, n, "vertices", len(tri), "triangles")
