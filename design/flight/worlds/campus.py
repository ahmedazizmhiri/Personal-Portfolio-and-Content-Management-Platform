"""World: e-learning. A laptop the size of a school, seats in front of it, and an assistant that answers."""

import math, random
from island import *
from city import *
import carthage

R = 8.0
LIVE = ()
SEA = "#1587A8"
rng = random.Random(41)
G = 0.20


def coast(phi):
    return (
        5.0
        + 0.28 * math.sin(phi * 2 + 2.0)
        + 0.18 * math.sin(phi * 5 + 0.4)
        + 0.10 * math.sin(phi * 9 - 1)
        - bay(phi, -1.15, 0.4, 1.0)
        + bay(phi, -2.3, 0.4, 0.3)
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
            bump(x, y, -3.4, 1.9, 1.7, 0.7)
            + bump(x, y, 3.5, 2.0, 1.6, 0.6)
            + bump(x, y, 0.2, 3.9, 1.5, 0.5)
        )
    )


def paint(x, y, s, h):
    sand, grass, light = shades("#F6D5A2", "#7FA548", "#B8C45E")
    n = n2(x, y, 1.1, 9) * 0.5 + n2(x, y, 4, 2) * 0.2
    return sand.lerp(grass.lerp(light, smooth(-0.25, 0.4, n)), smooth(0.55, 1.0, s + n * 0.7))


def rounded(w, h, r, n=5):
    out = []
    for cx, cy, a0 in (
        (w / 2 - r, h / 2 - r, 0),
        (-w / 2 + r, h / 2 - r, 1),
        (-w / 2 + r, -h / 2 + r, 2),
        (w / 2 - r, -h / 2 + r, 3),
    ):
        out += [
            (
                cx + r * math.cos((a0 + i / n) * math.pi / 2),
                cy + r * math.sin((a0 + i / n) * math.pi / 2),
            )
            for i in range(n + 1)
        ]
    return out


def slab(k, m, x, y, w, h, r, z, t):
    k.poly(m, [(x + a, y + b) for a, b in rounded(w, h, r)], z, t)


