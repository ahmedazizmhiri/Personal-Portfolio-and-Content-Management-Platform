"""World: a library in the open air. Shelves in a half circle, a ladder, an open book and a reading corner."""

import math, random
from island import *
from city import *

R = 8.0
LIVE = ()
SEA = "#1587A8"
rng = random.Random(52)
G = 0.20


def coast(phi):
    return (
        5.0
        + 0.26 * math.sin(phi * 2 + 1.2)
        + 0.18 * math.sin(phi * 5 + 2.4)
        + 0.10 * math.sin(phi * 9 - 1)
        - bay(phi, -2.1, 0.4, 0.95)
        + bay(phi, -0.9, 0.4, 0.3)
    )


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    return (
        0.20 * (1 - math.exp(-s / 0.5))
        + 0.03 * n2(x, y, 1.3, 7) * smooth(0.8, 1.5, s)
        + smooth(0.3, 1.3, s)
        * (
            bump(x, y, -3.6, 1.9, 1.5, 0.6)
            + bump(x, y, 3.6, 1.9, 1.5, 0.6)
            + bump(x, y, 0, 4.1, 1.5, 0.5)
        )
    )


def paint(x, y, s, h):
    sand, grass, light = shades("#F6D5A2", "#76A04A", "#B8C45E")
    n = n2(x, y, 1.1, 9) * 0.5 + n2(x, y, 4, 2) * 0.2
    return sand.lerp(grass.lerp(light, smooth(-0.25, 0.4, n)), smooth(0.55, 1.0, s + n * 0.7))


COLOURS = (
    "#1F6FC4",
    "#FF6F52",
    "#FFC24B",
    "#17A2B5",
    "#E8357F",
    "#7A4BC0",
    "#F6EBD8",
    "#2B2A5E",
    "#4E9A62",
    "#D9482F",
)


def book(k, x, y, z, w, d, h):
    c = COLOURS[rng.randrange(10)]
    k.box(mat("book" + c, c, rough=0.6), x, y, z, w, d, h)


def floor(k):
    k.disc(
        mat("parquet", "#C98A55", rough=0.6, vary=0.10, scale=9),
        circle(2.62, 56, 0, -0.05),
        G + 0.06,
        10,
        wall=0.2,
    )
    o = circle(2.62, 56, 0, -0.05)
    i2 = circle(2.50, 56, 0, -0.05)
    k.add(
        [(x, y, G + 0.066) for x, y in o] + [(x, y, G + 0.066) for x, y in i2],
        [(i, (i + 1) % 56, 56 + (i + 1) % 56, 56 + i) for i in range(56)],
        mat("floor rim", "#8F5B36", rough=0.6),
    )
    rug = [
        mat("rug a", "#D8443F", rough=0.95),
        mat("rug b", "#F6DDB4", rough=0.95),
        mat("rug c", "#1F5FA8", rough=0.95),
    ]
    for r, m, z in (
        (1.35, rug[0], 0.070),
        (1.20, rug[1], 0.074),
        (1.12, rug[0], 0.078),
        (0.62, rug[2], 0.082),
        (0.52, rug[1], 0.086),
    ):
        k.disc(m, circle(r, 40, 0, -1.0), G + z, 5)


def shelves(k):
    """Seven bays in a half circle."""
    wood = mat("shelf", "#A4683C", rough=0.65, vary=0.08, scale=8)
    trimw = mat("shelf trim", "#7E4C2B", rough=0.6)
    n = 7
    q = 2.28
    bw = 2 * q * math.tan(math.radians(205 / n / 2))
    H = 2.45
    levels = 6
    dep = 0.36
    for i in range(n):
        a = math.radians(-12.5 + 205 / n * (i + 0.5))
        k.at(q * math.cos(a), -0.05 + q * math.sin(a), G + 0.06, rz=a - math.pi / 2)
        k.box(wood, 0, dep, 0, bw + 0.06, 0.04, H)
        for s in (-1, 1):
            k.box(wood, s * (bw / 2 - 0.02), dep / 2, 0, 0.05, dep, H)
        k.box(trimw, 0, dep / 2, 0, bw + 0.02, dep + 0.05, 0.10)
        k.box(trimw, 0, dep / 2, H, bw + 0.08, dep + 0.10, 0.07)
        k.box(wood, 0, dep / 2, H + 0.07, bw * 0.9, dep, 0.05)
        for l in range(levels):
            z = 0.12 + l * (H - 0.12) / levels
            if l:
                k.box(wood, 0, dep / 2, z - 0.035, bw - 0.06, dep - 0.02, 0.035)
            x = -bw / 2 + 0.07
            end = bw / 2 - 0.08
            gap = rng.randrange(4) == 0
            while x < end:
                w = rng.uniform(0.045, 0.085)
                if x + w > end:
                    break
                if gap and x > 0 and rng.random() < 0.5:
                    break
                h = rng.uniform(0.22, 0.33)
                book(k, x + w / 2, 0.13 + rng.uniform(0, 0.03), z, w - 0.006, 0.22, h)
                x += w
            if gap and x < end - 0.25:
                for t in range(3):
                    book(k, x + 0.14, 0.14, z + t * 0.055, 0.24, 0.18, 0.05)
        if i in (1, 5):
            k.lathe(
                mat("globe", "#2E8FC0", rough=0.4),
                [(0, 0), (0.09, 0.02), (0.13, 0.10), (0.13, 0.16), (0.09, 0.24), (0, 0.26)],
                14,
                0,
                dep / 2,
                H + 0.12,
            )
        if i == 3:
            bush(k, 0, dep / 2, H + 0.10, 0.13, seed=3)
        k.pop()
    # the ladder rolls along the shelves
    a = math.radians(133)
    k.at(1.62 * math.cos(a), -0.05 + 1.62 * math.sin(a), G + 0.06, rz=a - math.pi / 2)
    lad = mat("ladder", "#E9B872", rough=0.6)
    for s in (-0.17, 0.17):
        k.tube(lad, [(s, 0, 0), (s, 0.56, 2.38)], 0.024, 7)
    for i in range(8):
        t = (i + 0.7) / 8.4
        k.tube(lad, [(-0.17, 0.56 * t, 2.38 * t), (0.17, 0.56 * t, 2.38 * t)], 0.017, 6)
    k.pop()


