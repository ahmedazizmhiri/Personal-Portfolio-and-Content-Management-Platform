"""World: France. A barbershop near Paris gets a website and online booking."""

import math, random
from island import *
from city import *

R = 8.0
LIVE = ()
SEA = "#2B7FA0"
rng = random.Random(75)
G = 0.20


def coast(phi):
    return (
        5.9
        + 0.25 * math.sin(phi * 2 + 2.0)
        + 0.15 * math.sin(phi * 5 + 1.4)
        + 0.08 * math.sin(phi * 9 - 1)
        - bay(phi, -0.62, 0.20, 0.9)
    )


RIVER = curve(
    [
        (4.9, -3.6),
        (3.4, -2.75),
        (1.9, -2.55),
        (0.3, -2.95),
        (-1.4, -3.2),
        (-2.9, -2.75),
        (-4.3, -2.95),
        (-5.6, -2.6),
    ],
    14,
)


def river(x, y):
    return min(math.hypot(x - a, y - b) for a, b in RIVER)


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    h = G * (1 - math.exp(-s / 0.5))
    town = smooth(3.3, 2.6, math.hypot(x * 0.92, y - 0.3))
    h += (
        (1 - town)
        * smooth(0.4, 1.5, s)
        * (0.16 * n2(x, y, 0.75, 4) + 0.10 + 0.05 * n2(x, y, 2.0, 1))
    )
    h += smooth(0.3, 1.2, s) * bump(x, y, -3.6, 2.3, 2.2, 0.45) + smooth(0.3, 1.2, s) * bump(
        x, y, 3.3, 3.2, 1.8, 0.45
    )
    return h - 0.30 * smooth(0.62, 0.30, river(x, y))


def paint(x, y, s, h):
    grass, light, dry, bank, field = shades("#6F9E45", "#9CBB52", "#C9BE62", "#D9B98C", "#E3B34E")
    n = n2(x, y, 0.9, 9) * 0.5 + n2(x, y, 4, 2) * 0.25
    c = grass.lerp(light, smooth(-0.3, 0.4, n))
    c = c.lerp(dry, smooth(0.25, 0.6, n2(x, y, 0.6, 20)))
    if abs(x + 3.4) < 0.8 and 3.0 < y < 4.2:
        c = field.lerp(light, 0.5 + 0.5 * math.sin(x * 26))
    return bank.lerp(c, smooth(0.40, 0.62, river(x, y))).lerp(bank, 1 - smooth(0.25, 0.6, s))


LIME = lambda: mat("limestone", "#F3E0C0", rough=0.9, vary=0.07, scale=6)
ZINC = lambda: mat("zinc", "#7C8FB8", rough=0.55, vary=0.08, scale=5)
IRON = lambda: mat("iron", "#2F2C4A", rough=0.6)


