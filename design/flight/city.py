"""Houses, trees, vehicles and signs shared by the towns."""

import pathlib
import math, random
import bpy
from mathutils import Vector
from kit import *
from nature import *


def wall():
    return mat("wall", "#FBF1E2", rough=0.9, vary=0.05, scale=5)


def trim():
    return mat("trim", "#FFFFFF", rough=0.8)


def blue():
    return mat("blue", "#1F6FC4", rough=0.55)


def stone():
    return mat("stone", "#EFD9B8", rough=0.9, vary=0.10, scale=12)


def dark():
    return mat("window dark", "#3E4C93", rough=0.15, spec=0.8)


def warm():
    return mat("window warm", "#FFA53A", emit=1.5)


def soft():
    return mat("window soft", "#F47B3C", emit=0.9)


def pane(rng, lit=0.5):
    q = rng.random()
    return warm() if q < lit * 0.7 else soft() if q < lit else dark()


def opening(k, x, y, z, w, h, m, frame=None, arch=False, face=0, shutters=None, sill=True):
    """Window or door on a wall that looks towards -y (face turns it)."""
    k.at(x, y, z, rz=face)
    k.tag = (x * 3.7 + z * 5.1 + y * 2.3) % 1
    out = (
        arch_outline(w, h, h - w / 2, 0, 6)
        if arch
        else [(-w / 2, 0), (-w / 2, h), (w / 2, h), (w / 2, 0)]
    )
    n = len(out)
    k.add([(a, -0.006, b) for a, b in out], [tuple(range(n - 1, -1, -1))], m)
    k.tag = 0.0
    if frame:
        e = 0.018
        big = (
            arch_outline(w + 2 * e, h + e, h - w / 2, 0, 6)
            if arch
            else [(-w / 2 - e, 0), (-w / 2 - e, h + e), (w / 2 + e, h + e), (w / 2 + e, 0)]
        )
        v = (
            [(a, -0.022, b) for a, b in big]
            + [(a, -0.022, b) for a, b in out]
            + [(a, 0, b) for a, b in big]
            + [(a, -0.006, b) for a, b in out]
        )
        k.add(
            v,
            [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)]
            + [(i, i + 1, 2 * n + i + 1, 2 * n + i) for i in range(n - 1)]
            + [(n + i, 3 * n + i, 3 * n + i + 1, n + i + 1) for i in range(n - 1)],
            frame,
        )
        if sill:
            k.box(frame, 0, -0.02, -0.022, w + 0.07, 0.05, 0.022)
    if shutters:
        for s in (-1, 1):
            k.box(shutters, s * (w * 0.75 + 0.012), -0.012, 0, w * 0.48, 0.014, h)
    k.pop()