def open_book(k):
    """The catalogue: every loan in one place."""
    page = mat("open page", "#FFF6E4", rough=0.9)
    cover = mat("open cover", "#C5342F", rough=0.6)
    ink = mat("ink", "#5C4A86", rough=0.9)
    ok = mat("returned", "#18B7B0", emit=0.6)
    late = mat("late", "#FF6E52", emit=0.6)
    k.at(0, -1.12, G + 0.10, rz=0.10, rx=math.radians(9))
    W, D = 1.05, 1.35
    n = 10
    curve2 = lambda t: 0.05 + 0.15 * math.sin(min(1, t * 1.25) * math.pi * 0.5) * (1 - 0.55 * t)
    for s in (-1, 1):
        k.box(cover, s * (W / 2 + 0.02), 0, 0, W + 0.06, D + 0.10, 0.035)
        v = []
        f = []
        for i in range(n + 1):
            t = i / n
            v += [
                (s * t * W, -D / 2, 0.035 + curve2(t)),
                (s * t * W, D / 2, 0.035 + curve2(t)),
                (s * t * W, -D / 2, 0.035),
                (s * t * W, D / 2, 0.035),
            ]
        for i in range(n):
            b = i * 4
            quads = [
                (b, b + 4, b + 5, b + 1),
                (b + 2, b + 6, b + 4, b),
                (b + 1, b + 5, b + 7, b + 3),
            ]
            f += quads if s > 0 else [tuple(reversed(q)) for q in quads]
        e = n * 4
        f.append((e, e + 2, e + 3, e + 1) if s > 0 else (e + 1, e + 3, e + 2, e))
        k.add(v, f, page)
        for r in range(8):
            y = D / 2 - 0.20 - r * 0.135
            t0, t1 = 0.20, 0.74 - 0.12 * ((r * 5) % 3) / 2
            seg = 5
            v = []
            for i in range(seg + 1):
                t = t0 + (t1 - t0) * i / seg
                v += [(s * t * W, y, 0.040 + curve2(t)), (s * t * W, y + 0.045, 0.040 + curve2(t))]
            q = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(seg)]
            k.add(v, q if s > 0 else [tuple(reversed(a)) for a in q], ink)
            t = 0.87
            k.at(s * t * W, y + 0.02, 0.040 + curve2(t))
            k.lathe(
                late if (r * 3 + (s > 0)) % 7 == 2 else ok,
                [(0, 0.012), (0.038, 0.012), (0.038, 0)],
                12,
            )
            k.pop()
    k.pop()


