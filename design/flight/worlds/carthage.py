"""World: Tunis. The columns of Carthage become a chart, beside the white village and the university."""

import math, random
from island import *
from city import *

R = 8.0
LIVE = ()
SEA = "#1587A8"
rng = random.Random(22)
G = 0.20


def coast(phi):
    return (
        5.05
        + 0.30 * math.sin(phi * 2 + 1.0)
        + 0.18 * math.sin(phi * 5 + 0.4)
        + 0.10 * math.sin(phi * 9 - 1)
        - bay(phi, -2.05, 0.42, 1.25)
        + bay(phi, -1.0, 0.30, 0.35)
    )


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    h = 0.20 * (1 - math.exp(-s / 0.5)) + 0.03 * n2(x, y, 1.3, 7) * smooth(0.8, 1.5, s)
    h += smooth(0.3, 1.3, s) * (
        bump(x, y, -2.75, 1.75, 2.0, 1.15) + bump(x, y, -3.3, 0.5, 1.3, 0.40)
    )  # village hill
    m = bump(x, y, 2.35, 3.15, 1.65, 1.75) + bump(x, y, 3.35, 2.35, 1.30, 1.35)
    h += (
        smooth(0.1, 1.0, s) * m * (1 + 0.22 * n2(x, y, 2.2, 3) + 0.10 * n2(x, y, 5, 1))
    )  # Boukornine
    return h


def paint(x, y, s, h):
    sand, grass, dry, rock, violet = shades("#F6D5A2", "#8FAE4E", "#D3BC68", "#C08A6A", "#8A6F9E")
    n = n2(x, y, 1.1, 9) * 0.5 + n2(x, y, 4, 2) * 0.2
    c = sand.lerp(grass.lerp(dry, smooth(-0.25, 0.4, n)), smooth(0.8, 1.25, s + n * 0.9))
    m = bump(x, y, 2.35, 3.15, 1.75, 1) + bump(x, y, 3.35, 2.35, 1.4, 1)
    return c.lerp(rock.lerp(violet, smooth(0.9, 1.9, h)), smooth(0.25, 0.7, m))


def village(k):
    spots = [
        (-3.45, 0.55, 0.62, 0.55, 0.62, 0.25),
        (-2.75, 0.30, 0.70, 0.55, 0.50, 0.05),
        (-3.75, 1.35, 0.60, 0.55, 0.70, 0.35),
        (-2.95, 1.10, 0.75, 0.60, 0.66, 0.10),
        (-2.15, 1.00, 0.58, 0.55, 0.52, -0.10),
        (-3.35, 1.95, 0.66, 0.55, 0.62, 0.20),
        (-2.55, 1.85, 0.72, 0.60, 0.85, 0.02),
        (-1.80, 1.75, 0.56, 0.50, 0.50, -0.20),
        (-2.95, 2.70, 0.62, 0.50, 0.55, 0.10),
        (-2.05, 2.55, 0.60, 0.55, 0.62, -0.15),
        (-4.15, 0.15, 0.50, 0.45, 0.45, 0.40),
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
            dome=i in (2, 6, 8),
            stairs=i in (1, 5),
            flowers=i in (0, 3, 4, 7),
        )
    # minaret-like watch tower of the lighthouse
    x, y = -3.75, 2.55
    z = height(x, y)
    k.box(wall(), x, y, z - 0.2, 0.34, 0.34, 1.35)
    k.box(trim(), x, y, z + 1.15, 0.42, 0.42, 0.04)
    k.box(wall(), x, y, z + 1.19, 0.22, 0.22, 0.30)
    k.lathe(
        mat("dome#17A2B5", "#17A2B5", rough=0.45),
        [(0.12, 0), (0.10, 0.07), (0.05, 0.12), (0, 0.14)],
        12,
        x,
        y,
        z + 1.49,
    )
    k.ball(mat("lamp glow", "#FFC070", emit=5), x, y - 0.12, z + 1.34, 0.05, 8, 6)
    path(
        k,
        stone(),
        curve([(-1.1, -0.35), (-1.9, 0.15), (-2.35, 0.75), (-2.6, 1.55), (-2.3, 2.35)]),
        0.20,
        height,
    )