def haussmann(k, x, y, rz, n, m, floors, shop=None, rng=rng):
    """Paris stone building: tall windows, balconies, zinc roof with dormers."""
    bw, fh = 0.34, 0.46
    w, d = n * bw, m * bw
    g0 = 0.56
    h = g0 + floors * fh
    k.at(x, y, G, rz=rz)
    k.box(LIME(), 0, d / 2, -0.3, w, d, h + 0.3)
    sides = [
        (0, 0, 0, n),
        (w / 2, d / 2, math.pi / 2, m),
        (0, d, math.pi, n),
        (-w / 2, d / 2, -math.pi / 2, m),
    ]
    for si, (sx, sy, a, count) in enumerate(sides):
        k.at(sx, sy, 0, rz=a)
        W = count * bw
        for i in range(count):
            wx = (i - (count - 1) / 2) * bw
            if not (shop and si == 0):
                opening(k, wx, 0, 0.02, 0.20, 0.38, pane(rng, 0.6), trim(), True, sill=False)
            for j in range(floors):
                z = g0 + j * fh + 0.05
                opening(
                    k,
                    wx,
                    0,
                    z,
                    0.145,
                    0.30,
                    pane(rng, 0.42),
                    trim(),
                    False,
                    0,
                    mat("shutter", "#C9D3E6", rough=0.8) if si % 2 == 0 else None,
                    sill=False,
                )
                if j in (0, floors - 1) or rng.random() < 0.25:
                    k.box(LIME(), wx, -0.045, z - 0.035, 0.27, 0.09, 0.022)
                    for q in range(6):
                        k.box(IRON(), wx - 0.11 + q * 0.044, -0.082, z - 0.012, 0.008, 0.008, 0.085)
                    k.box(IRON(), wx, -0.082, z + 0.072, 0.245, 0.012, 0.012)
                    if rng.random() < 0.3:
                        for q in range(9):
                            k.gem(
                                mat("flower#E8357F", "#E8357F", rough=0.7),
                                wx + rng.uniform(-0.1, 0.1),
                                -0.095,
                                z + 0.06 + rng.uniform(-0.02, 0.03),
                                0.017,
                                q,
                            )
        for z, t, e in ((g0 - 0.02, 0.035, 0.05), (h - 0.03, 0.05, 0.09)):
            k.box(LIME(), 0, -0.01, z, W + e, 0.06, t)
        k.pop()
    # mansard roof
    a0, b0, a1, b1, rh = w / 2 + 0.02, d / 2 + 0.02, w / 2 - 0.13, d / 2 - 0.13, 0.44
    cy = d / 2
    v = [
        (-a0, cy - b0, h),
        (a0, cy - b0, h),
        (a0, cy + b0, h),
        (-a0, cy + b0, h),
        (-a1, cy - b1, h + rh),
        (a1, cy - b1, h + rh),
        (a1, cy + b1, h + rh),
        (-a1, cy + b1, h + rh),
    ]
    k.add(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], ZINC())
    for i in range(n):
        wx = (i - (n - 1) / 2) * bw
        for sy, a in ((0, 0), (d, math.pi)):
            k.at(wx * (1 if a == 0 else -1), sy, h, rz=a)
            k.box(trim(), 0, 0.07, 0.06, 0.17, 0.16, 0.22)
            opening(k, 0, -0.012, 0.09, 0.10, 0.15, pane(rng, 0.7), None, True)
            k.at(0, 0.07, 0.28)
            k.lathe(ZINC(), [(0.125, 0), (0.09, 0.05), (0, 0.075)], 10)
            k.pop()
            k.pop()
    for cx, cw in ((-w * 0.28, 0.34), (w * 0.30, 0.26)):
        k.box(
            mat("brick", "#C9775A", rough=0.95, vary=0.15, scale=30),
            cx,
            cy,
            h + rh - 0.05,
            cw,
            0.13,
            0.30,
        )
        for q in range(4):
            k.lathe(
                mat("roof tile", "#D9704A", rough=0.85, vary=0.22, scale=22),
                [(0.024, 0), (0.028, 0.08), (0.02, 0.085)],
                7,
                cx - cw * 0.36 + q * cw * 0.24,
                cy,
                h + rh + 0.25,
            )
    k.pop()
    return w, d, h


def barber(k):
    """The shop: striped awning, sign, lit window and the pole that turns (built apart)."""
    k.at(1.05, 0.40, 0, rz=-0.10)
    haussmann(k, 0, 0, 0, 6, 4, 3, shop=True)
    k.at(0, 0, G)
    w = 6 * 0.34
    navy = mat("shop navy", "#1C2F6E", rough=0.5)
    glass = mat("shop glow", "#FFB662", emit=1.7)
    k.box(navy, 0, -0.035, 0, w - 0.04, 0.07, 0.54, 0.006)
    for x0, x1 in ((-0.90, -0.30), (0.30, 0.90)):
        k.tag = 0.05
        k.box(glass, (x0 + x1) / 2, -0.072, 0.10, x1 - x0, 0.012, 0.30)
        k.tag = 0
        k.box(trim(), (x0 + x1) / 2, -0.082, 0.085, x1 - x0 + 0.05, 0.03, 0.02)
        k.box(navy, (x0 + x1) / 2, -0.080, 0.10, 0.018, 0.012, 0.30)
    k.tag = 0.05
    k.box(glass, 0, -0.072, 0.02, 0.26, 0.012, 0.38)
    k.tag = 0
    k.box(navy, 0, -0.080, 0.02, 0.016, 0.012, 0.38)
    # chairs behind the glass
    for x in (-0.72, -0.46, 0.46, 0.72):
        k.box(mat("leather", "#7A2430", rough=0.5), x, -0.083, 0.13, 0.09, 0.006, 0.13)
        k.box(mat("leather", "#7A2430", rough=0.5), x, -0.083, 0.11, 0.13, 0.006, 0.04)
    awning(k, 0, -0.075, 0.56, w - 0.08, 0.34, "#E23B4E", "#FFF6E8", 13, 0.15)
    k.box(navy, 0, -0.045, 0.555, w - 0.02, 0.10, 0.15, 0.01)
    letters(k, "CHIC-CHAC", mat("sign", "#FFE9C4", emit=1.6), 0, -0.105, 0.585, 0.125, 0.02)
    k.pop()
    k.pop()