def corner(k):
    """An armchair, a lamp and a pile of books."""
    teal = mat("armchair", "#157F8C", rough=0.9, vary=0.05, scale=12)
    leg = mat("wood", "#9A6238", rough=0.85)
    k.at(1.62, -1.02, G + 0.06, rz=0.95)
    k.box(teal, 0, 0, 0.10, 0.68, 0.60, 0.20, 0.05)
    k.box(teal, 0, 0.27, 0.14, 0.70, 0.16, 0.62, 0.06)
    k.box(mat("cushion", "#FFC24B", rough=0.95), 0, 0.02, 0.29, 0.46, 0.42, 0.10, 0.04)
    for s in (-1, 1):
        k.box(teal, s * 0.32, 0.02, 0.12, 0.13, 0.56, 0.34, 0.05)
        k.lathe(leg, [(0.03, 0), (0.04, 0.11)], 8, s * 0.27, -0.22, 0)
        k.lathe(leg, [(0.03, 0), (0.04, 0.11)], 8, s * 0.27, 0.24, 0)
    k.pop()
    x, y = 2.02, -0.42
    brass = mat("gold", "#F2B84B", rough=0.3)
    k.lathe(
        brass, [(0.16, 0), (0.15, 0.03), (0.02, 0.04), (0.016, 1.42), (0, 1.43)], 14, x, y, G + 0.06
    )
    k.tag = 0.1
    k.lathe(
        mat("shade", "#FFD08A", emit=1.6),
        [(0.25, 1.12), (0.15, 1.44), (0, 1.44)],
        18,
        x,
        y,
        G + 0.06,
    )
    k.ball(mat("lamp glow", "#FFC070", emit=4), x, y, G + 1.22, 0.07, 8, 6)
    k.tag = 0
    for x, y, count in ((-1.55, -0.95, 7), (-1.95, -0.45, 4), (1.2, -1.95, 3)):
        z = G + 0.065
        for i in range(count):
            t = rng.uniform(0.06, 0.10)
            k.at(x, y, z, rz=rng.uniform(-0.5, 0.5))
            book(k, 0, 0, 0, 0.40 - i * 0.02, 0.30 - i * 0.012, t)
            k.box(
                mat("pages", "#FFF3DC", rough=0.95),
                0.01,
                0,
                0.012,
                0.405 - i * 0.02,
                0.28 - i * 0.012,
                t - 0.024,
            )
            k.pop()
            z += t
        if count == 7:
            k.lathe(
                mat("cup", "#FFFFFF", rough=0.4),
                [(0.0, 0.0), (0.05, 0.0), (0.065, 0.10), (0.055, 0.10), (0.045, 0.02)],
                12,
                x,
                y,
                z,
            )


def nature(k):
    for i, (x, y, h) in enumerate(
        [
            (-3.75, 1.9, 1.2),
            (-3.2, 2.7, 1.0),
            (3.75, 1.9, 1.2),
            (3.15, 2.8, 1.0),
            (4.2, 0.8, 0.9),
            (-4.25, 0.8, 0.9),
            (-1.2, 3.6, 1.0),
            (1.2, 3.7, 1.1),
            (0, 4.2, 1.2),
            (3.6, -1.9, 0.85),
            (-3.6, -1.7, 0.85),
            (3.95, -0.9, 0.7),
        ]
    ):
        tree(k, x, y, height(x, y) - 0.03, h, seed=i, rng=rng)
    for i in range(60):
        a, q = rng.random() * TAU, rng.uniform(2.85, 4.5)
        x, y = q * math.cos(a), q * math.sin(a)
        if coast(a) - q < 0.7 or abs(x) < 0.4 and y < 0:
            continue
        bush(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.06, 0.14),
            seed=i,
            flowers=("#E8357F", None, "#FFC24B", "#FFFFFF")[i % 4],
            rng=rng,
        )
    path(k, stone(), curve([(0, -2.55), (0.1, -3.3), (-0.05, -4.0), (0.05, -4.5)]), 0.36, height)
    for x, y in (
        (-0.5, -2.95),
        (0.55, -2.95),
        (-2.75, -1.6),
        (2.8, -1.7),
        (-0.45, -3.8),
        (0.5, -3.8),
    ):
        lamp(k, x, y, height(x, y), 0.36)
    for i, (x, y, r) in enumerate(
        [(4.7, -0.2, 0.2), (-4.7, -0.5, 0.18), (2.2, -4.2, 0.16), (-3.0, 3.8, 0.2)]
    ):
        rock(k, x, y, height(x, y), r, i)
    a = -2.1
    q = coast(a)
    rowboat(k, (q + 0.3) * math.cos(a), (q + 0.3) * math.sin(a), 0.01, 0.6, 1.15, "#2A6FD0")
    rowboat(
        k, (q + 0.5) * math.cos(a + 0.16), (q + 0.5) * math.sin(a + 0.16), 0.01, 0.2, 1.1, "#FFC24B"
    )
    sailboat(k, -4.6, -4.1, 0.02, 0.8, 0.95, "#FFF8EC", "#1F6FC4")
    sailboat(k, 2.6, -5.5, 0.02, -0.6, 0.85)
    sailboat(k, 6.0, -0.4, 0.02, 2.0, 0.8, "#FFF8EC", "#FFC24B")
    sailboat(k, -5.9, 1.6, 0.02, -1.4, 0.85)


def build():
    parts = {"land": ground("land", coast, height, paint)}
    for name, part in (
        ("floor", floor),
        ("shelves", shelves),
        ("open_book", open_book),
        ("corner", corner),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    return parts
