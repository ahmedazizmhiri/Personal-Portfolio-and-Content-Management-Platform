"""World: London. Rain clears over a travel agency that starts again."""

import math, random
from island import *
from city import *

R = 8.0
LIVE = ()
SEA = "#2A6F94"
rng = random.Random(44)
G = 0.20
THAMES = curve(
    [
        (5.3, -1.9),
        (3.9, -2.15),
        (2.5, -2.75),
        (1.0, -3.0),
        (-0.6, -2.75),
        (-2.1, -2.35),
        (-3.6, -2.55),
        (-5.5, -3.0),
    ],
    14,
)


def coast(phi):
    return (
        5.9
        + 0.22 * math.sin(phi * 2 + 0.4)
        + 0.15 * math.sin(phi * 5 + 1.0)
        + 0.08 * math.sin(phi * 9 - 1)
    )


def river(x, y):
    return min(math.hypot(x - a, y - b) for a, b in THAMES)


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    h = G * (1 - math.exp(-s / 0.5))
    town = smooth(3.7, 3.0, math.hypot(x * 0.9, y - 0.4))
    h += (1 - town) * smooth(0.4, 1.5, s) * (0.12 * n2(x, y, 0.75, 14) + 0.08)
    return h - 0.32 * smooth(0.72, 0.40, river(x, y))


def paint(x, y, s, h):
    grass, light, dark0, bank = shades("#5E8F46", "#86AE52", "#477A45", "#CDB79C")
    n = n2(x, y, 0.9, 9) * 0.5 + n2(x, y, 4, 2) * 0.25
    c = grass.lerp(light, smooth(-0.3, 0.4, n)).lerp(
        dark0, smooth(0.2, 0.6, n2(x, y, 0.6, 20)) * 0.7
    )
    return bank.lerp(c, smooth(0.50, 0.72, river(x, y))).lerp(bank, 1 - smooth(0.25, 0.6, s))


GOTH = lambda: mat("gothic", "#E6C08A", rough=0.9, vary=0.08, scale=7)
SLATE = lambda: mat("slate", "#54608F", rough=0.6, vary=0.08, scale=8)
BRICK = lambda c="#C4654C": mat("brick" + c, c, rough=0.95, vary=0.12, scale=26)