def tower(k, x, y, s=1.0):
    """The Eiffel Tower, simplified."""
    m = mat("eiffel", "#B07A52", rough=0.6, vary=0.08, scale=4)
    g = mat("eiffel light", "#FFC76A", emit=2.4)
    k.at(x, y, height(x, y) - 0.02, rz=0.25, s=s)

    def leg(z):
        return 0.62 * math.exp(-z * 0.92) + 0.035

    zs = [0, 0.28, 0.58, 0.9, 1.25, 1.65, 2.1, 2.6, 3.1, 3.55]
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.tube(
                m,
                [(sx * leg(z), sy * leg(z), z) for z in zs],
                [0.058 * (1 - 0.62 * z / 3.6) + 0.012 for z in zs],
                4,
            )
    for a in range(4):
        k.at(rz=a * math.pi / 2)
        for i in range(len(zs) - 1):
            z0, z1 = zs[i], zs[i + 1]
            p, q = leg(z0), leg(z1)
            if i > 0:
                k.tube(m, [(-p, -p, z0), (p, -p, z0)], 0.014, 4)
            if 0 < i:
                k.tube(m, [(-p, -p, z0), (q, -q, z1)], 0.010, 4)
                k.tube(m, [(p, -p, z0), (-q, -q, z1)], 0.010, 4)
        k.tube(
            m,
            [
                (
                    leg(0.55) * math.cos(t) * 1.02,
                    -leg(0.12 + 0.44 * math.sin(t)),
                    0.10 + 0.46 * math.sin(t),
                )
                for t in [i / 12 * math.pi for i in range(13)]
            ],
            0.020,
            5,
        )
        for i in range(7):
            k.tag = i / 7
            k.ball(g, -0.34 + i * 0.113, -0.415, 0.66, 0.013, 5, 3)
            k.tag = 0
        k.pop()
    k.box(m, 0, 0, 0.58, 0.84, 0.84, 0.075)
    k.box(m, 0, 0, 1.38, 0.47, 0.47, 0.06)
    k.box(m, 0, 0, 3.05, 0.16, 0.16, 0.07)
    k.lathe(m, [(0.07, 0), (0.06, 0.10), (0.015, 0.16), (0.010, 0.45), (0, 0.46)], 8, 0, 0, 3.5)
    k.ball(g, 0, 0, 3.98, 0.035, 8, 5)
    k.pop()


