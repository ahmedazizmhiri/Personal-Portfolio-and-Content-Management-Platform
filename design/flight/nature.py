"""Plants, beach things and boats, shared by all worlds."""

import math, random
from mathutils import Vector, noise
from kit import mat, TAU


def palm(k, x, y, z, h=1.0, lean=(0, 0), rng=random, fronds=11, spread=0.62):
    trunk = mat("trunk", "#A57A55", vary=0.25, scale=30)
    leaf = mat("palm leaf", "#5E8F3C", rough=0.6, second="#8DB04A", scale=9)
    old = mat("palm old", "#C79A4E", rough=0.8)
    k.at(x, y, z)
    lx, ly = lean
    pts = []
    rad = []
    for i in range(9):
        t = i / 8
        pts.append((lx * t * t, ly * t * t, h * t))
        rad.append(0.052 * (1 - 0.45 * t) + (0.03 * (1 - t) ** 6) + (0.006 if i % 2 else 0))
    k.tube(trunk, pts, rad, 7)
    top = Vector(pts[-1])
    k.at(*top)
    k.ball(trunk, 0, 0, 0.01, 0.055, 8, 5)
    a0 = rng.random() * TAU
    for i in range(fronds):
        ring = i % 3
        a = a0 + i / fronds * TAU * 1.0 + rng.uniform(-0.12, 0.12)
        rise = (0.52, 0.30, 0.06)[ring] + rng.uniform(-0.05, 0.05)
        reach = spread * (0.86, 1.0, 0.92)[ring] * rng.uniform(0.92, 1.06)
        frond(k, leaf if ring < 2 or rng.random() < 0.7 else old, a, rise, reach)
    k.pop()
    k.pop()


def frond(k, m, a, rise, reach, n=11):
    """A palm leaf: a drooping rib with leaflets on both sides."""
    ca, sa = math.cos(a), math.sin(a)
    rib = []
    for i in range(n + 1):
        t = i / n
        d = reach * (t * (1 - 0.18 * t))
        zz = rise * reach * 1.7 * t - reach * 0.95 * t**2.3
        rib.append(Vector((ca * d, sa * d, zz)))
    side = Vector((-sa, ca, 0))
    v = []
    f = []
    w8 = []
    for i in range(1, n + 1):
        t = i / n
        p = rib[i]
        q = rib[i - 1]
        along = (p - q).normalized()
        w = reach * 0.30 * math.sin(math.pi * min(1, 0.12 + t * 0.92)) ** 0.7
        for s in (-1, 1):
            tip = p + side * s * w + along * w * 0.55 - Vector((0, 0, w * 0.42))
            b = len(v)
            v += [q, q + (p - q) * 0.92, tip]
            w8 += [((i - 1) / n) ** 1.5, t**1.5, min(1, t**1.5 + 0.12)]
            f.append((b, b + 1, b + 2) if s > 0 else (b, b + 2, b + 1))
    k.add(v, f, m, w8)
    k.add(
        [rib[0] + side * 0.012, rib[0] - side * 0.012]
        + sum(
            [
                [r + side * 0.009 * (1 - i / n), r - side * 0.009 * (1 - i / n)]
                for i, r in enumerate(rib[1:], 1)
            ],
            [],
        ),
        [(2 * i + 1, 2 * i, 2 * i + 2, 2 * i + 3) for i in range(n)],
        m,
        [0, 0] + sum([[(i / n) ** 1.5] * 2 for i in range(1, n + 1)], []),
    )


def bush(k, x, y, z, r, color="#4F7D3A", second="#7FA04A", seed=0, flowers=None, rng=random):
    m = mat("bush" + color, color, rough=0.9, second=second, scale=16)
    k.ball(m, x, y, z + r * 0.55, r, 9, 6, 0.85, 0.55, seed)
    if flowers:
        fm = mat("flower" + flowers, flowers, rough=0.7)
        for i in range(int(26 * r / 0.16)):
            a, b = rng.random() * TAU, rng.uniform(0.15, 1.45)
            d = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b) * 0.85))
            q = r * (
                1
                + 0.55
                * noise.noise(Vector((d.x, d.y, d.z / 0.85)) * 2.1 + Vector((seed * 3.7, 0, seed)))
            )
            k.gem(
                fm,
                x + d.x * q,
                y + d.y * q,
                z + r * 0.55 + d.z * q,
                0.018 + rng.random() * 0.012,
                a,
            )