def university(k):
    """Two floors of arches and a dome."""
    k.at(0.35, 1.55, G)
    w, d, h = 3.3, 1.0, 1.02
    bw = 0.33
    n = 10
    k.box(stone(), 0, -0.10, -0.12, w + 0.5, 0.5, 0.14)
    for j in range(2):
        for i in range(n):
            k.at((i - (n - 1) / 2) * bw, 0, j * 0.47 + 0.02)
            k.tag = rng.random()
            wall_with_arch(k, wall(), bw, 0.47, 0.215, 0.37, 0.26, 0.14, pane(rng, 0.75), 0, 7, 0)
            k.pop()
        k.box(trim(), 0, -0.012, (j + 1) * 0.47, w + 0.04, 0.04, 0.03)
    k.box(wall(), 0, d / 2 + 0.14, -0.1, w, d - 0.28, h + 0.1)
    k.box(wall(), -w / 2 + 0.06, d / 2, -0.1, 0.12, d, h + 0.1)
    k.box(wall(), w / 2 - 0.06, d / 2, -0.1, 0.12, d, h + 0.1)
    for y in (0.03, d - 0.03):
        k.box(wall(), 0, y, h - 0.02, w + 0.06, 0.06, 0.13)
        k.box(trim(), 0, y, h + 0.10, w + 0.09, 0.09, 0.02)
    k.box(wall(), 0, 0.05, 0, 0.92, 0.24, 1.38, 0.01)
    k.box(trim(), 0, 0.05, 1.38, 1.0, 0.30, 0.04)
    k.at(0, -0.072, 0)
    wall_with_arch(
        k,
        wall(),
        0.84,
        1.30,
        0.46,
        0.92,
        0.62,
        0.06,
        mat("gate glow", "#FF9A2E", emit=1.5),
        0,
        12,
        0.2,
    )
    k.pop()
    letters(k, "IHEC", blue(), 0, -0.078, 1.10, 0.16, 0.02)
    r = 0.36
    k.lathe(
        wall(), [(r * 1.08, 0), (r * 1.08, 0.14), (r * 1.12, 0.15), (r, 0.17)], 20, 0, 0.42, 1.40
    )
    k.lathe(
        mat("dome#17A2B5", "#17A2B5", rough=0.45),
        [
            (r * math.cos(t), 0.17 + r * 1.02 * math.sin(t))
            for t in [i / 8 * math.pi / 2 for i in range(8)]
        ]
        + [(0, 0.17 + r * 1.06)],
        20,
        0,
        0.42,
        1.40,
    )
    k.tube(mat("gold", "#F2B84B", rough=0.3), [(0, 0.42, 1.40 + 0.53), (0, 0.42, 2.12)], 0.009, 5)
    for i in range(6):
        a = i * math.pi / 3
    k.pop()


HEIGHTS = (0.62, 0.88, 0.76, 1.18, 1.42, 1.86, 2.30)


