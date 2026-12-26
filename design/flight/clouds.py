"""Cloud pictures that can be lit from any side.

Each cloud is a volume. For six directions we store how much light arrives, so the
browser can mix them for the real position of the sun.
  clouds-a: right, left, above + opacity     clouds-b: below, front, back
"""

import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).parent
rng = np.random.default_rng(7)
W, H, D = 288, 224, 176


def lattice(shape, cells, seed):
    """Smooth noise on a grid, repeated bilinear steps."""
    g = np.random.default_rng(seed).random([c + 2 for c in cells]).astype(np.float32)
    for ax, (n, c) in enumerate(zip(shape, cells)):
        t = np.linspace(0, c, n, endpoint=False, dtype=np.float32)
        i = t.astype(int)
        f = t - i
        f = f * f * (3 - 2 * f)
        a = np.take(g, i, axis=ax)
        b = np.take(g, i + 1, axis=ax)
        s = [1, 1, 1]
        s[ax] = n
        g = a + (b - a) * f.reshape(s)
    return g


def fbm(shape, base, octaves, seed, billow=False):
    out = np.zeros(shape, np.float32)
    amp, tot = 0.5, 0
    for o in range(octaves):
        n = lattice(shape, [max(1, int(b * 2**o)) for b in base], seed + o * 13)
        out += amp * (np.abs(n * 2 - 1) if billow else n)
        tot += amp
        amp *= 0.52
    return out / tot


x = np.linspace(-1.29, 1.29, W, dtype=np.float32)[:, None, None]
y = np.linspace(-1, 1, H, dtype=np.float32)[None, :, None]
z = np.linspace(-0.79, 0.79, D, dtype=np.float32)[None, None, :]


def cloud(kind, seed):
    r = np.random.default_rng(seed)
    f = np.full((W, H, D), -1e3, np.float32)
    if kind in ("heap", "bank"):
        # a few large balls, with smaller ones growing on their upper side
        if kind == "heap":
            mains = (
                [(r.uniform(-0.08, 0.08), -0.14, 0, r.uniform(0.40, 0.47))]
                + [
                    (
                        sx * r.uniform(0.36, 0.50),
                        -0.26,
                        r.uniform(-0.08, 0.08),
                        r.uniform(0.25, 0.34),
                    )
                    for sx in (-1, 1)
                ]
                + [(r.choice([-1, 1]) * r.uniform(0.70, 0.78), -0.36, 0, r.uniform(0.14, 0.19))]
            )
        else:
            mains = [
                (
                    bx,
                    -0.24 + 0.12 * (1 - abs(bx)) + r.uniform(-0.03, 0.03),
                    r.uniform(-0.06, 0.06),
                    (0.31 - 0.15 * abs(bx)) * r.uniform(0.85, 1.12),
                )
                for bx in np.linspace(-0.98, 0.98, 8)
            ]
        balls = list(mains)
        for bx, by, bz, br in mains:
            for _ in range(9 if kind == "heap" else 5):
                t, q = r.uniform(0.12, np.pi - 0.12), r.uniform(-0.9, 0.9)
                d = (np.cos(t), np.sin(t) * np.cos(q), np.sin(t) * np.sin(q))
                cr = br * r.uniform(0.32, 0.52)
                c = (bx + d[0] * br * 0.84, by + d[1] * br * 0.84, bz + d[2] * br * 0.84, cr)
                balls.append(c)
                for _ in range(2):
                    t, q = r.uniform(0.1, np.pi - 0.1), r.uniform(-1.1, 1.1)
                    d = (np.cos(t), np.sin(t) * np.cos(q), np.sin(t) * np.sin(q))
                    balls.append(
                        (
                            c[0] + d[0] * cr * 0.85,
                            c[1] + d[1] * cr * 0.85,
                            c[2] + d[2] * cr * 0.85,
                            cr * r.uniform(0.42, 0.60),
                        )
                    )
        for bx, by, bz, br in balls:
            sl = (
                slice(
                    *np.clip(
                        ((np.array([bx - br * 1.3, bx + br * 1.3]) + 1.29) / 2.58 * W).astype(int),
                        0,
                        W,
                    )
                ),
                slice(
                    *np.clip(
                        ((np.array([by - br * 1.3, by + br * 1.3]) + 1) / 2 * H).astype(int), 0, H
                    )
                ),
                slice(
                    *np.clip(
                        ((np.array([bz - br * 1.3, bz + br * 1.3]) + 0.79) / 1.58 * D).astype(int),
                        0,
                        D,
                    )
                ),
            )
            v = (
                (
                    1
                    - np.sqrt(
                        (x[sl[0]] - bx) ** 2 + (y[:, sl[1]] - by) ** 2 + (z[:, :, sl[2]] - bz) ** 2
                    )
                    / br
                )
                * br
                * 2.9
            )
            f[sl] = np.maximum(f[sl], v)
        base = -0.50 if kind == "heap" else -0.40
        f = np.minimum(f, (y - base + 0.05 * np.sin(x * 5 + seed)) * 2.4)
    else:  # veil: thin and torn
        f = (
            0.86
            - np.sqrt(
                (x / 1.16) ** 2 + ((y + 0.1 * np.sin(x * 2.4 + seed)) / 0.34) ** 2 + (z / 0.30) ** 2
            )
            * 0.95
        )
    big = fbm((W, H, D), (4, 3, 3), 3, seed + 100)
    fine = fbm((W, H, D), (13, 10, 8), 4, seed + 200, True)
    amount = (0.62, 0.55, 1.5)[["heap", "bank", "veil"].index(kind)]
    d = f + (big - 0.5) * 0.85 * amount - fine * 0.80 * amount + (0.10 if kind == "veil" else 0.13)
    edge = np.clip((1.24 - np.abs(x)) * 6, 0, 1) * np.clip((0.96 - np.abs(y)) * 8, 0, 1)
    return (
        np.clip(d * (7.5 if kind != "veil" else 2.6), 0, 1) * edge * (1 if kind != "veil" else 0.35)
    )