def spire(k, m, x, y, z, s, h):
    a = s / 2
    k.add(
        [(x - a, y - a, z), (x + a, y - a, z), (x + a, y + a, z), (x - a, y + a, z), (x, y, z + h)],
        [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
        m,
    )


def big_ben(k, x, y, rz):
    m, gold = GOTH(), mat("gold", "#F2B84B", rough=0.3)
    k.at(x, y, G, rz=rz)
    s = 0.62
    h = 2.55
    k.box(m, 0, 0, -0.3, s, s, h + 0.3)
    for a in range(4):
        k.at(rz=a * math.pi / 2)
        for i in range(5):
            k.box(
                trim() if i in (0, 4) else m,
                -s / 2 + 0.04 + i * (s - 0.08) / 4,
                -s / 2 - 0.008,
                0,
                0.035,
                0.03,
                h,
            )
        for j in range(5):
            k.box(trim(), 0, -s / 2 - 0.012, 0.42 + j * 0.43, s + 0.03, 0.03, 0.025)
            for i in range(4):
                opening(
                    k,
                    -s / 2 + 0.04 + (i + 0.5) * (s - 0.08) / 4,
                    -s / 2,
                    0.10 + j * 0.43,
                    0.055,
                    0.24,
                    pane(rng, 0.35),
                    None,
                    True,
                )
        k.pop()
    k.box(m, 0, 0, h, s + 0.14, s + 0.14, 0.74, 0.01)
    k.box(gold, 0, 0, h + 0.74, s + 0.20, s + 0.20, 0.035)
    for a in range(4):
        k.at(rz=a * math.pi / 2)
        k.at(0, -(s + 0.14) / 2 - 0.004, h + 0.37, rx=math.pi / 2)
        k.lathe(gold, [(0.315, 0), (0.315, 0.020), (0.285, 0.022)], 32)
        k.tag = 0.02
        k.lathe(mat("clock", "#FFF1CF", emit=2.0), [(0.286, 0.012), (0, 0.012)], 32)
        k.tag = 0
        d = mat("clock dark", "#26264F", rough=0.5)
        for i in range(12):
            t = i / 12 * TAU
            k.at(0.245 * math.cos(t), 0.245 * math.sin(t), 0.013, rz=t)
            k.box(d, 0, 0, 0, 0.045 if i % 3 == 0 else 0.028, 0.012, 0.004)
            k.pop()
        k.at(0, 0, 0.015, rz=0.5)
        k.box(d, 0.075, 0, 0, 0.17, 0.022, 0.005)
        k.pop()
        k.at(0, 0, 0.018, rz=1.9)
        k.box(d, 0.105, 0, 0, 0.23, 0.015, 0.005)
        k.pop()
        k.pop()
        k.pop()
    z = h + 0.775
    k.add(
        [
            (-0.38, -0.38, z),
            (0.38, -0.38, z),
            (0.38, 0.38, z),
            (-0.38, 0.38, z),
            (-0.25, -0.25, z + 0.34),
            (0.25, -0.25, z + 0.34),
            (0.25, 0.25, z + 0.34),
            (-0.25, 0.25, z + 0.34),
        ],
        [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)],
        SLATE(),
    )
    k.tag = 0.05
    k.box(mat("gate glow", "#FF9A2E", emit=1.5), 0, 0, z + 0.34, 0.40, 0.40, 0.17)
    k.tag = 0
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.box(gold, a * 0.21, b * 0.21, z + 0.34, 0.05, 0.05, 0.19)
        spire(k, gold, a * 0.36, b * 0.36, z - 0.03, 0.09, 0.30)
    k.box(gold, 0, 0, z + 0.52, 0.52, 0.52, 0.03)
    spire(k, SLATE(), 0, 0, z + 0.55, 0.50, 0.80)
    k.ball(gold, 0, 0, z + 1.36, 0.035, 8, 6)
    k.tube(gold, [(0, 0, z + 1.36), (0, 0, z + 1.52)], 0.009, 5)
    k.pop()


def parliament(k, x, y, rz, n=9):
    m = GOTH()
    k.at(x, y, G, rz=rz)
    w = n * 0.30
    h = 0.98
    k.box(m, 0, 0.42, -0.3, w, 0.84, h + 0.3)
    for face, yy in ((0, 0), (math.pi, 0.84)):
        k.at(0, yy, 0, rz=face)
        for i in range(n + 1):
            u = -w / 2 + i * 0.30
            k.box(m, u, -0.025, 0, 0.055, 0.07, h + 0.12)
            spire(k, m, u, -0.025, h + 0.12, 0.075, 0.20)
        for i in range(n):
            for j in range(2):
                opening(
                    k,
                    -w / 2 + 0.15 + i * 0.30,
                    0,
                    0.10 + j * 0.46,
                    0.145,
                    0.33,
                    pane(rng, 0.55),
                    trim(),
                    True,
                    sill=False,
                )
        k.box(trim(), 0, -0.01, 0.485, w, 0.04, 0.025)
        k.box(trim(), 0, -0.01, h, w, 0.04, 0.03)
        k.pop()
    k.add(
        [
            (-w / 2, 0, h),
            (w / 2, 0, h),
            (w / 2, 0.84, h),
            (-w / 2, 0.84, h),
            (-w / 2 + 0.3, 0.42, h + 0.34),
            (w / 2 - 0.3, 0.42, h + 0.34),
        ],
        [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)],
        SLATE(),
    )
    tx = -w / 2 - 0.30
    k.box(m, tx, 0.42, -0.3, 0.66, 0.66, 2.35)
    for a in range(4):
        k.at(tx, 0.42, 0, rz=a * math.pi / 2)
        for j in range(3):
            opening(
                k,
                -0.13,
                -0.33,
                0.25 + j * 0.60,
                0.12,
                0.40,
                pane(rng, 0.4),
                trim(),
                True,
                sill=False,
            )
            opening(
                k,
                0.13,
                -0.33,
                0.25 + j * 0.60,
                0.12,
                0.40,
                pane(rng, 0.4),
                trim(),
                True,
                sill=False,
            )
        k.pop()
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.box(m, tx + a * 0.32, 0.42 + b * 0.32, -0.1, 0.12, 0.12, 2.35)
        spire(k, m, tx + a * 0.32, 0.42 + b * 0.32, 2.25, 0.13, 0.34)
    k.tube(mat("steel", "#C9CEDD", rough=0.3), [(tx, 0.42, 2.05), (tx, 0.42, 2.85)], 0.012, 5)
    k.at(tx + 0.20, 0.42, 2.62)
    f1, f2, f3 = (
        mat("flag blue", "#1C3FA8", rough=0.8),
        mat("flag white", "#FFFFFF", rough=0.8),
        mat("flag red", "#D8232F", rough=0.8),
    )
    k.box(f1, 0, 0, 0, 0.38, 0.010, 0.22)
    for q in (-1, 1):
        k.at(0, 0, 0.11, ry=q * 0.53)
        k.box(f2, 0, 0, -0.018, 0.40, 0.014, 0.036)
        k.box(f3, 0, 0, -0.007, 0.40, 0.018, 0.014)
        k.pop()
    for m2, t2, d in ((f2, 0.072, 0.022), (f3, 0.042, 0.026)):
        k.box(m2, 0, 0, 0.11 - t2 / 2, 0.38, d, t2)
        k.box(m2, 0, 0, 0, t2, d, 0.22)
    k.pop()
    k.pop()


