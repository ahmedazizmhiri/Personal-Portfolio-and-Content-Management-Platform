"""World: excursions in Tunisia. The amphitheatre of El Jem, dunes, an oasis, camels and a car with a route."""

import math, random
from island import *
from city import *

R = 8.0
LIVE = ()
SEA = "#1587A8"
rng = random.Random(31)
G = 0.20


def coast(phi):
    return (
        5.15
        + 0.26 * math.sin(phi * 2 + 0.4)
        + 0.18 * math.sin(phi * 5 + 1.4)
        + 0.10 * math.sin(phi * 9)
        - bay(phi, -0.75, 0.34, 0.85)
        + bay(phi, -1.9, 0.4, 0.3)
    )


DUNES = [
    (-3.05, 1.25, 0.50, 1.25, 1.55, 1.35),
    (-3.9, -0.25, 0.30, 1.0, 1.1, 0.75),
    (3.6, 1.35, -0.5, 1.15, 1.35, 1.10),
    (-1.75, 3.35, 0.1, 1.1, 1.6, 1.25),
    (2.5, 3.45, -0.3, 1.1, 1.5, 1.15),
    (0.4, 4.1, 0.1, 0.9, 1.4, 0.7),
]


def dune(x, y, cx, cy, a, back, wide, h):
    """A crescent: a long soft side, a sharp crest and a steep side."""
    c, s = math.cos(a), math.sin(a)
    u = (x - cx) * c + (y - cy) * s
    v = -(x - cx) * s + (y - cy) * c
    crest = 0.16 * math.cos(u * 1.6) - 0.22 * (u / wide) ** 2
    d = v - crest
    top = h * max(0, 1 - (u / wide) ** 2) ** 1.4
    return top * (max(0, 1 + d / back) ** 1.5 if d < 0 else max(0, 1 - d / 0.42) ** 1.2)


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    h = 0.20 * (1 - math.exp(-s / 0.5)) + 0.025 * n2(x, y, 1.3, 7) * smooth(0.8, 1.5, s)
    h += (
        smooth(0.2, 1.1, s)
        * max(dune(x, y, *d) for d in DUNES)
        * smooth(1.0, 1.32, math.hypot((x - 0.25) / 2.2, (y - 1.35) / 1.72))
    )
    return h - 0.22 * smooth(1.15, 0.55, math.hypot((x - 2.35) / 0.92, (y + 1.05) / 0.66))


def paint(x, y, s, h):
    sand, warm, shade, grass = shades("#F8D49A", "#F2B26C", "#DE9A6A", "#9DB04E")
    n = n2(x, y, 1.1, 9) * 0.5 + n2(x, y, 4, 2) * 0.2
    c = sand.lerp(warm, smooth(-0.3, 0.4, n)).lerp(shade, 0.35 * smooth(0.25, 0.9, h - 0.2))
    ripple = 0.5 + 0.5 * math.sin(x * 9 + y * 15 + 3 * n2(x, y, 1.5, 4))
    c = c.lerp(warm, 0.16 * ripple)
    return c.lerp(
        grass, smooth(1.75, 0.95, math.hypot((x - 2.35) / 1.05, (y + 1.05) / 0.85) + n * 0.4)
    )