def cube_house(k, x, y, z, w, d, h, rng, rz=0, dome=False, door=True, stairs=False, flowers=False):
    """White house with blue doors and shutters, as in Sidi Bou Said."""
    k.at(x, y, z, rz=rz)
    k.box(wall(), 0, d / 2, -0.3, w, d, h + 0.3)
    for a, b, p, q in (
        (0, 0.02, w + 0.03, 0.05),
        (0, d - 0.02, w + 0.03, 0.05),
        (-w / 2 + 0.01, d / 2, 0.05, d + 0.03),
        (w / 2 - 0.01, d / 2, 0.05, d + 0.03),
    ):
        k.box(wall(), a, b, h, p, q, 0.07)
    n = max(1, int(w / 0.36))
    floors = max(1, int(h / 0.42))
    for j in range(floors):
        for i in range(n):
            wx = (i - (n - 1) / 2) * w / n
            wz = 0.10 + j * 0.42
            if door and j == 0 and i == n // 2:
                opening(k, wx, 0, 0, 0.15, 0.28, blue(), trim(), True, sill=False)
            else:
                opening(
                    k,
                    wx,
                    0,
                    wz + 0.02,
                    0.11,
                    0.17,
                    pane(rng),
                    trim(),
                    rng.random() < 0.4,
                    shutters=blue() if rng.random() < 0.75 else None,
                )
    for s, face in ((-1, -math.pi / 2), (1, math.pi / 2)):
        for j in range(floors):
            opening(
                k,
                s * w / 2,
                d / 2,
                0.13 + j * 0.42,
                0.11,
                0.17,
                pane(rng),
                trim(),
                False,
                face,
                blue(),
            )
    if dome:
        r = min(w, d) * 0.36
        k.lathe(
            wall(),
            [(r * 1.05, 0), (r * 1.05, 0.05), (r, 0.06)]
            + [
                (r * math.cos(t), 0.06 + r * 0.95 * math.sin(t))
                for t in [i / 7 * math.pi / 2 for i in range(1, 7)]
            ]
            + [(0, 0.06 + r * 0.97)],
            16,
            0,
            d / 2,
            h,
        )
    if stairs:
        for i in range(5):
            k.box(
                wall(), -w / 2 - 0.09, 0.06 + i * d * 0.17, 0, 0.16, d * 0.17, 0.06 + i * h * 0.19
            )
    if flowers:
        bush(k, w * 0.42, -0.05, h * 0.30, 0.13, flowers="#E8357F", rng=rng, seed=int(x * 7))
        bush(k, w * 0.46, -0.02, h * 0.62, 0.10, flowers="#E8357F", rng=rng, seed=3)
    k.pop()


def tree(k, x, y, z, h=0.9, color="#6B9A45", second="#9DBB55", seed=0, rng=random):
    """Round street tree."""
    t = mat("trunk", "#A57A55", vary=0.25, scale=30)
    m = mat("tree" + color, color, rough=0.9, second=second, scale=9)
    k.tube(t, [(x, y, z), (x + 0.01, y, z + h * 0.5)], [0.032, 0.024], 6)
    for dx, dy, dz, r in (
        (0, 0, 0.70, 0.27),
        (0.16, 0.04, 0.60, 0.19),
        (-0.15, 0.08, 0.62, 0.20),
        (0.02, -0.15, 0.62, 0.19),
        (0.03, 0.05, 0.92, 0.19),
    ):
        k.ball(m, x + dx * h, y + dy * h, z + dz * h, r * h, 9, 6, 0.92, 0.45, seed + dx * 9)


def olive(k, x, y, z, h=0.5, seed=0):
    t = mat("trunk", "#A57A55", vary=0.25, scale=30)
    m = mat("olive", "#7C9068", rough=0.95, second="#A9B88C", scale=14)
    k.tube(
        t,
        [(x, y, z), (x + 0.03, y, z + h * 0.3), (x, y + 0.02, z + h * 0.5)],
        [0.045, 0.032, 0.022],
        6,
    )
    for dx, dy, dz, r in (
        (0, 0, 0.72, 0.34),
        (0.24, 0, 0.62, 0.24),
        (-0.22, 0.08, 0.64, 0.25),
        (0, -0.2, 0.60, 0.22),
    ):
        k.ball(m, x + dx * h, y + dy * h, z + dz * h, r * h, 8, 6, 0.8, 0.6, seed + dx)


_font = {}


def letters(
    k,
    text,
    m,
    x,
    y,
    z,
    size,
    depth=0.02,
    face=0,
    path=str(pathlib.Path(__file__).parent / "title.ttf"),
    align="CENTER",
    tilt=0,
):
    """Raised letters on a wall that looks towards -y."""
    font = _font.get(path)
    try:
        font.name
    except Exception:
        font = _font[path] = bpy.data.fonts.load(path)
    c = bpy.data.curves.new("l", "FONT")
    c.font = font
    c.body = text
    c.size = size
    c.align_x = align
    c.resolution_u = 2
    c.extrude = depth / 2
    o = bpy.data.objects.new("l", c)
    bpy.context.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    k.at(x, y, z, rz=face, rx=tilt)
    k.add(
        [(v.co.x, -v.co.z, v.co.y) for v in me.vertices],
        [tuple(p.vertices) for p in me.polygons],
        m,
    )
    k.pop()