def cypress(k, x, y, z, h=0.9, seed=0):
    m = mat("cypress", "#2F5A3A", rough=0.9, second="#4B7A42", scale=18)
    prof = [(0, 0), (0.05, 0.03), (0.10, 0.18), (0.105, 0.34), (0.08, 0.62), (0.04, 0.85), (0, 1)]
    k.lathe(m, [(r * h, q * h) for r, q in prof], 9, x, y, z)


def pine(k, x, y, z, h=0.8, seed=0, rng=random):
    """Umbrella pine."""
    trunk = mat("trunk", "#A57A55", vary=0.25, scale=30)
    m = mat("pine", "#3F6E3C", rough=0.9, second="#6B9647", scale=14)
    lean = rng.uniform(-0.1, 0.1)
    k.tube(
        trunk,
        [(x, y, z), (x + lean * 0.4, y, z + h * 0.5), (x + lean, y, z + h * 0.86)],
        [0.035, 0.026, 0.02],
        6,
    )
    for dx, dy, r in (
        (0, 0, 0.26),
        (0.18, 0.05, 0.18),
        (-0.17, 0.06, 0.19),
        (0.02, -0.16, 0.17),
        (0.04, 0.17, 0.17),
    ):
        k.ball(
            m,
            x + lean + dx * h,
            y + dy * h,
            z + h * (0.95 + rng.uniform(-0.03, 0.03)),
            r * h,
            10,
            6,
            0.48,
            0.5,
            seed + dx * 10,
        )


def parasol(k, x, y, z, a="#FF6F52", b="#FFF6E8", r=0.24, h=0.36, n=12, tilt=0, rz=0):
    pole = mat("pole white", "#F4EDE2")
    ma = mat("cloth" + a, a, rough=0.8)
    mb = mat("cloth" + b, b, rough=0.8)
    k.at(x, y, z, rz=rz, ry=tilt)
    k.tube(pole, [(0, 0, 0), (0, 0, h + 0.05)], 0.008, 5)
    for i in range(n):
        p, q = i / n * TAU, (i + 1) / n * TAU
        rim = [(r * math.cos(t), r * math.sin(t), h - 0.055) for t in (p, q)]
        mid = [(r * 0.55 * math.cos(t), r * 0.55 * math.sin(t), h + 0.012) for t in (p, q)]
        fall = [(r * 1.01 * math.cos(t), r * 1.01 * math.sin(t), h - 0.085) for t in (p, q)]
        m = ma if i % 2 else mb
        k.add(
            [(0, 0, h + 0.045), *mid, *rim, *fall],
            [(0, 1, 2), (1, 3, 4, 2), (3, 5, 6, 4), (0, 2, 1), (1, 2, 4, 3)],
            m,
        )
    k.ball(pole, 0, 0, h + 0.055, 0.014, 6, 4)
    k.pop()


def sunbed(k, x, y, z, rz=0, towel="#2AA6B8"):
    f = mat("sunbed", "#FFFDF6", rough=0.7)
    t = mat("towel" + towel, towel, rough=0.9)
    k.at(x, y, z, rz=rz)
    k.box(f, 0, -0.05, 0.045, 0.12, 0.22, 0.018, 0.005)
    k.at(0, 0.055, 0.054, rx=0.62)
    k.box(f, 0, 0.065, -0.009, 0.12, 0.14, 0.018, 0.005)
    k.box(t, 0, 0.06, 0.009, 0.085, 0.11, 0.006)
    k.pop()
    k.box(t, 0, -0.05, 0.063, 0.085, 0.20, 0.006)
    for a in (-0.048, 0.048):
        for b in (-0.14, 0.03):
            k.box(f, a, b, 0, 0.012, 0.012, 0.046)
    k.pop()


