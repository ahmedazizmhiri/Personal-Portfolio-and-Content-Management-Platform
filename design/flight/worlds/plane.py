"""The plane the visitor follows: a small, slightly chubby airliner. Forward is +x, up is +z."""

import sys, math
from kit import *

WRAP = False
R = 0
SEA = None
LIVE = ()
SUN = (-0.6, -0.5, 0.6)


def section(points, chord, x, y, z, thick, flip=1, twist=0):
    """Wing profile at y: leading edge towards +x."""
    out = []
    for t, u in points:
        out.append((x + (0.5 - t) * chord, y, z + u * thick * chord))
    return out


PROFILE = [
    (0, 0),
    (0.04, 0.28),
    (0.14, 0.46),
    (0.34, 0.55),
    (0.62, 0.38),
    (1, 0.02),
    (0.62, -0.12),
    (0.34, -0.20),
    (0.14, -0.18),
    (0.04, -0.12),
]


def loft(k, m, sections, cap=True):
    n = len(sections[0])
    v = sum(sections, [])
    f = []
    for i in range(len(sections) - 1):
        for j in range(n):
            f.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
    if cap:
        f += [tuple(range(n)), tuple(range(len(sections) * n - 1, (len(sections) - 1) * n - 1, -1))]
    k.add(v, f, m)