def phone(k):
    """A phone as tall as a door, with the booking page on it."""
    k.at(-0.72, -1.18, G + 0.04, rz=0.42, rx=-0.10)
    body = mat("phone", "#232748", rough=0.25, spec=0.7)
    w, h = 0.86, 1.62
    k.box(body, 0, 0, 0, w, 0.085, h, 0.035)
    scr = mat("screen", "#FFF4E4", emit=0.95)
    k.tag = 0.02
    k.box(scr, 0, -0.045, 0.07, w - 0.09, 0.008, h - 0.14)
    navy, coral, teal, grey = (
        mat("ui navy", "#24357A", emit=0.5),
        mat("ui coral", "#F2524A", emit=0.9),
        mat("ui teal", "#12A3A8", emit=0.9),
        mat("ui grey", "#E4D5C4", emit=0.75),
    )
    k.box(coral, 0, -0.051, h - 0.30, w - 0.09, 0.006, 0.22)
    letters(k, "BOOK", scr, 0, -0.056, h - 0.235, 0.13, 0.006)
    for r in range(4):
        for c in range(5):
            x, z = (c - 2) * 0.142, h - 0.50 - r * 0.142
            on = (r, c) in ((1, 1), (1, 3), (2, 2), (3, 0), (3, 4))
            k.box(teal if on else grey, x, -0.051, z, 0.112, 0.006, 0.112)
            if on:
                k.tube(
                    scr,
                    [
                        (x - 0.028, -0.057, z + 0.058),
                        (x - 0.006, -0.057, z + 0.034),
                        (x + 0.034, -0.057, z + 0.084),
                    ],
                    0.008,
                    4,
                )
    k.box(navy, 0, -0.051, 0.16, w - 0.24, 0.006, 0.14, 0)
    letters(k, "CONFIRM", scr, 0, -0.056, 0.20, 0.075, 0.006)
    k.box(grey, 0, -0.051, 0.40, w - 0.34, 0.006, 0.035)
    k.box(grey, -0.08, -0.051, 0.47, w - 0.5, 0.006, 0.035)
    k.tag = 0
    k.pop()


def street(k):
    cobble = mat("cobble", "#D8C6B8", rough=0.95, vary=0.16, scale=24)
    road = mat("road", "#8D7F96", rough=0.95, vary=0.06, scale=18)
    k.disc(
        cobble, [(x * 1.35, y * 1.0) for x, y in circle(2.35, 60, 0, -0.05)], G + 0.03, 10, wall=0.2
    )
    path(
        k,
        road,
        curve(
            [
                (-5.2, -0.6),
                (-3.6, -1.05),
                (-2.0, -1.75),
                (0, -1.98),
                (2.1, -1.72),
                (3.7, -1.2),
                (5.3, -0.9),
            ]
        ),
        0.52,
        height,
        G,
        0.045,
    )
    haussmann(k, -1.55, 0.95, 0.32, 5, 3, 4)
    haussmann(k, 3.05, 0.95, -0.52, 4, 3, 3)
    haussmann(k, 0.55, 2.75, 3.10, 6, 3, 2)
    # cafe
    for i, (x, y) in enumerate([(-1.95, 0.28), (-1.42, 0.12), (-2.45, 0.58)]):
        iron = IRON()
        k.lathe(trim(), [(0.10, 0), (0.10, 0.012), (0, 0.012)], 14, x, y, G + 0.20)
        k.tube(iron, [(x, y, G + 0.03), (x, y, G + 0.20)], 0.010, 5)
        parasol(k, x, y, G + 0.20, ("#FFC24B", "#E23B4E", "#1FA3B5")[i], r=0.23, h=0.34)
        for a in (0.6, 2.6, 4.6):
            cx, cy = x + 0.19 * math.cos(a), y + 0.19 * math.sin(a)
            k.box(mat("chair", "#D9A35B", rough=0.7), cx, cy, G + 0.10, 0.075, 0.075, 0.012)
            k.box(
                mat("chair", "#D9A35B", rough=0.7),
                cx + 0.035 * math.cos(a),
                cy + 0.035 * math.sin(a),
                G + 0.11,
                0.05,
                0.012,
                0.10,
            )
            k.box(iron, cx, cy, G + 0.03, 0.05, 0.05, 0.07)
    # advertising column and kiosk
    x, y = 2.55, -0.62
    gr = mat("kiosk", "#1F5B4A", rough=0.6)
    k.lathe(
        gr,
        [
            (0.17, 0),
            (0.17, 0.08),
            (0.145, 0.10),
            (0.145, 0.78),
            (0.20, 0.82),
            (0.20, 0.86),
            (0.13, 0.95),
            (0.05, 1.08),
            (0, 1.20),
        ],
        16,
        x,
        y,
        G + 0.03,
    )
    for i, c in enumerate(("#F2524A", "#FFC24B", "#2AA6B8")):
        a = i * TAU / 3 + 0.4
        k.at(x + 0.148 * math.cos(a), y + 0.148 * math.sin(a), G + 0.22, rz=a + math.pi / 2)
        k.box(mat("poster" + c, c, rough=0.7), 0, 0, 0, 0.18, 0.01, 0.46)
        k.pop()
    car(k, -3.0, -1.32, G + 0.05, 0.52, "#8FD3C8", 1.0)
    car(k, 1.35, -1.90, G + 0.05, math.pi + 0.20, "#F6D26B", 1.0)
    car(k, 3.6, -1.22, G + 0.05, -0.42, "#F2706A", 0.95)
    # stone bridge over the river
    k.at(0.95, -2.72, G - 0.03, rz=1.42)
    st = LIME()
    n = 14
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        k.box(st, t * 0.95, 0, 0.02 + 0.16 * (1 - t * t) - 0.10, 0.15, 0.44, 0.12)
        k.box(st, t * 0.95, -0.22, 0.10 + 0.16 * (1 - t * t), 0.15, 0.04, 0.10)
        k.box(st, t * 0.95, 0.22, 0.10 + 0.16 * (1 - t * t), 0.15, 0.04, 0.10)
    for s in (-1, 1):
        k.box(st, s * 0.42, 0, -0.35, 0.13, 0.42, 0.42)
    k.pop()
    for x, y in (
        (-0.62, -0.72),
        (0.35, -0.82),
        (1.75, -0.55),
        (2.95, -0.25),
        (-2.75, -0.55),
        (0.62, -2.12),
        (1.40, -2.18),
        (-1.0, 2.5),
        (1.9, 2.4),
    ):
        lamp(k, x, y, max(height(x, y), G) + 0.02, 0.42)


