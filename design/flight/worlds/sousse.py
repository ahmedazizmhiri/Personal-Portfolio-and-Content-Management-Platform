"""World: Sousse. The old town by the sea, and a robot that checks invoices."""

import math, random
from island import *
from city import *

R = 8.0
LIVE = ()
SEA = "#1587A8"
rng = random.Random(40)
G = 0.20


def coast(phi):
    return (
        5.1
        + 0.28 * math.sin(phi * 2 - 0.6)
        + 0.20 * math.sin(phi * 5 + 2.2)
        + 0.10 * math.sin(phi * 9 + 1)
        - bay(phi, -1.15, 0.34, 1.35)
        + bay(phi, -1.75, 0.20, 0.55)
        + bay(phi, -0.55, 0.18, 0.45)
    )


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    return (
        0.20 * (1 - math.exp(-s / 0.5))
        + 0.03 * n2(x, y, 1.3, 7) * smooth(0.8, 1.5, s)
        + smooth(0.3, 1.3, s) * (bump(x, y, -2.7, 2.4, 2.2, 0.50) + bump(x, y, 2.6, 2.9, 2.0, 0.38))
    )


def paint(x, y, s, h):
    sand, ochre, grass, dry = shades("#F6D5A2", "#E8BE86", "#94AD52", "#CDBB6A")
    n = n2(x, y, 1.1, 9) * 0.5 + n2(x, y, 4, 2) * 0.2
    c = sand.lerp(ochre, smooth(-0.2, 0.4, n))
    green = smooth(0.12, 0.42, n2(x, y, 0.7, 31) + 0.25 * smooth(1.6, 3.6, math.hypot(x, y)))
    return c.lerp(grass.lerp(dry, smooth(-0.2, 0.4, n)), green * smooth(0.8, 1.3, s))


OLD = lambda: mat("old stone", "#EBC793", rough=0.95, vary=0.12, scale=7)


def merlons(k, m, x, y, z, length, face, s=0.075, gap=0.135):
    """Rounded battlements, as on the Ribat of Sousse."""
    n = max(2, int(length / gap))
    k.at(x, y, z, rz=face)
    for i in range(n):
        u = (i - (n - 1) / 2) * length / n
        o = (
            [(-s * 0.62, 0), (-s * 0.62, s * 0.9)]
            + [
                (
                    math.cos(math.pi - j / 5 * math.pi) * s * 0.62,
                    s * 0.9 + math.sin(j / 5 * math.pi) * s * 0.62,
                )
                for j in range(1, 5)
            ]
            + [(s * 0.62, s * 0.9), (s * 0.62, 0)]
        )
        c = len(o)
        k.add(
            [(u + a, -0.028, b) for a, b in o] + [(u + a, 0.028, b) for a, b in o],
            [tuple(range(c - 1, -1, -1)), tuple(range(c, 2 * c))]
            + [(j, c + j, c + j + 1, j + 1) for j in range(c - 1)],
            m,
        )
    k.pop()


def ribat(k):
    m = OLD()
    k.at(-2.55, 1.15, height(-2.55, 1.6) - 0.05, rz=0.30)
    w, h = 2.0, 0.95
    k.box(m, 0, w / 2, -0.4, w, w, h + 0.4)
    for a in range(4):
        c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
        merlons(
            k,
            m,
            s * w / 2 * 0 + (0 if a % 2 == 0 else (w / 2 - 0.03) * (1 if a == 1 else -1)),
            w / 2 + ((-w / 2 + 0.03) if a == 0 else (w / 2 - 0.03) if a == 2 else 0),
            h,
            w,
            a * math.pi / 2,
        )
    k.box(mat("old floor", "#D9AE78", rough=0.95), 0, w / 2, h - 0.01, w - 0.14, w - 0.14, 0.02)
    for x, y in ((-w / 2, 0), (w / 2, 0), (w / 2, w), (-w / 2, w)):
        if (x, y) == (w / 2, w):
            continue
        k.lathe(
            m,
            [(0.21, -0.4), (0.20, h + 0.02), (0.235, h + 0.05), (0.235, h + 0.12), (0, h + 0.12)],
            14,
            x,
            y,
            0,
        )
        for i in range(7):
            a = i / 7 * TAU
            k.box(m, x + 0.205 * math.cos(a), y + 0.205 * math.sin(a), h + 0.12, 0.07, 0.07, 0.09)
    # the tall round tower
    tx, ty = w / 2 - 0.10, w - 0.10
    k.box(m, tx, ty, -0.4, 0.62, 0.62, h + 0.62)
    k.lathe(
        m,
        [(0.235, 0), (0.205, 1.30), (0.255, 1.36), (0.255, 1.46), (0, 1.46)],
        18,
        tx,
        ty,
        h + 0.20,
    )
    for i in range(9):
        a = i / 9 * TAU
        k.box(m, tx + 0.225 * math.cos(a), ty + 0.225 * math.sin(a), h + 1.66, 0.07, 0.07, 0.09)
    k.lathe(
        m,
        [(0.12, 0), (0.11, 0.30), (0.12, 0.32), (0.10, 0.38), (0.05, 0.44), (0, 0.47)],
        12,
        tx,
        ty,
        h + 1.66,
    )
    k.tube(mat("gold", "#F2B84B", rough=0.3), [(tx, ty, h + 2.12), (tx, ty, h + 2.28)], 0.009, 5)
    for z in (0.55, 1.0):
        opening(k, tx, ty - 0.222, h + z, 0.055, 0.14, dark(), None, True)
    # gate
    k.box(m, 0, -0.06, -0.3, 0.62, 0.16, 1.18)
    k.at(0, -0.142, 0)
    wall_with_arch(
        k, m, 0.62, 0.84, 0.32, 0.58, 0.40, 0.10, mat("gate glow", "#FF9A2E", emit=1.5), 0, 10, 0.2
    )
    k.pop()
    merlons(k, m, 0, -0.06, 0.88, 0.62, 0)
    for x in (-0.68, 0.68):
        opening(k, x, 0, 0.38, 0.07, 0.16, dark(), None, True)
    for i, x in enumerate((-0.35, 0.35)):
        pass
    k.pop()