def terrace(k, x, y, rz):
    """A row of painted houses with chimneys."""
    k.at(x, y, G, rz=rz)
    for i, c in enumerate(("#F7C9C0", "#FFE3A6", "#BFE0DC", "#F6B7A6", "#CFD6F2")):
        u = (i - 2) * 0.56
        m = mat("stucco" + c, c, rough=0.85)
        h = 1.28
        k.box(m, u, 0.34, -0.3, 0.56, 0.68, h + 0.3)
        opening(
            k,
            u - 0.13,
            0,
            0.03,
            0.14,
            0.32,
            mat(
                "door" + str(i),
                ("#1C3FA8", "#C62F44", "#1F6B52", "#24244F", "#D98A1F")[i],
                rough=0.4,
            ),
            trim(),
            True,
            sill=False,
        )
        opening(k, u + 0.12, 0, 0.13, 0.17, 0.24, pane(rng, 0.7), trim(), False)
        for j in (0, 1):
            for q in (-0.13, 0.13):
                opening(k, u + q, 0, 0.56 + j * 0.37, 0.12, 0.23, pane(rng, 0.55), trim(), False)
        for q in (-0.13, 0.13):
            opening(k, u + q, 0.68, 0.5, 0.12, 0.23, pane(rng, 0.5), trim(), False, math.pi)
        k.box(trim(), u, -0.01, h - 0.02, 0.57, 0.06, 0.05)
        k.add(
            [
                (u - 0.28, 0, h + 0.03),
                (u + 0.28, 0, h + 0.03),
                (u + 0.28, 0.68, h + 0.03),
                (u - 0.28, 0.68, h + 0.03),
                (u - 0.28, 0.34, h + 0.33),
                (u + 0.28, 0.34, h + 0.33),
            ],
            [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)],
            SLATE(),
        )
        k.box(BRICK(), u + 0.25, 0.34, h + 0.08, 0.11, 0.24, 0.40)
        for q in (-0.06, 0.06):
            k.lathe(
                mat("roof tile", "#D9704A", rough=0.85, vary=0.22, scale=22),
                [(0.024, 0), (0.026, 0.09), (0, 0.09)],
                7,
                u + 0.25,
                0.34 + q,
                h + 0.48,
            )
        for q in range(2):
            k.box(trim(), u - 0.13, -0.06 - q * 0.06, 0, 0.20, 0.07, 0.05 - q * 0.025)
    k.pop()