def nature(k):
    for i, (x, y) in enumerate(
        [
            (-0.10, -0.92),
            (2.15, -1.12),
            (-2.55, -0.05),
            (3.75, 0.15),
            (-3.3, 0.2),
            (-0.35, 1.8),
            (2.35, 2.2),
            (-2.6, 2.2),
        ]
    ):
        tree(k, x, y, max(height(x, y), G), rng.uniform(0.75, 1.0), seed=i)
    for i in range(44):
        a, q = rng.random() * TAU, rng.uniform(3.2, 5.6)
        x, y = q * math.cos(a), q * math.sin(a)
        if (
            coast(a) - q < 0.5
            or river(x, y) < 0.75
            or math.hypot(x + 3.45, y - 1.75) < 1.15
            or (
                y < -0.4 and y > -2.2 and abs(x) > 2.4 and river(x, y) > 0.75 and rng.random() < 0.7
            )
        ):
            continue
        (tree if rng.random() < 0.7 else pine)(
            k, x, y, height(x, y) - 0.02, rng.uniform(0.55, 0.95), seed=i
        )
    for i in range(34):
        a, q = rng.random() * TAU, rng.uniform(2.6, 5.3)
        x, y = q * math.cos(a), q * math.sin(a)
        if coast(a) - q < 0.6 or river(x, y) < 0.6 or math.hypot(x + 3.45, y - 1.75) < 0.9:
            continue
        bush(
            k,
            x,
            y,
            height(x, y) - 0.03,
            rng.uniform(0.07, 0.14),
            seed=i,
            flowers=(None, "#FFFFFF", "#FF7AA8")[i % 3],
            rng=rng,
        )
    for i, (x, y, a) in enumerate([(-0.6, -3.05, 0.15), (-2.6, -2.80, -0.35), (2.9, -2.66, 0.1)]):
        rowboat(
            k, x, y, height(x, y) + 0.20, a + math.pi / 2, 1.0, ("#2A6FD0", "#FFFFFF", "#F2524A")[i]
        )


def build():
    parts = {"land": ground("land", coast, height, paint, 7.2, 56, 140)}
    for name, part in (
        ("barber", barber),
        ("tower", lambda k: tower(k, -3.45, 1.75, 1.08)),
        ("phone", phone),
        ("street", street),
        ("nature", nature),
    ):
        k = Kit(name)
        part(k)
        parts[name] = k.build(40)
    k = Kit("pool")
    w = mat("river", "#2F9DB4", rough=0.02)
    path(k, w, RIVER, 0.98, lambda x, y: -9, G - 0.11, 0)
    parts["pool"] = k.build()
    return parts