def amphitheatre(k):
    """An oval of arches on three floors, broken open towards the visitor. Lights burn in the arcades."""
    st = mat("jem", "#EFC287", rough=0.92, vary=0.12, scale=9)
    glow = mat("arcade glow", "#FF9A45", emit=1.15)
    dim = mat("arcade dim", "#C8693A", emit=0.45)
    a, b = 1.98, 1.50
    n = 32
    fh = 0.50
    k.at(0.25, 1.35, G - 0.02)
    tops = []
    for i in range(n):
        back = math.sin((i + 0.5) / n * TAU)
        q = (i * 7 % 5) / 5
        tops.append(
            3
            if back > 0.02 or (q > 0.5 and back > -0.35)
            else 2 if back > -0.62 else 1 if q < 0.7 else 2
        )
    for i in range(n):
        t0, t1 = i / n * TAU, (i + 1) / n * TAU
        p0, p1 = (a * math.cos(t0), b * math.sin(t0)), (a * math.cos(t1), b * math.sin(t1))
        w = math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 0.012
        top = tops[i]
        k.at(
            (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0, rz=math.atan2(p1[1] - p0[1], p1[0] - p0[0])
        )
        for f in range(top):
            k.tag = rng.random() * 0.8
            k.at(0, 0, f * fh)
            wall_with_arch(
                k,
                st,
                w,
                fh,
                w * 0.58,
                0.37,
                0.25,
                0.11,
                glow if (i * 5 + f * 3) % 4 else dim,
                0.03,
                8,
                0,
            )
            k.box(st, 0, -0.014, fh - 0.04, w, 0.055, 0.035)
            k.box(st, -w / 2, -0.018, 0, 0.05, 0.05, fh - 0.04)
            # towards the arena there are arches as well, above the seats
            if f and math.sin((t0 + t1) / 2) > -0.5:
                k.at(0, 0.30, 0, rz=math.pi)
                wall_with_arch(
                    k,
                    st,
                    w * 0.87,
                    fh,
                    w * 0.50,
                    0.37,
                    0.25,
                    0.06,
                    glow if (i + f) % 3 else dim,
                    0.03,
                    8,
                    0,
                )
                k.pop()
            k.pop()
        k.tag = 0
        k.box(st, 0, 0.175, 0, w * 0.96, 0.12, top * fh)
        k.box(st, 0, 0.15, top * fh - 0.001, w * 0.99, 0.34, 0.05)
        if top == 3 and (i * 3) % 4:
            k.box(st, 0, 0.12, 3 * fh + 0.04, w * 0.9, 0.16, 0.05 + 0.05 * ((i * 3) % 3))
        k.pop()
    # rows of seats, down to the arena
    v = []
    f = []
    prof = [
        (0.86, 0.98),
        (0.78, 0.98),
        (0.78, 0.80),
        (0.71, 0.80),
        (0.71, 0.62),
        (0.64, 0.62),
        (0.64, 0.46),
        (0.56, 0.46),
        (0.56, 0.30),
        (0.48, 0.30),
        (0.48, 0.10),
    ]
    m = 64
    for r, z in prof:
        v += [
            (
                a * r * math.cos(j / m * TAU),
                b * r * math.sin(j / m * TAU),
                z * (0.62 + 0.38 * smooth(-0.75, 0.1, math.sin(j / m * TAU))),
            )
            for j in range(m)
        ]
    for i in range(len(prof) - 1):
        for j in range(m):
            p, q = i * m + j, i * m + (j + 1) % m
            f.append((p, q, q + m, p + m))
    k.add(v, f, mat("seats", "#F3CD95", rough=0.95, vary=0.08, scale=10))
    k.disc(
        mat("arena", "#F9DCA8", rough=0.95),
        [(a * 0.5 * math.cos(j / 40 * TAU), b * 0.5 * math.sin(j / 40 * TAU)) for j in range(40)],
        0.12,
        5,
    )
    for i, (x, y, r) in enumerate(
        [(-1.35, -1.75, 0.13), (-0.95, -1.9, 0.09), (1.35, -1.7, 0.12), (0.3, -1.85, 0.08)]
    ):
        k.at(x, y, 0, rz=i * 1.3)
        k.box(st, 0, 0, 0, r * 2, r * 1.5, r * 1.3, 0.02)
        k.pop()
    k.pop()


def camel(k, x, y, rz, s=1.0, cloth="#E0483E"):
    fur = mat("camel", "#D79A5B", rough=0.95, vary=0.06, scale=14)
    c = mat("cloth" + cloth, cloth, rough=0.9)
    g = mat("gold", "#F2B84B", rough=0.3)
    d = mat("hoof", "#6B4A3A", rough=0.9)
    k.at(x, y, height(x, y), rz=rz, s=s)
    k.at(0, 0, 0.47, s=(1.35, 0.78, 0.80))
    k.ball(fur, 0, 0, 0, 0.20, 14, 9)
    k.pop()
    k.at(-0.02, 0, 0.60, s=(1, 0.75, 1))
    k.ball(fur, 0, 0, 0, 0.125, 12, 8)
    k.pop()
    k.tube(
        fur,
        [(0.20, 0, 0.46), (0.32, 0, 0.43), (0.40, 0, 0.54), (0.43, 0, 0.70), (0.46, 0, 0.78)],
        [0.085, 0.07, 0.055, 0.047, 0.05],
        9,
    )
    k.at(0.50, 0, 0.80, s=(1.5, 0.85, 0.9))
    k.ball(fur, 0, 0, 0, 0.062, 10, 7)
    k.pop()
    k.ball(fur, 0.575, 0, 0.785, 0.036, 8, 6)
    for b in (-1, 1):
        k.ball(fur, 0.455, b * 0.045, 0.855, 0.018, 6, 4)
        k.ball(d, 0.515, b * 0.045, 0.815, 0.010, 5, 4)
    for a, b in ((-0.19, -0.075), (-0.17, 0.075), (0.17, -0.075), (0.19, 0.075)):
        k.tube(fur, [(a, b, 0.42), (a + 0.015, b, 0.22), (a, b, 0.02)], [0.050, 0.030, 0.022], 7)
        k.lathe(d, [(0.032, 0), (0.028, 0.035), (0, 0.035)], 8, a + 0.01, b, 0)
    k.tube(fur, [(-0.26, 0, 0.50), (-0.31, 0, 0.40), (-0.32, 0, 0.28)], [0.016, 0.012, 0.016], 5)
    k.at(-0.02, 0, 0.60, s=(1.02, 0.80, 1))
    k.lathe(c, [(0.205, -0.13), (0.18, 0), (0.14, 0.09), (0.08, 0.135), (0, 0.145)], 16)
    k.lathe(g, [(0.209, -0.13), (0.203, -0.105)], 16)
    k.pop()
    k.pop()


def oasis(k):
    k.disc(
        mat("pond", "#2CBFC2", rough=0.02),
        [
            (
                2.35 + 0.80 * math.cos(t) * (1 + 0.08 * math.sin(3 * t)),
                -1.05 + 0.55 * math.sin(t) * (1 + 0.1 * math.cos(2 * t)),
            )
            for t in [i / 44 * TAU for i in range(44)]
        ],
        0.125,
        6,
    )
    for i, (x, y, h) in enumerate(
        [
            (1.45, -0.72, 1.15),
            (1.75, -0.30, 1.35),
            (2.45, -0.22, 1.2),
            (3.15, -0.42, 1.4),
            (3.45, -1.0, 1.1),
            (3.15, -1.62, 1.25),
            (2.35, -1.85, 0.95),
            (2.85, -0.05, 1.05),
            (1.5, -1.45, 0.9),
        ]
    ):
        palm(
            k,
            x,
            y,
            height(x, y) - 0.03,
            h,
            (rng.uniform(-0.2, 0.2), rng.uniform(-0.18, 0.1)),
            rng,
            11,
            0.52,
        )
    for i in range(22):
        a = rng.random() * TAU
        x, y = 2.35 + (1.0 + rng.random() * 0.5) * math.cos(a), -1.05 + (
            0.72 + rng.random() * 0.4
        ) * math.sin(a)
        bush(
            k,
            x,
            y,
            height(x, y) - 0.02,
            rng.uniform(0.06, 0.12),
            seed=i,
            flowers=("#E8357F", None, "#FFC24B", None)[i % 4],
            rng=rng,
        )
    # a striped tent in the shade
    x, y = 3.55, -0.05
    z = height(x, y)
    wool = mat("tent", "#7A2F3B", rough=0.95)
    band = mat("tent band", "#F3E0BE", rough=0.95)
    k.at(x, y, z - 0.02, rz=2.4, s=1.05)
    for i in range(8):
        u0, u1 = -0.7 + i * 0.175, -0.7 + (i + 1) * 0.175
        m = band if i % 3 == 1 else wool
        sag = lambda u: 0.52 - 0.10 * math.cos(u * 4.5) ** 2
        for sgn in (-1, 1):
            k.add(
                [
                    (u0, 0, sag(u0)),
                    (u1, 0, sag(u1)),
                    (u1, sgn * 0.52, 0.10),
                    (u0, sgn * 0.52, 0.10),
                ],
                [(0, 1, 2, 3) if sgn < 0 else (3, 2, 1, 0)],
                m,
            )
            k.add(
                [
                    (u0, 0, sag(u0) - 0.012),
                    (u1, 0, sag(u1) - 0.012),
                    (u1, sgn * 0.52, 0.088),
                    (u0, sgn * 0.52, 0.088),
                ],
                [(3, 2, 1, 0) if sgn < 0 else (0, 1, 2, 3)],
                m,
            )
    for u in (-0.7, 0, 0.7):
        k.tube(mat("wood", "#9A6238", rough=0.85), [(u, 0, 0), (u, 0, 0.54)], 0.014, 6)
    k.box(mat("rug", "#E0483E", rough=0.95), 0, 0, 0.02, 0.95, 0.55, 0.02)
    k.pop()


def excursion(k):
    """The car on its way, and the stops of the tour."""
    way = curve(
        [
            (-2.3, -3.3),
            (-2.05, -2.35),
            (-1.15, -1.75),
            (-0.15, -1.45),
            (0.75, -1.9),
            (1.0, -2.6),
            (1.45, -3.2),
            (2.15, -3.05),
        ],
        14,
    )
    dash = mat("dash", "#FFFDF5", rough=0.9)
    for i in range(0, len(way) - 2, 3):
        (x0, y0), (x1, y1) = way[i], way[i + 1]
        path(k, dash, [(x0, y0), ((x0 + x1) / 2, (y0 + y1) / 2), (x1, y1)], 0.055, height, z=0.02)
    x, y = way[34]
    x2, y2 = way[36]
    k.at(x, y, height(x, y) + 0.02, rz=math.atan2(y2 - y, x2 - x))
    car(k, 0, 0, 0, 0, "#FFFFFF", 1.55)
    rack = mat("luggage a", "#FF6F52", rough=0.8)
    k.box(mat("rail", "#2B2838", rough=0.7), -0.05, 0, 0.385, 0.46, 0.30, 0.015)
    k.box(rack, -0.13, 0.03, 0.40, 0.18, 0.20, 0.10, 0.02)
    k.box(mat("luggage b", "#17A2B5", rough=0.8), 0.07, -0.03, 0.40, 0.15, 0.18, 0.13, 0.02)
    k.box(mat("luggage c", "#FFC24B", rough=0.8), -0.03, 0.07, 0.50, 0.20, 0.09, 0.07, 0.02)
    k.pop()
    pin = mat("pin", "#F0412F", rough=0.4)
    dot = mat("pin dot", "#FFFFFF", emit=0.7)
    k.tag = 0.2
    for x, y, h in ((-2.3, -3.3, 1), (-0.15, -1.45, 1), (2.15, -3.05, 1)):
        z = height(x, y)
        k.lathe(
            pin,
            [
                (0, 0),
                (0.05, 0.13),
                (0.13, 0.33),
                (0.165, 0.45),
                (0.155, 0.54),
                (0.11, 0.61),
                (0.05, 0.645),
                (0, 0.65),
            ],
            18,
            x,
            y,
            z,
        )
        k.at(x, y, z + 0.475, rx=math.pi / 2)
        k.lathe(dot, [(0, 0.175), (0.07, 0.172), (0.075, 0.15)], 16)
        k.pop()
    k.tag = 0
    camel(k, -1.55, -1.0, -0.30, 1.15, "#E0483E")
    camel(k, -2.5, -1.15, -0.15, 1.05, "#1F6FC4")
    camel(k, -3.4, -1.6, 0.1, 1.1, "#F2A03B")


def nature(k):
    for i, (x, y) in enumerate([(-3.9, -2.2), (-4.4, 0.6), (-0.9, 4.3), (4.3, 1.7), (-3.4, 2.6)]):
        palm(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.8, 1.1),
            (rng.uniform(-0.2, 0.2), rng.uniform(-0.15, 0.1)),
            rng,
            10,
            0.5,
        )
    for i, (x, y) in enumerate(
        [
            (-1.3, -2.7),
            (0.2, -3.4),
            (-3.3, -2.6),
            (4.35, -1.7),
            (-4.1, 1.6),
            (1.6, 4.1),
            (-1.6, -4.0),
            (0.5, -2.6),
        ]
    ):
        green = mat("cactus", "#4E8B57", rough=0.8, vary=0.08, scale=20)
        z = height(x, y) - 0.02
        h = rng.uniform(0.28, 0.46)
        k.tube(green, [(x, y, z), (x, y, z + h)], [0.045, 0.048], 8)
        k.ball(green, x, y, z + h, 0.048, 8, 5)
        for sgn in (-1, 1):
            k.tube(
                green,
                [
                    (x, y, z + h * 0.45),
                    (x + sgn * 0.10, y, z + h * 0.50),
                    (x + sgn * 0.11, y, z + h * 0.85),
                ],
                0.03,
                7,
            )
            k.ball(green, x + sgn * 0.11, y, z + h * 0.85, 0.03, 7, 4)
        k.gem(mat("bloom", "#E8357F", rough=0.8), x, y, z + h + 0.05, 0.03)
    for x, y in ((-0.95, -0.45), (1.35, -0.35), (2.3, -2.35)):
        lamp(k, x, y, height(x, y), 0.36)
    for i, (x, y, r) in enumerate(
        [
            (4.6, 0.4, 0.2),
            (-4.8, -0.6, 0.18),
            (-2.4, -4.2, 0.16),
            (3.6, 3.0, 0.2),
            (-0.2, -4.5, 0.14),
            (2.9, 4.0, 0.16),
        ]
    ):
        rock(k, x, y, height(x, y), r, i, "#C98A62")
    a = -0.75
    q = coast(a)
    rowboat(k, (q + 0.3) * math.cos(a), (q + 0.3) * math.sin(a), 0.01, 0.3, 1.15, "#2A6FD0")
    rowboat(
        k, (q + 0.5) * math.cos(a - 0.16), (q + 0.5) * math.sin(a - 0.16), 0.01, 0.7, 1.1, "#FFFFFF"
    )
    sailboat(k, -4.6, -4.0, 0.02, 0.8, 0.95, "#FFF8EC", "#1F6FC4")
    sailboat(k, 0.9, -6.0, 0.02, -0.6, 0.85)
    sailboat(k, 6.0, -0.6, 0.02, 2.0, 0.8, "#FFF8EC", "#FFC24B")
    sailboat(k, -6.0, 1.2, 0.02, -1.4, 0.85)


def build():
    parts = {"land": ground("land", coast, height, paint, rings=60, seg=156)}
    for name, part in (
        ("amphitheatre", amphitheatre),
        ("oasis", oasis),
        ("excursion", excursion),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    return parts