def agency(k):
    """Just Sunshine: the shop that brings the sun back."""
    k.at(0.62, -0.72, G, rz=0.02)
    w, d, h = 1.95, 1.05, 1.02
    yel = mat("agency yellow", "#FFC533", rough=0.5)
    k.box(mat("agency wall", "#FFF6E6", rough=0.85), 0, d / 2, -0.3, w, d, h + 0.3)
    k.box(yel, 0, -0.03, 0, w - 0.06, 0.06, 0.10)
    glass = mat("shop glow", "#FFB662", emit=1.7)
    k.tag = 0.04
    for x in (-0.60, 0.60):
        k.box(glass, x, -0.02, 0.12, 0.62, 0.03, 0.46)
    k.box(glass, 0, -0.02, 0.02, 0.32, 0.03, 0.56)
    k.tag = 0
    for x in (-0.60, 0.60):
        k.box(trim(), x, -0.045, 0.345, 0.62, 0.012, 0.012)
        k.box(trim(), x, -0.045, 0.12, 0.012, 0.012, 0.46)
        k.box(yel, x, -0.045, 0.095, 0.68, 0.05, 0.03)
    k.box(trim(), 0, -0.045, 0.02, 0.014, 0.012, 0.56)
    awning(k, 0, -0.045, 0.68, w - 0.10, 0.34, "#FFC533", "#FFFFFF", 11, 0.14)
    k.box(mat("agency blue", "#1D63C8", rough=0.5), 0, -0.03, 0.70, w - 0.02, 0.08, 0.22, 0.01)
    letters(k, "JUST SUNSHINE", mat("sign", "#FFE9C4", emit=1.6), 0, -0.078, 0.76, 0.150, 0.02)
    for sx, face in ((-w / 2, -math.pi / 2), (w / 2, math.pi / 2)):
        for q in (0.3, 0.75):
            k.at(sx, q, 0, rz=face)
            opening(k, 0, 0, 0.22, 0.20, 0.36, pane(rng, 0.8), trim(), True)
            k.pop()
    for a, b, p, q in (
        (0, 0.02, w + 0.04, 0.06),
        (0, d - 0.02, w + 0.04, 0.06),
        (-w / 2, d / 2, 0.06, d + 0.04),
        (w / 2, d / 2, 0.06, d + 0.04),
    ):
        k.box(trim(), a, b, h, p, q, 0.07)
    # a piece of beach on the roof, under a big sun
    k.box(
        mat("sand", "#F6D5A2", rough=0.95, vary=0.06, scale=30),
        0,
        d / 2,
        h,
        w - 0.10,
        d - 0.10,
        0.045,
    )
    parasol(k, -0.55, 0.42, h + 0.04, "#FF6F52", r=0.27, h=0.44)
    sunbed(k, -0.42, 0.30, h + 0.045, 0.3)
    sunbed(k, 0.62, 0.34, h + 0.045, -0.4, "#FFC24B")
    palm(k, 0.78, 0.74, h + 0.03, 0.85, (-0.12, -0.05), rng, 10, 0.42)
    k.box(mat("steel", "#C9CEDD", rough=0.3), 0, 0.80, h, 0.055, 0.055, 0.50)
    g = mat("sun sign", "#FFB52E", emit=2.6)
    k.tag = 0.55
    k.at(0, 0.80, h + 1.05)
    k.at(rx=math.pi / 2)
    k.lathe(g, [(0, -0.055), (0.34, -0.055), (0.38, 0), (0.34, 0.055), (0, 0.055)], 32)
    k.pop()
    for i in range(14):
        a = i / 14 * TAU
        k.at(math.cos(a) * 0.53, 0, math.sin(a) * 0.53, ry=-a)
        L = 0.22 if i % 2 == 0 else 0.14
        k.add(
            [
                (-0.07, -0.03, -0.045),
                (L, 0, 0),
                (-0.07, -0.03, 0.045),
                (-0.07, 0.03, -0.045),
                (-0.07, 0.03, 0.045),
            ],
            [(0, 1, 2), (3, 4, 1), (0, 3, 1), (2, 1, 4), (0, 2, 4, 3)],
            g,
        )
        k.pop()
    k.pop()
    k.tag = 0
    k.pop()