def laptop(k):
    shell = mat("shell", "#E9ECF6", rough=0.35)
    dark = mat("keys", "#3A3F6B", rough=0.7)
    bezel = mat("bezel", "#23264D", rough=0.4)
    k.at(-0.25, 0.35, G + 0.02)
    slab(k, shell, 0, 0, 3.7, 2.35, 0.16, 0, 0.13)
    slab(k, mat("well", "#C9CFE6", rough=0.6), 0, 0.28, 3.3, 1.35, 0.06, 0.13, 0.006)
    for j in range(5):
        n = 13
        for i in range(n):
            if j == 0 and 3 <= i <= 8:
                continue
            slab(k, dark, (i - 6) * 0.245, 0.28 + (j - 2) * 0.255, 0.205, 0.21, 0.035, 0.136, 0.035)
    slab(k, dark, -0.12, 0.28 - 0.51, 1.42, 0.21, 0.035, 0.136, 0.035)
    slab(k, mat("pad", "#D8DDEE", rough=0.45), 0, -0.80, 1.15, 0.56, 0.06, 0.13, 0.006)
    # the screen leans back; its picture is a lesson
    k.at(0, 1.13, 0.13, rx=math.radians(78))
    W, H = 3.7, 2.45
    k.at(0, H / 2, 0)
    slab(k, shell, 0, 0, W, H, 0.16, -0.09, 0.08)
    slab(k, bezel, 0, 0, W - 0.06, H - 0.06, 0.14, -0.012, 0.012)
    k.tag = 0.1
    paper = mat("screen paper", "#FFF1E2", emit=0.95)
    violet = mat("screen violet", "#6A3FC4", emit=1.1)
    rose = mat("screen rose", "#FF6E86", emit=1.2)
    teal = mat("screen teal", "#18B7B0", emit=1.1)
    pale = mat("screen pale", "#E6CFEF", emit=0.9)
    white = mat("screen white", "#FFFFFF", emit=1.35)
    slab(k, paper, 0, 0, W - 0.24, H - 0.24, 0.05, 0, 0.004)
    slab(k, violet, 0, H / 2 - 0.25, W - 0.24, 0.26, 0.05, 0.004, 0.004)
    (
        letters(k, "SkillHub", white, -1.18, H / 2 - 0.315, 0.010, 0.17, 0.003, face=1)
        if False
        else None
    )
    for i in range(3):
        slab(k, white, 1.05 + i * 0.2, H / 2 - 0.25, 0.10, 0.10, 0.05, 0.009, 0.003)
    slab(k, white, -1.25, H / 2 - 0.25, 0.62, 0.09, 0.045, 0.009, 0.003)
    slab(k, rose, -0.52, 0.02, 2.05, 1.30, 0.07, 0.006, 0.006)
    k.at(-0.52, 0.02, 0.013)
    k.lathe(white, [(0, 0.006), (0.30, 0.006), (0.30, 0)], 28)
    k.add([(-0.10, -0.15, 0.012), (0.17, 0, 0.012), (-0.10, 0.15, 0.012)], [(0, 1, 2)], violet)
    k.pop()
    slab(k, pale, -0.52, -0.80, 2.05, 0.09, 0.045, 0.006, 0.004)
    slab(k, teal, -0.90, -0.80, 1.29, 0.09, 0.045, 0.011, 0.004)
    k.at(-0.25, -0.80, 0.012)
    k.lathe(white, [(0, 0.008), (0.085, 0.008), (0.085, 0)], 18)
    k.pop()
    for i, m in enumerate((teal, teal, violet, pale, pale)):
        y = 0.55 - i * 0.30
        k.at(0.80, y, 0.006)
        k.lathe(m, [(0, 0.006), (0.075, 0.006), (0.075, 0)], 18)
        k.pop()
        slab(k, pale, 1.24, y + 0.035, 0.62, 0.055, 0.027, 0.006, 0.004)
        slab(k, pale, 1.14, y - 0.055, 0.42, 0.045, 0.022, 0.006, 0.004)
        if i < 2:
            k.tube(
                white,
                [
                    (0.80 - 0.035, y, 0.016),
                    (0.80 - 0.008, y - 0.028, 0.016),
                    (0.80 + 0.04, y + 0.03, 0.016),
                ],
                0.008,
                5,
            )
    k.tag = 0
    k.pop()
    k.pop()
    k.pop()


def bubbles(k):
    """The assistant: a question, and an answer taken from the documents."""
    white = mat("bubble", "#FFFFFF", emit=0.45)
    rose = mat("bubble rose", "#FF6E86", emit=0.55)
    violet = mat("bubble dots", "#5B32B8", emit=0.5)
    pale = mat("bubble lines", "#FFE3E8", emit=0.8)
    k.tag = 0.35
    k.at(2.45, 0.75, 2.05, rx=math.radians(86), rz=-0.22)
    slab(k, white, 0, 0, 1.25, 0.72, 0.22, 0, 0.16)
    k.poly(white, [(-0.42, -0.30), (-0.18, -0.34), (-0.52, -0.62)], 0.02, 0.12)
    for i in range(3):
        k.at(-0.28 + i * 0.28, 0, 0.16)
        k.lathe(violet, [(0, 0.05), (0.045, 0.04), (0.075, 0)], 16)
        k.pop()
    k.pop()
    k.at(2.75, 0.35, 1.05, rx=math.radians(86), rz=-0.30)
    slab(k, rose, 0, 0, 1.45, 0.74, 0.20, 0, 0.16)
    k.poly(rose, [(0.30, -0.34), (0.52, -0.30), (0.62, -0.60)], 0.02, 0.12)
    for i, w in enumerate((1.05, 0.88, 0.60)):
        slab(k, pale, -0.52 + w / 2, 0.18 - i * 0.18, w, 0.075, 0.037, 0.16, 0.012)
    k.pop()
    k.tag = 0