def build():
    k = Kit("plane")
    white = mat("plane white", "#FFFDF8", rough=0.28, spec=0.6)
    coral = mat("plane coral", "#FF5F45", rough=0.3, spec=0.6)
    gold = mat("plane gold", "#FFC24B", rough=0.3, spec=0.6)
    glass = mat("plane glass", "#1D2A5E", rough=0.08, spec=0.9)
    lit = mat("plane window", "#FFC56E", emit=2.2)
    steel = mat("plane steel", "#C9CEDD", rough=0.25, metal=0.9)
    dark = mat("plane dark", "#2A2A44", rough=0.6)
    # body: rings along x, with the colour split between white, a gold line and a coral belly
    prof = [
        (0.98, 0, 0),
        (0.965, 0.045, -0.012),
        (0.92, 0.092, -0.012),
        (0.84, 0.138, -0.006),
        (0.72, 0.172, 0),
        (0.55, 0.188, 0),
        (0.2, 0.190, 0),
        (-0.25, 0.190, 0),
        (-0.50, 0.178, 0.010),
        (-0.72, 0.140, 0.036),
        (-0.90, 0.092, 0.070),
        (-1.02, 0.050, 0.095),
        (-1.08, 0.018, 0.105),
    ]
    seg = 28
    rings = []
    for x, r, dz in prof:
        rings.append(
            [
                (x, r * math.cos(a), r * math.sin(a) + dz)
                for a in [(j / seg) * TAU for j in range(seg)]
            ]
        )

    def strip(a, b, m):
        for i in range(len(rings) - 1):
            v = []
            f = []
            for j in range(a, b + 1):
                v += [rings[i][j % seg], rings[i + 1][j % seg]]
            for j in range(b - a):
                f.append((2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2))
            k.add(v, f, m)

    strip(-3, 17, white)
    strip(17, 18, gold)
    strip(-4, -3, gold)
    strip(18, 24, coral)
    # windows: rounded, slightly in front of the skin
    for s in (-1, 1):
        for i in range(17):
            x = 0.60 - i * 0.068
            if abs(x - 0.02) < 0.02:
                continue
            r = 0.1915
            a = 0.20
            q = []
            for t in range(10):
                w = t / 10 * TAU
                px = x + math.cos(w) * 0.0155
                an = a + math.sin(w) * 0.125
                q.append((px, s * r * math.cos(an), r * math.sin(an)))
            k.add(
                q,
                [tuple(range(10)) if s < 0 else tuple(range(9, -1, -1))],
                lit if (i * 7 + (s > 0)) % 5 else glass,
            )
        # door
        for x in (0.70, -0.62):
            r = 0.1735 if x > 0 else 0.163
            dz = 0 if x > 0 else 0.024
            q = []
            for px, an in (
                (x - 0.022, -0.22),
                (x + 0.022, -0.22),
                (x + 0.022, 0.42),
                (x - 0.022, 0.42),
            ):
                q.append((px, s * r * 1.004 * math.cos(an), r * 1.004 * math.sin(an) + dz))
            k.add(q, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], steel)
    # cockpit
    for a0, a1 in ((0.62, 0.98), (1.02, 1.48), (1.66, 2.12), (2.16, 2.52)):
        v = []
        for a in (a0, (a0 + a1) / 2, a1):
            v += [
                (0.925, 0.0915 * math.cos(a), 0.0915 * math.sin(a) - 0.010),
                (0.85, 0.1375 * math.cos(a), 0.1375 * math.sin(a) - 0.004),
            ]
        k.add(v, [(0, 2, 3, 1), (2, 4, 5, 3)], glass)
    for s in (-1, 1):
        # wings
        w = [
            (0.05, 0.10, -0.075, 0.62),
            (0.04, 0.18, -0.075, 0.58),
            (-0.10, 0.46, -0.050, 0.40),
            (-0.28, 0.82, -0.012, 0.27),
            (-0.42, 1.12, 0.022, 0.165),
        ]
        loft(
            k,
            white,
            [
                section(PROFILE if s > 0 else PROFILE[::-1], c, x, s * y, z, 0.20)
                for x, y, z, c in w
            ],
        )
        loft(
            k,
            coral,
            [
                section(PROFILE if s > 0 else PROFILE[::-1], c, x, s * y, z, 0.16)
                for x, y, z, c in [
                    (-0.42, 1.119, 0.022, 0.166),
                    (-0.455, 1.165, 0.055, 0.145),
                    (-0.52, 1.195, 0.17, 0.085),
                    (-0.555, 1.200, 0.215, 0.05),
                ]
            ],
        )
        k.box(gold, -0.20, s * 0.62, -0.036, 0.02, 0.10, 0.02)
        # tail plane
        loft(
            k,
            white,
            [
                section(PROFILE if s > 0 else PROFILE[::-1], c, x, s * y, z, 0.16)
                for x, y, z, c in [
                    (-0.86, 0.03, 0.085, 0.26),
                    (-0.93, 0.22, 0.10, 0.19),
                    (-1.00, 0.42, 0.115, 0.115),
                ]
            ],
        )
        # engine
        k.at(0.16, s * 0.40, -0.165, ry=math.pi / 2)
        k.lathe(
            white,
            [(0.070, -0.17), (0.084, -0.10), (0.094, 0.02), (0.096, 0.12), (0.090, 0.155)],
            20,
        )
        k.lathe(steel, [(0.090, 0.155), (0.086, 0.172), (0.076, 0.165), (0.074, 0.13)], 20)
        k.lathe(dark, [(0.074, 0.13), (0.074, 0.11), (0, 0.11)], 20)
        k.lathe(steel, [(0.030, 0.11), (0.018, 0.145), (0, 0.16)], 12)
        k.lathe(steel, [(0.070, -0.17), (0.058, -0.17), (0.044, -0.215), (0, -0.24)], 16)
        k.lathe(coral, [(0.0955, 0.06), (0.0972, 0.062), (0.0972, 0.092), (0.0962, 0.094)], 20)
        k.pop()
        k.box(white, 0.10, s * 0.40, -0.09, 0.20, 0.02, 0.06)
    # fin with a sun on it
    fin = [(-0.80, 0.12, 0.34), (-0.875, 0.27, 0.27), (-0.955, 0.43, 0.195), (-1.00, 0.53, 0.145)]
    loft(
        k,
        coral,
        [[(x + (0.5 - t) * c, u * 0.16 * c * 0.55, z) for t, u in PROFILE] for x, z, c in fin],
    )
    loft(
        k,
        white,
        [
            [(x + (0.5 - t) * c, u * 0.16 * c * 0.5, z) for t, u in PROFILE]
            for x, z, c in [(-0.62, 0.165, 0.22), (-0.76, 0.20, 0.34)]
        ],
    )
    for s in (-1, 1):
        q = [
            (-0.925 + 0.058 * math.cos(a), s * 0.0135, 0.335 + 0.058 * math.sin(a))
            for a in [i / 18 * TAU for i in range(18)]
        ]
        k.add(q, [tuple(range(18)) if s < 0 else tuple(range(17, -1, -1))], gold)
    # lights
    k.ball(mat("light red", "#FF3B30", emit=6), -0.53, 1.21, 0.10, 0.012, 6, 4)
    k.ball(mat("light green", "#35E07A", emit=6), -0.53, -1.21, 0.10, 0.012, 6, 4)
    return k.build(38)