def street(k):
    pave = mat("paving", "#CDBFC0", rough=0.95, vary=0.10, scale=20)
    road = mat("road", "#7C7291", rough=0.95, vary=0.06, scale=18)
    red = mat("london red", "#D8232F", rough=0.35, spec=0.5)
    dk = dark()
    k.disc(
        pave, [(x * 3.1 + 0.1, y * 2.45 + 0.45) for x, y in circle(1, 64)], G + 0.02, 12, wall=0.2
    )
    path(
        k,
        road,
        curve(
            [
                (-5.2, -0.75),
                (-3.6, -1.05),
                (-1.9, -1.35),
                (0.2, -1.42),
                (2.2, -1.25),
                (3.8, -0.95),
                (5.3, -0.6),
            ]
        ),
        0.60,
        height,
        G,
        0.045,
    )
    white = mat("road line", "#FFF6E8", rough=0.9)
    for i in range(6):
        k.box(white, -1.15 + i * 0.002, -1.62 + i * 0.10, G + 0.05, 0.34, 0.05, 0.006)
    # double-decker
    k.at(-0.35, -1.28, G + 0.05, rz=0.02, s=1.12)
    pill_h = 0.60
    k.box(red, 0, 0, 0.06, 1.02, 0.28, pill_h, 0.035)
    k.box(mat("cream", "#FFF1DC", rough=0.5), 0, 0, 0.335, 1.03, 0.286, 0.025)
    for z in (0.17, 0.43):
        for i in range(6):
            k.tag = 0.1 + i * 0.1
            k.box(
                warm() if (i + int(z * 10)) % 3 else dk,
                -0.40 + i * 0.155,
                0,
                z,
                0.125,
                0.292,
                0.125,
            )
            k.tag = 0
        k.box(dk, 0.50, 0, z, 0.04, 0.24, 0.125, 0.008)
        k.box(dk, -0.50, 0, z, 0.04, 0.24, 0.125, 0.008)
    letters(k, "27", mat("sign", "#FFE9C4", emit=1.6), 0.525, 0, 0.315, 0.075, 0.01, math.pi / 2)
    for a in (-0.32, 0.32):
        for b in (-0.13, 0.13):
            wheel(k, mat("tyre", "#2B2838", rough=0.9), a, b, 0.065, 0.065, 0.025)
    k.pop()
    car(k, 2.3, -1.12, G + 0.05, math.pi - 0.12, "#26264A", 1.05)
    car(k, -3.0, -1.08, G + 0.05, -0.22, "#8FD3C8", 1.0)
    # phone boxes
    for x, y, a in ((-0.86, -0.78, 0.1), (2.05, -0.72, -0.1)):
        k.at(x, y, G + 0.02, rz=a)
        k.box(red, 0, 0, 0, 0.24, 0.24, 0.60, 0.008)
        k.box(red, 0, 0, 0.60, 0.27, 0.27, 0.04)
        k.lathe(red, [(0.13, 0), (0.10, 0.035), (0, 0.05)], 12, 0, 0, 0.64)
        k.tag = 0.3
        for f in range(4):
            k.at(rz=f * math.pi / 2)
            k.box(mat("shop glow", "#FFB662", emit=1.7), 0, -0.119, 0.08, 0.17, 0.01, 0.42)
            k.box(mat("cream", "#FFF1DC", rough=0.5), 0, -0.123, 0.54, 0.19, 0.012, 0.045)
            for i in range(1, 6):
                k.box(red, 0, -0.126, 0.08 + i * 0.07, 0.17, 0.008, 0.010)
            for i in (-1, 1):
                k.box(red, i * 0.03, -0.126, 0.08, 0.008, 0.008, 0.42)
            k.pop()
        k.tag = 0
        k.pop()
    # bridge
    st = GOTH()
    k.at(-1.15, -2.62, G - 0.03, rz=1.75)
    n = 16
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        k.box(pave, t * 1.05, 0, 0.06 + 0.14 * (1 - t * t) - 0.08, 0.15, 0.52, 0.10)
        for s in (-1, 1):
            k.box(
                mat("bridge green", "#3F7F6E", rough=0.6),
                t * 1.05,
                s * 0.25,
                0.12 + 0.14 * (1 - t * t),
                0.145,
                0.035,
                0.12,
            )
    for s in (-1, 0, 1):
        k.box(st, s * 0.55, 0, -0.40, 0.13, 0.56, 0.50)
    k.pop()
    for x, y in (
        (-1.75, -0.85),
        (0.05, -1.02),
        (1.35, -1.02),
        (3.05, -0.55),
        (-3.0, -0.35),
        (-1.55, -2.0),
        (-0.70, -2.05),
        (1.6, -2.0),
        (-1.4, 2.6),
        (1.8, 2.5),
    ):
        lamp(k, x, y, max(height(x, y), G) + 0.02, 0.44)
    # legs of the big wheel
    w = mat("wheel white", "#FFFFFF", rough=0.4)
    hub = (3.10, -0.02 + 0.55, G + 1.78)
    for s in (-1, 1):
        k.tube(
            w, [(hub[0] + s * 0.62, hub[1] + 0.62, G), (hub[0], hub[1] + 0.12, hub[2])], 0.035, 6
        )
        k.tube(
            w, [(hub[0] + s * 0.62, hub[1] - 0.30, G), (hub[0], hub[1] - 0.10, hub[2])], 0.030, 6
        )