def render(d):
    step = 2.58 / W
    sigma = 13.0
    t = d * sigma * step

    def through(axis, rev):
        a = np.flip(t, axis) if rev else t
        c = np.cumsum(a, axis) - a * 0.5
        return np.flip(c, axis) if rev else c

    def light(c):
        return (
            0.62 * np.exp(-c) + 0.30 * np.exp(-c * 0.28) + 0.08 * np.exp(-c * 0.07)
        )  # light that bounces inside

    front = through(2, True)
    view = np.exp(-front)
    w = view * (1 - np.exp(-t))
    alpha = w.sum(2)
    dirs = {
        "right": light(through(0, True)),
        "left": light(through(0, False)),
        "up": light(through(1, True)),
        "down": light(through(1, False)),
        "front": light(front),
        "back": light(through(2, False)),
    }
    powder = 1 - np.exp(-t * 26)
    out = {
        k: (w * v * (0.62 + 0.38 * powder)).sum(2) / np.maximum(alpha, 1e-4)
        for k, v in dirs.items()
    }
    return out, alpha


cells = [
    ("heap", 3),
    ("heap", 11),
    ("bank", 5),
    ("bank", 21),
    ("veil", 8),
    ("heap", 34),
    ("bank", 47),
    ("veil", 60),
]
S = 512
A = np.zeros((2 * S, 4 * S, 4), np.uint8)
B = np.zeros((2 * S, 4 * S, 3), np.uint8)
for i, (kind, seed) in enumerate(cells):
    out, alpha = render(cloud(kind, seed))
    col, row = i % 4, i // 4

    def im(a):
        return np.asarray(
            Image.fromarray(np.clip(np.flipud(a.T) * 255, 0, 255).astype(np.uint8)).resize(
                (S, S), Image.LANCZOS
            )
        )

    sl = (slice(row * S, row * S + S), slice(col * S, col * S + S))
    for c, k in enumerate(("right", "left", "up")):
        A[sl + (c,)] = im(out[k])
    A[sl + (3,)] = im(np.clip(alpha * 1.02, 0, 1))
    for c, k in enumerate(("down", "front", "back")):
        B[sl + (c,)] = im(out[k])
    print(
        kind,
        seed,
        "alpha",
        alpha.max().round(2),
        {
            k: float(v[alpha > 0.5].mean().round(2)) if (alpha > 0.5).any() else 0
            for k, v in out.items()
        },
        flush=True,
    )
Image.fromarray(A).save(
    ROOT / "../../public/flight/v1/clouds-a.webp",
    quality=84,
    method=5,
    alpha_quality=85,
    exact=True,
)
Image.fromarray(B).save(ROOT / "../../public/flight/v1/clouds-b.webp", quality=80, method=5)
# preview: gold from the left and above, violet from the rest
a, b = A.astype(np.float32) / 255, B.astype(np.float32) / 255
sun = (a[..., 1] * 0.75 + a[..., 2] * 0.45 + b[..., 2] * 0.35)[..., None] * np.array(
    [1.0, 0.62, 0.36]
)
amb = (a[..., 2] * 0.6 + b[..., 1] * 0.5 + b[..., 0] * 0.15)[..., None] * np.array(
    [0.42, 0.30, 0.72]
)
c = np.clip(sun * 1.35 + amb * 0.8, 0, 1) ** (1 / 1.6)
bg = np.linspace([0.35, 0.25, 0.62], [0.98, 0.60, 0.50], 2 * S)[:, None, :]
al = a[..., 3:]
Image.fromarray(((c * al + bg * (1 - al)) * 255).astype(np.uint8)).save(
    ROOT / "out/clouds-preview.jpg", quality=90
)