def chart(k):
    """Seven columns, each taller than the last: the baths of Antoninus as a bar chart."""
    k.disc(
        stone(), [(x * 1.0, y) for x, y in circle(1.62, 48, -0.02, -1.28)], G + 0.05, 8, wall=0.2
    )
    for r in (1.45, 1.05):
        o = circle(r, 48, -0.02, -1.28)
        i2 = circle(r - 0.035, 48, -0.02, -1.28)
        k.add(
            [(x, y, G + 0.056) for x, y in o] + [(x, y, G + 0.056) for x, y in i2],
            [(i, (i + 1) % 48, 48 + (i + 1) % 48, 48 + i) for i in range(48)],
            mat("inlay", "#E09A62", rough=0.8),
        )
    gold = mat("data", "#FFB02E", emit=3.0)
    pts = []
    for i, h in enumerate(HEIGHTS):
        x = -1.14 + i * 0.375
        y = -1.28 + 0.16 * math.cos((i - 3) * 0.5)
        column(k, x, y, G + 0.05, h, 0.095)
        k.tag = 0.1 + i * 0.11
        k.lathe(gold, [(0.125, 0), (0.135, 0.012), (0.125, 0.024)], 14, x, y, G + 0.05 + h - 0.245)
        p = (x, y, G + 0.05 + h + 0.22)
        pts.append(p)
        k.ball(gold, *p, 0.055, 10, 8)
    k.tag = 0.3
    for a, b in zip(pts, pts[1:]):
        k.tube(gold, [a, b], 0.014, 6)
    a, b = Vector(pts[-2]), Vector(pts[-1])
    k.tag = 0
    for x, y, h, tilt in ((-1.55, -0.62, 0.34, 0), (1.62, -0.72, 0.50, 0), (-1.72, -1.62, 0.22, 0)):
        column(k, x, y, G + 0.02, h + 0.2, 0.095)
    k.at(1.35, -2.05, G + 0.11, rz=0.5, ry=math.pi / 2)
    k.lathe(
        mat("marble", "#F6E4CB", rough=0.8, vary=0.10, scale=8),
        [(0, -0.3), (0.095, -0.3), (0.095, 0.3), (0, 0.3)],
        14,
    )
    k.pop()


def books(k):
    """What a student carries, at the size it feels."""
    k.at(2.55, -0.62, G + 0.02, rz=0.32)
    pal = [
        ("#1F6FC4", 0.30, 1.30, 0),
        ("#FF6F52", 0.24, 1.18, 0.16),
        ("#FFC24B", 0.28, 1.10, -0.13),
        ("#17A2B5", 0.22, 0.98, 0.22),
    ]
    z = 0
    for c, t, w, a in pal:
        k.at(0, 0, z, rz=a)
        m = mat("book" + c, c, rough=0.6)
        page = mat("pages", "#FFF3DC", rough=0.95, vary=0.06, scale=40)
        d = w * 0.72
        k.box(m, 0, 0, 0, w, d, 0.03)
        k.box(m, 0, 0, t - 0.03, w, d, 0.03)
        k.box(page, 0.015, 0, 0.03, w - 0.07, d - 0.05, t - 0.06)
        k.at(-w / 2 + 0.012, 0, t / 2, rx=math.pi / 2)
        k.lathe(m, [(t / 2, -d / 2), (t / 2, d / 2)], 14)
        k.pop()
        k.box(
            mat("gold", "#F2B84B", rough=0.3),
            -w / 2 - t * 0.28,
            0,
            t * 0.5 - 0.02,
            0.012,
            d * 0.55,
            0.04,
        )
        k.pop()
        z += t
    cap = mat("cap", "#2B2A5E", rough=0.7)
    k.at(0.04, 0, z, rz=0.45)
    k.lathe(cap, [(0.27, 0), (0.29, 0.15), (0, 0.15)], 18)
    k.box(cap, 0, 0, 0.15, 0.86, 0.86, 0.035)
    gold = mat("gold", "#F2B84B", rough=0.3)
    k.ball(gold, 0, 0, 0.195, 0.03, 8, 5)
    k.tube(
        gold,
        [(0, 0, 0.195), (0.25, -0.22, 0.20), (0.44, -0.40, 0.185), (0.455, -0.415, 0.02)],
        0.010,
        5,
    )
    k.lathe(gold, [(0.012, 0.02), (0.028, -0.10), (0, -0.11)], 8, 0.455, -0.415, 0)
    k.pop()
    k.pop()