def nature(k):
    for i, (x, y) in enumerate(
        [
            (-2.2, -0.65),
            (-1.35, -0.62),
            (2.55, -0.62),
            (3.75, -0.45),
            (-3.7, 0.1),
            (-0.55, 1.4),
            (0.65, 1.35),
            (-3.9, 1.5),
            (2.0, 1.55),
        ]
    ):
        tree(k, x, y, max(height(x, y), G), rng.uniform(0.70, 0.95), "#5B8F48", "#86AE52", i)
    for i in range(54):
        a, q = rng.random() * TAU, rng.uniform(3.4, 5.6)
        x, y = q * math.cos(a), q * math.sin(a)
        if (
            coast(a) - q < 0.5
            or river(x, y) < 0.85
            or abs(y + 0.8) < 0.75
            or math.hypot(x - 3.1, y - 0.6) < 1.3
        ):
            continue
        tree(
            k,
            x,
            y,
            height(x, y) - 0.02,
            rng.uniform(0.55, 0.95),
            *(("#5B8F48", "#86AE52") if i % 4 else ("#D98A3C", "#F0B45A")),
            i
        )
    for i in range(30):
        a, q = rng.random() * TAU, rng.uniform(3.2, 5.3)
        x, y = q * math.cos(a), q * math.sin(a)
        if coast(a) - q < 0.6 or river(x, y) < 0.75 or abs(y + 0.8) < 0.6:
            continue
        bush(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.07, 0.14),
            "#4F7D3A",
            "#7FA04A",
            i,
            (None, "#FFFFFF", "#FF7AA8")[i % 3],
            rng,
        )
    for i, (x, y, a) in enumerate([(1.9, -2.95, 0.2), (-2.9, -2.42, -0.1), (3.4, -2.35, 0.4)]):
        rowboat(
            k, x, y, height(x, y) + 0.20, a + math.pi / 2, 1.1, ("#FFC24B", "#FFFFFF", "#2A6FD0")[i]
        )


def build():
    parts = {"land": ground("land", coast, height, paint, 7.2, 56, 140)}
    for name, part in (
        ("clock", lambda k: big_ben(k, -2.05, 0.42, 0.10)),
        ("palace", lambda k: parliament(k, -3.20, 1.30, 0.42, 7)),
        ("homes", lambda k: terrace(k, 0.95, 1.75, -0.10)),
        ("agency", agency),
        ("street", street),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    k = Kit("pool")
    path(k, mat("river", "#2F8DB0", rough=0.02), THAMES, 1.18, lambda x, y: -9, G - 0.13, 0)
    parts["pool"] = k.build()
    return parts