def medina(k):
    spots = [
        (-4.0, 0.45, 0.55, 0.5, 0.5, 0.5),
        (-3.95, 2.55, 0.6, 0.55, 0.55, 0.4),
        (-1.25, 3.25, 0.62, 0.55, 0.62, 0.1),
        (-0.55, 3.45, 0.55, 0.5, 0.5, 0),
        (0.10, 3.25, 0.62, 0.55, 0.72, -0.05),
        (0.80, 3.45, 0.55, 0.5, 0.48, -0.1),
        (1.45, 3.2, 0.62, 0.55, 0.60, -0.2),
        (-1.9, 3.75, 0.55, 0.5, 0.5, 0.2),
        (2.1, 3.35, 0.56, 0.5, 0.52, -0.3),
        (-0.2, 2.55, 0.60, 0.5, 0.52, 0),
        (0.55, 2.55, 0.55, 0.5, 0.60, -0.05),
        (1.25, 2.45, 0.58, 0.5, 0.46, -0.15),
        (3.0, 2.65, 0.60, 0.55, 0.62, -0.45),
        (3.55, 2.05, 0.56, 0.5, 0.48, -0.6),
        (-3.2, 3.4, 0.58, 0.5, 0.55, 0.35),
    ]
    for i, (x, y, w, d, h, a) in enumerate(spots):
        cube_house(
            k,
            x,
            y,
            height(x, y + d / 2),
            w,
            d,
            h,
            rng,
            a,
            dome=i in (4, 7, 12),
            stairs=i in (2, 10),
            flowers=i % 4 == 0,
        )


def office(k):
    """The travel group: where the invoices came in by hand."""
    k.at(2.55, 0.62, G, rz=-0.62)
    w, d, fh, floors, n = 2.1, 1.0, 0.44, 4, 6
    h = floors * fh + 0.12
    k.box(wall(), 0, d / 2, -0.3, w, d, h + 0.3)
    for face, sx, sy, W, c in (
        (0, 0, 0, w, n),
        (math.pi / 2, w / 2, d / 2, d, 3),
        (-math.pi / 2, -w / 2, d / 2, d, 3),
        (math.pi, 0, d, w, n),
    ):
        k.at(sx, sy, 0, rz=face)
        for j in range(floors):
            for i in range(c):
                x = (i - (c - 1) / 2) * W / c
                opening(
                    k,
                    x,
                    0,
                    0.10 + j * fh,
                    W / c * 0.68,
                    0.27,
                    pane(rng, 0.72),
                    trim(),
                    False,
                    sill=False,
                )
            k.box(
                mat("band", "#FFC24B", rough=0.6) if j == floors - 1 else trim(),
                0,
                -0.012,
                (j + 1) * fh + 0.015,
                W + 0.05,
                0.05,
                0.05,
            )
        k.pop()
    k.box(stone(), 0, d / 2, h - 0.02, w - 0.1, d - 0.1, 0.03)
    gold = mat("sun sign", "#FFB52E", emit=2.6)
    k.tag = 0.25
    k.at(0, 0.10, h + 0.42)
    k.at(rx=math.pi / 2)
    k.lathe(gold, [(0, -0.03), (0.21, -0.03), (0.21, 0.03), (0, 0.03)], 24)
    k.pop()
    for i in range(12):
        a = i / 12 * TAU
        k.at(math.cos(a) * 0.31, 0, math.sin(a) * 0.31, ry=-a)
        k.box(gold, 0, 0, -0.022, 0.11, 0.05, 0.044)
        k.pop()
    k.pop()
    k.tag = 0
    k.box(mat("steel", "#C9CEDD", rough=0.3), 0, 0.10, h, 0.05, 0.05, 0.22)
    k.pop()