def lamp(k, x, y, z, h=0.34):
    k.tag = (x * 7.13 + y * 3.71) % 1
    p = mat("lamp post", "#3A3550", rough=0.5, metal=0.3)
    g = mat("lamp glow", "#FFC070", emit=5)
    k.tube(p, [(x, y, z), (x, y, z + h)], [0.011, 0.008], 5)
    k.ball(g, x, y, z + h + 0.02, 0.03, 8, 6)
    k.tag = 0.0


def sailboat(k, x, y, z, rz=0, s=1.0, sail="#FFF8EC", stripe="#FF6F52"):
    hull = mat("hull", "#FFFFFF", rough=0.4)
    wood = mat("deck wood", "#C98F56", rough=0.7, vary=0.15, scale=30)
    sm = mat("sail" + sail, sail, rough=0.8)
    st = mat("sail" + stripe, stripe, rough=0.8)
    k.at(x, y, z, rz=rz, s=s)
    out = [
        (0, 0.46, 1.0),
        (0.10, 0.30, 0.9),
        (0.145, 0.05, 0.8),
        (0.13, -0.25, 0.8),
        (0.095, -0.40, 0.85),
        (-0.095, -0.40, 0.85),
        (-0.13, -0.25, 0.8),
        (-0.145, 0.05, 0.8),
        (-0.10, 0.30, 0.9),
    ]
    top = [(a, b, 0.10 * c) for a, b, c in out]
    low = [(a * 0.55, b * 0.82, -0.05) for a, b, c in out]
    n = len(out)
    k.add(
        low + top,
        [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [tuple(range(n))],
        hull,
    )
    k.add([(a * 0.92, b * 0.94, 0.085 * c) for a, b, c in out], [tuple(range(n - 1, -1, -1))], wood)
    k.tube(wood, [(0, 0.08, 0.05), (0, 0.08, 0.98)], 0.009, 5)

    def cloth(p, m):
        k.add(p, [(0, 1, 2), (0, 2, 1)], m)

    cloth([(0, 0.05, 0.16), (0, 0.05, 0.95), (0.03, -0.36, 0.18)], sm)
    cloth([(0, 0.11, 0.88), (0, 0.11, 0.14), (-0.03, 0.42, 0.13)], st)
    k.pop()


def rowboat(k, x, y, z, rz=0, s=1.0, color="#2A6FD0"):
    hull = mat("boat" + color, color, rough=0.5)
    trim = mat("hull", "#FFFFFF", rough=0.4)
    wood = mat("deck wood", "#C98F56", rough=0.7, vary=0.15, scale=30)
    k.at(x, y, z, rz=rz, s=s)
    out = [
        (0, 0.26, 1.25),
        (0.07, 0.16, 1.05),
        (0.092, 0, 1),
        (0.08, -0.14, 1),
        (0.05, -0.22, 1.1),
        (-0.05, -0.22, 1.1),
        (-0.08, -0.14, 1),
        (-0.092, 0, 1),
        (-0.07, 0.16, 1.05),
    ]
    n = len(out)
    top = [(a, b, 0.07 * c) for a, b, c in out]
    low = [(a * 0.5, b * 0.8, -0.03) for a, b, c in out]
    ins = [(a * 0.86, b * 0.9, 0.07 * c) for a, b, c in out]
    floor = [(a * 0.6, b * 0.75, 0.015) for a, b, c in out]
    k.add(
        low + top,
        [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [tuple(range(n))],
        hull,
    )
    k.add(top + ins, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], trim)
    k.add(
        ins + floor,
        [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
        + [tuple(range(2 * n - 1, n - 1, -1))],
        wood,
    )
    k.box(wood, 0, 0.03, 0.045, 0.16, 0.035, 0.012)
    k.box(wood, 0, -0.12, 0.045, 0.14, 0.035, 0.012)
    k.pop()


def rock(k, x, y, z, r, seed=0, color="#B99C86"):
    m = mat("rock" + color, color, rough=0.95, vary=0.2, scale=7)
    k.ball(m, x, y, z, r, 7, 5, 0.7, 1.1, seed)