def seats(k):
    cols = ("#FF6F52", "#FFC24B", "#17A2B5", "#1F6FC4", "#E8357F")
    for row, (q, n) in enumerate(((2.45, 5), (3.20, 6))):
        for i in range(n):
            a = -math.pi / 2 + (i - (n - 1) / 2) * (0.235 if row else 0.27)
            x, y = -0.25 + q * math.cos(a), 0.15 + q * math.sin(a)
            if coast(math.atan2(y, x)) - math.hypot(x, y) < 0.5:
                continue
            c = cols[(i + row * 2) % 5]
            z = height(x, y)
            k.lathe(
                mat("pouf" + c, c, rough=0.9),
                [(0, 0.02), (0.15, 0.0), (0.19, 0.06), (0.185, 0.15), (0.13, 0.20), (0, 0.205)],
                16,
                x,
                y,
                z,
            )
    path(
        k, stone(), curve([(-0.25, -1.0), (-0.25, -1.9), (-0.05, -2.9), (0.1, -3.7)]), 0.34, height
    )


def books(k):
    k.at(-5.0, 0.25, 0)
    carthage.books(k)
    k.pop()


def nature(k):
    for i, (x, y, h) in enumerate(
        [
            (-3.55, 1.9, 1.15),
            (-2.9, 2.6, 0.95),
            (3.5, 2.1, 1.15),
            (2.9, 2.9, 0.95),
            (4.05, 1.1, 0.85),
            (-4.2, 0.95, 0.85),
            (-1.3, 3.3, 0.9),
            (1.3, 3.5, 1.0),
            (0.1, 4.0, 1.1),
            (3.95, -1.55, 0.8),
            (-3.75, -2.0, 0.8),
        ]
    ):
        tree(k, x, y, height(x, y) - 0.03, h, seed=i, rng=rng)
    for i, (x, y) in enumerate([(-2.0, 3.1), (2.2, 3.4), (0.7, 3.2), (-0.6, 4.3), (4.3, 0.3)]):
        cypress(k, x, y, height(x, y) - 0.03, rng.uniform(0.8, 1.15))
    for i in range(54):
        a, q = rng.random() * TAU, rng.uniform(2.0, 4.5)
        x, y = q * math.cos(a), q * math.sin(a)
        if (
            coast(a) - q < 0.8
            or abs(x + 0.25) < 2.05
            and -0.95 < y < 1.75
            or abs(x) < 0.4
            and y < 0
            or math.hypot(x + 2.45, y + 0.35) < 1.15
        ):
            continue
        bush(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.06, 0.13),
            seed=i,
            flowers=("#E8357F", None, "#FFC24B", "#FFFFFF")[i % 4],
            rng=rng,
        )
    for x, y in (
        (-1.1, -1.75),
        (0.75, -1.75),
        (-2.45, 0.95),
        (2.0, -0.6),
        (0.6, -3.4),
        (-0.55, -3.35),
    ):
        lamp(k, x, y, height(x, y), 0.36)
    for i, (x, y, r) in enumerate(
        [(4.6, -0.6, 0.2), (-4.6, -0.9, 0.18), (-2.4, -3.9, 0.16), (3.0, 3.8, 0.2)]
    ):
        rock(k, x, y, height(x, y), r, i)
    a = -1.15
    q = coast(a)
    rowboat(k, (q + 0.3) * math.cos(a), (q + 0.3) * math.sin(a), 0.01, 0.3, 1.15, "#2A6FD0")
    rowboat(
        k, (q + 0.5) * math.cos(a - 0.16), (q + 0.5) * math.sin(a - 0.16), 0.01, 0.7, 1.1, "#FF6F52"
    )
    sailboat(k, -4.5, -4.0, 0.02, 0.8, 0.95, "#FFF8EC", "#1F6FC4")
    sailboat(k, 3.4, -5.2, 0.02, -0.6, 0.85)
    sailboat(k, 6.0, -0.4, 0.02, 2.0, 0.8, "#FFF8EC", "#FFC24B")
    sailboat(k, -5.9, 1.6, 0.02, -1.4, 0.85)


def build():
    parts = {"land": ground("land", coast, height, paint)}
    for name, part in (
        ("laptop", laptop),
        ("bubbles", bubbles),
        ("seats", seats),
        ("books", books),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    return parts