BELT_A, BELT_B = 1.72, 1.02
BELT_Y = -1.05


def belt_point(t):
    a = t * TAU
    return BELT_A * math.cos(a), BELT_Y + BELT_B * math.sin(a)


def belt(k):
    """An oval belt around the robot, with four travel agencies sending their papers."""
    dk, side, leg = (
        mat("belt", "#3A3560", rough=0.8),
        mat("belt side", "#FF6F52", rough=0.45),
        mat("steel", "#C9CEDD", rough=0.3),
    )
    n = 72
    z = G + 0.36
    ins, out = [], []
    for i in range(n):
        x, y = belt_point(i / n)
        x2, y2 = belt_point((i + 1) / n)
        d = Vector((x2 - x, y2 - y)).normalized()
        s = Vector((d.y, -d.x))
        ins.append((x - s.x * 0.15, y - s.y * 0.15))
        out.append((x + s.x * 0.15, y + s.y * 0.15))

    def band(m, a, b, z0, z1):
        N = len(a)
        k.add(
            [(x, y, z1) for x, y in a]
            + [(x, y, z1) for x, y in b]
            + [(x, y, z0) for x, y in a]
            + [(x, y, z0) for x, y in b],
            [(i, N + i, N + (i + 1) % N, (i + 1) % N) for i in range(N)]
            + [(N + i, 3 * N + i, 3 * N + (i + 1) % N, N + (i + 1) % N) for i in range(N)]
            + [(2 * N + i, i, (i + 1) % N, 2 * N + (i + 1) % N) for i in range(N)],
            m,
        )

    wide = lambda a, b, q: [(x + (x - u) * q, y + (y - v) * q) for (x, y), (u, v) in zip(a, b)]
    band(dk, ins, out, z - 0.05, z)
    band(side, wide(ins, out, 0.13), ins, z - 0.085, z + 0.025)
    band(side, out, wide(out, ins, 0.13), z - 0.085, z + 0.025)
    for i in range(0, n, 9):
        for p in (ins[i], out[i]):
            k.tube(leg, [(p[0], p[1], G - 0.02), (p[0], p[1], z - 0.06)], 0.016, 6)
    k.disc(
        stone(), [(x * 2.25, BELT_Y + y * 1.55) for x, y in circle(1, 60)], G + 0.02, 9, wall=0.2
    )
    # four agencies
    for i, (t, c) in enumerate(
        ((0.02, "#FF6F52"), (0.155, "#FFC24B"), (0.345, "#1FA3B5"), (0.48, "#8E5CC4"))
    ):
        x, y = belt_point(t)
        a = math.atan2((y - BELT_Y) / BELT_B, x / BELT_A)
        px, py = x + math.cos(a) * 0.55, y + math.sin(a) * 0.50
        k.at(px, py, G + 0.03, rz=a - math.pi / 2)
        m = mat("kiosk" + c, c, rough=0.5)
        k.box(wall(), 0, 0.10, 0, 0.52, 0.34, 0.52, 0.01)
        k.box(m, 0, 0.10, 0.52, 0.60, 0.42, 0.07, 0.012)
        k.tag = 0.1 + i * 0.15
        k.box(warm(), 0, -0.072, 0.16, 0.34, 0.012, 0.22)
        k.tag = 0
        awning(k, 0, -0.075, 0.50, 0.54, 0.15, c, "#FFF6E8", 7, 0.07)
        k.box(m, 0, -0.10, 0.11, 0.42, 0.10, 0.03)
        k.pop()
    # two trays: checked, and the few that need a person
    for x, y, c, h in ((-0.72, -2.62, "#19B7A6", 0.34), (0.72, -2.62, "#FF5D47", 0.07)):
        m = mat("tray" + c, c, rough=0.45)
        k.at(x, y, G + 0.03)
        k.box(m, 0, 0, 0, 0.52, 0.40, 0.10, 0.01)
        k.box(m, 0, 0.20, 0.10, 0.52, 0.02, 0.16)
        for i in range(int(h / 0.012)):
            k.at(
                rng.uniform(-0.015, 0.015),
                rng.uniform(-0.015, 0.015),
                0.10 + i * 0.012,
                rz=rng.uniform(-0.09, 0.09),
            )
            k.box(mat("paper", "#FFFBF0", rough=0.95), 0, 0, 0, 0.40, 0.29, 0.011)
            k.pop()
        w = mat("ui white", "#FFFFFF", emit=0.8)
        if c == "#19B7A6":
            k.tube(
                w, [(-0.05, -0.206, 0.05), (-0.01, -0.206, 0.02), (0.07, -0.206, 0.085)], 0.010, 5
            )
        else:
            k.box(w, 0, -0.205, 0.040, 0.02, 0.012, 0.05)
            k.box(w, 0, -0.205, 0.016, 0.02, 0.012, 0.014)
        k.pop()