def nature(k):
    for i, (x, y) in enumerate(
        [
            (-1.55, -2.55),
            (1.2, -2.75),
            (2.3, -2.35),
            (3.2, -1.75),
            (3.95, -0.75),
            (-4.25, -0.55),
            (-2.35, -0.55),
            (4.35, 0.55),
            (-0.45, 3.6),
            (-4.6, 1.0),
        ]
    ):
        palm(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.75, 1.2),
            (rng.uniform(-0.2, 0.2), rng.uniform(-0.15, 0.1)),
            rng,
            10,
            rng.uniform(0.46, 0.58),
        )
    for i, (x, y) in enumerate(
        [
            (-1.75, 0.95),
            (-1.5, 1.35),
            (2.25, 1.25),
            (2.35, 1.75),
            (-4.3, 1.9),
            (-1.35, 3.1),
            (-4.05, 2.95),
            (0.1, 3.0),
            (0.55, 3.1),
            (1.0, 3.0),
        ]
    ):
        cypress(k, x, y, height(x, y) - 0.03, rng.uniform(0.75, 1.15))
    for i, (x, y) in enumerate(
        [
            (3.35, 0.15),
            (3.9, 0.2),
            (3.55, 0.75),
            (2.95, 0.75),
            (4.2, 1.1),
            (-0.7, 3.35),
            (0.35, 3.75),
            (-3.2, -0.45),
            (-3.55, -0.95),
            (1.95, 0.55),
            (3.4, -1.05),
        ]
    ):
        olive(k, x, y, height(x, y) - 0.02, rng.uniform(0.42, 0.6), i)
    for i in range(46):
        a, q = rng.random() * TAU, rng.uniform(1.9, 4.5)
        x, y = q * math.cos(a), q * math.sin(a)
        if (
            coast(a) - q < 1.0
            or abs(x - 0.35) < 1.95
            and 1.2 < y < 2.75
            or math.hypot(x - 2.55, y + 0.62) < 1.1
            or math.hypot(x, y + 1.28) < 1.75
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
        (-1.35, -0.10),
        (1.45, -0.15),
        (-0.6, 0.55),
        (1.25, 0.55),
        (-1.95, 0.55),
        (-2.65, 1.35),
        (0.95, -2.65),
        (-1.0, -2.75),
    ):
        lamp(k, x, y, height(x, y), 0.36)
    for i, (x, y, r) in enumerate(
        [
            (4.55, -1.0, 0.2),
            (4.3, -1.5, 0.14),
            (-4.7, -1.1, 0.2),
            (-3.3, -2.9, 0.16),
            (2.0, 4.6, 0.22),
            (-1.3, 4.7, 0.18),
            (4.6, 2.0, 0.2),
        ]
    ):
        rock(k, x, y, height(x, y), r, i)
    a = -2.05
    q = coast(a)
    rowboat(k, (q + 0.35) * math.cos(a), (q + 0.35) * math.sin(a), 0.01, 0.6, 1.15, "#2A6FD0")
    rowboat(
        k,
        (q + 0.55) * math.cos(a - 0.16),
        (q + 0.55) * math.sin(a - 0.16),
        0.01,
        0.95,
        1.1,
        "#FFFFFF",
    )
    rowboat(
        k,
        (q + 0.2) * math.cos(a + 0.15),
        (q + 0.2) * math.sin(a + 0.15),
        0.02,
        0.3,
        1.05,
        "#17A2B5",
    )
    sailboat(k, -4.35, -4.05, 0.02, 0.8, 0.95, "#FFF8EC", "#1F6FC4")
    sailboat(k, 1.4, -5.75, 0.02, -0.6, 0.85)
    sailboat(k, 6.0, -0.4, 0.02, 2.0, 0.8, "#FFF8EC", "#FFC24B")
    sailboat(k, -5.9, 1.6, 0.02, -1.4, 0.85)


def build():
    parts = {"land": ground("land", coast, height, paint)}
    for name, part in (
        ("village", village),
        ("university", university),
        ("chart", chart),
        ("books", books),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    return parts