def awning(k, x, y, z, w, d, a, b, n=9, drop=0.16):
    """Striped shop awning, falling towards -y."""
    ma, mb = mat("cloth" + a, a, rough=0.8), mat("cloth" + b, b, rough=0.8)
    for i in range(n):
        u, v = x - w / 2 + i * w / n, x - w / 2 + (i + 1) * w / n
        m = ma if i % 2 == 0 else mb
        c = (u + v) / 2
        k.add(
            [
                (u, y, z),
                (v, y, z),
                (u, y - d, z - drop),
                (v, y - d, z - drop),
                (u, y - d, z - drop - 0.03),
                (c, y - d, z - drop - 0.055),
                (v, y - d, z - drop - 0.03),
            ],
            [(0, 2, 3, 1), (2, 4, 5, 6, 3), (0, 1, 3, 2)],
            m,
        )


def wheel(k, m, x, y, z, r, w):
    k.at(x, y, z, rx=math.pi / 2)
    k.lathe(m, [(0, -w), (r, -w), (r, w), (0, w)], 12)
    k.lathe(
        mat("hub", "#DDE2EE", rough=0.4),
        [(0, -w * 1.08), (r * 0.5, -w * 1.08), (r * 0.5, w * 1.08), (0, w * 1.08)],
        10,
    )
    k.pop()


def car(k, x, y, z, rz, color="#F6D26B", s=1.0):
    body = mat("car" + color, color, rough=0.35)
    g = mat("window dark", "#3E4C93", rough=0.15, spec=0.8)
    t = mat("tyre", "#2B2838", rough=0.9)
    l = mat("headlight", "#FFE2A0", emit=2.5)
    k.at(x, y, z, rz=rz, s=s)
    k.box(body, 0, 0, 0.055, 0.56, 0.25, 0.10, 0.03)
    k.box(body, -0.03, 0, 0.15, 0.33, 0.22, 0.10, 0.035)
    k.box(g, -0.03, 0, 0.165, 0.335, 0.19, 0.058, 0.01)
    k.box(g, -0.03, 0, 0.165, 0.27, 0.224, 0.058, 0.01)
    for a in (-0.17, 0.17):
        for b in (-0.115, 0.115):
            wheel(k, t, a, b, 0.058, 0.058, 0.022)
    for b in (-0.08, 0.08):
        k.ball(l, 0.278, b, 0.112, 0.022, 6, 4)
    k.pop()


def column(k, x, y, z, h, r=0.11, m=None):
    """Fluted ancient column."""
    m = m or mat("marble", "#F6E4CB", rough=0.8, vary=0.10, scale=8)
    n = 20
    k.box(m, x, y, z, r * 2.7, r * 2.7, 0.06)
    k.lathe(
        m, [(r * 1.25, 0.06), (r * 1.32, 0.085), (r * 1.25, 0.11), (r * 1.02, 0.125)], 16, x, y, z
    )
    v = []
    f = []
    for t in range(5):
        q = t / 4
        rr = r * (1 - 0.14 * q)
        zz = z + 0.12 + (h - 0.32) * q
        for i in range(n):
            a = i / n * TAU
            e = rr * (1 if i % 2 else 0.90)
            v.append((x + e * math.cos(a), y + e * math.sin(a), zz))
    for t in range(4):
        for i in range(n):
            f.append((t * n + i, t * n + (i + 1) % n, (t + 1) * n + (i + 1) % n, (t + 1) * n + i))
    k.add(v, f, m)
    top = z + h - 0.20
    k.lathe(
        m,
        [(r * 0.90, 0), (r * 0.98, 0.03), (r * 1.05, 0.06), (r * 1.45, 0.15), (r * 1.2, 0.152)],
        12,
        x,
        y,
        top,
    )
    k.box(m, x, y, top + 0.15, r * 2.8, r * 2.8, 0.05)