def nature(k):
    for i, (x, y) in enumerate(
        [
            (-2.6, -0.75),
            (-3.3, -0.35),
            (2.55, -1.55),
            (3.35, -0.85),
            (3.95, 0.15),
            (-1.95, -2.75),
            (2.05, -2.55),
            (-4.35, -0.45),
            (4.2, 1.2),
            (-0.1, 4.5),
            (-2.9, -2.1),
            (1.35, 1.35),
            (-0.95, 1.15),
        ]
    ):
        palm(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.75, 1.25),
            (rng.uniform(-0.2, 0.2), rng.uniform(-0.15, 0.1)),
            rng,
            10,
            rng.uniform(0.46, 0.6),
        )
    for i, (x, y) in enumerate(
        [(-4.5, 1.4), (4.35, 2.3), (-2.4, 4.3), (1.4, 4.3), (3.0, 3.6), (-0.9, 4.2), (0.55, 1.55)]
    ):
        olive(k, x, y, height(x, y) - 0.02, rng.uniform(0.42, 0.6), i)
    for i in range(40):
        a, q = rng.random() * TAU, rng.uniform(2.6, 4.6)
        x, y = q * math.cos(a), q * math.sin(a)
        if (
            coast(a) - q < 1.0
            or (abs(x + 2.4) < 1.4 and 0.9 < y < 3.4)
            or (abs(x) < 2.5 and 2.2 < y < 4.1)
            or (abs(x) < 2.35 and y < 0.7)
            or math.hypot(x - 2.8, y - 1.0) < 1.3
        ):
            continue
        bush(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.06, 0.13),
            seed=i,
            flowers=("#E8357F", None, "#FFC24B", None)[i % 4],
            rng=rng,
        )
    for x, y in (
        (-2.35, -1.6),
        (2.3, -0.55),
        (-1.1, 0.55),
        (1.15, 0.60),
        (-2.35, -0.05),
        (0, -2.85),
        (3.45, 0.35),
        (0.15, 1.55),
    ):
        lamp(k, x, y, max(height(x, y), G), 0.40)
    wood = mat("deck wood", "#C98F56", rough=0.7, vary=0.15, scale=30)
    a = -1.15
    q = coast(a)
    k.at(0, 0, 0, rz=a)
    for i in range(24):
        k.box(wood, q - 0.45 + i * 0.072, 0.18, 0.085, 0.064, 0.24, 0.018)
    for i in range(6):
        for e in (0.07, 0.29):
            k.tube(wood, [(q - 0.35 + i * 0.29, e, -0.6), (q - 0.35 + i * 0.29, e, 0.19)], 0.016, 6)
    k.pop()
    for i, (t, e, c) in enumerate(
        (
            (0.55, -0.18, "#2A6FD0"),
            (0.95, -0.16, "#19B7A6"),
            (0.62, 0.52, "#FF6F52"),
            (1.05, 0.50, "#2A6FD0"),
        )
    ):
        rowboat(
            k,
            (q + t) * math.cos(a) - e * math.sin(a),
            (q + t) * math.sin(a) + e * math.cos(a),
            0.01,
            a - math.pi / 2,
            1.15,
            c,
        )
    sailboat(k, -3.4, -4.75, 0.02, 0.7, 0.9, "#FFF8EC", "#1F6FC4")
    sailboat(k, 4.75, -3.6, 0.02, -0.7, 0.85)
    sailboat(k, 5.95, 1.0, 0.02, 2.0, 0.8, "#FFF8EC", "#FFC24B")
    sailboat(k, -5.95, 0.6, 0.02, -1.4, 0.85)
    for i, (x, y, r) in enumerate(
        [
            (4.4, -1.35, 0.2),
            (-4.6, -1.05, 0.2),
            (-3.35, -2.95, 0.16),
            (2.2, 4.6, 0.22),
            (-1.6, 4.8, 0.18),
        ]
    ):
        rock(k, x, y, height(x, y), r, i)


def build():
    parts = {"land": ground("land", coast, height, paint)}
    for name, part in (
        ("ribat", ribat),
        ("medina", medina),
        ("office", office),
        ("belt", belt),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    return parts
