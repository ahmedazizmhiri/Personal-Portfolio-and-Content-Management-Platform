"""The name, built like a seaside hotel: white walls, lit windows, palms on the roof."""

import pathlib
import math, random
import bpy
from mathutils import Vector
from kit import *
from nature import *

WRAP = False
R = 0
SEA = None
SUN = (-0.80, -0.52, 0.30)
LIVE = ()
DEPTH = 0.62


def glyph(char, font):
    """Outline of a letter as flat polygons: [(points, is_hole)]."""
    c = bpy.data.curves.new("t", "FONT")
    c.font = font
    c.body = char
    c.size = 2.2
    c.resolution_u = 5
    o = bpy.data.objects.new("t", c)
    bpy.context.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = o.evaluated_get(dg).to_mesh()
    tris = [[tuple(me.vertices[i].co[:2]) for i in p.vertices] for p in me.polygons]
    o.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(o)
    return tris


def solid(char, font, bevel):
    c = bpy.data.curves.new("s", "FONT")
    c.font = font
    c.body = char
    c.size = 2.2
    c.resolution_u = 6
    c.extrude = DEPTH / 2 - bevel
    c.bevel_depth = bevel
    c.bevel_resolution = 2
    c.offset = -bevel
    o = bpy.data.objects.new("s", c)
    bpy.context.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    return me


def inside(p, tris):
    for t in tris:
        for i in range(1, len(t) - 1):
            a, b, c = t[0], t[i], t[i + 1]
            s = lambda q, r: (r[0] - q[0]) * (p[1] - q[1]) - (r[1] - q[1]) * (p[0] - q[0])
            x, y, z = s(a, b), s(b, c), s(c, a)
            if (x >= 0 and y >= 0 and z >= 0) or (x <= 0 and y <= 0 and z <= 0):
                return True
    return False


def window(k, x, z, y, s, rng):
    """Arched window with a pale frame and, sometimes, a balcony with flowers."""
    q = rng.random()
    w, h = 0.105 * s, 0.175 * s
    glass = (
        mat("window warm", "#FFA53A", emit=1.9)
        if q < 0.50
        else (
            mat("window soft", "#F47B3C", emit=1.2)
            if q < 0.68
            else mat("window dark", "#3E4C93", rough=0.15, spec=0.8)
        )
    )
    k.tag = rng.random()
    trim = mat("trim", "#FFFFFF", rough=0.8)
    k.at(x, y, z)
    a = arch_outline(w, h, h * 0.62, 0.2, 6)
    b = arch_outline(w + 0.034 * s, h + 0.020 * s, h * 0.62, 0.2, 6)
    k.add([(p, -0.012, r) for p, r in a], [tuple(range(len(a) - 1, -1, -1))], glass)
    v = (
        [(p, -0.024, r) for p, r in b]
        + [(p, -0.024, r) for p, r in a]
        + [(p, 0, r) for p, r in b]
        + [(p, -0.010, r) for p, r in a]
    )
    n = len(a)
    k.add(
        v,
        [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)]
        + [(i, i + 1, 2 * n + i + 1, 2 * n + i) for i in range(n - 1)]
        + [(n + i, 3 * n + i, 3 * n + i + 1, n + i + 1) for i in range(n - 1)],
        trim,
    )
    if rng.random() < 0.55:
        k.box(trim, 0, -0.055 * s, -0.022 * s, w + 0.07 * s, 0.10 * s, 0.02 * s)
        k.box(
            mat("wall", "#FBF1E2", rough=0.9), 0, -0.098 * s, 0, w + 0.07 * s, 0.014 * s, 0.05 * s
        )
        if rng.random() < 0.5:
            c = ("#E8357F", "#FF5C8A", "#FF7A4D")[rng.randrange(3)]
            for i in range(3):
                k.ball(
                    mat("bush#4F7D3A", "#4F7D3A", rough=0.9, second="#7FA04A", scale=16),
                    (-0.045 + i * 0.045) * s,
                    -0.105 * s,
                    0.055 * s,
                    0.028 * s,
                    6,
                    4,
                    0.8,
                    0.5,
                    i,
                )
            for i in range(11):
                k.gem(
                    mat("flower" + c, c, rough=0.7),
                    rng.uniform(-0.075, 0.075) * s,
                    -0.115 * s - rng.uniform(0, 0.02),
                    0.05 * s + rng.uniform(-0.045, 0.035) * s,
                    0.013 * s,
                    i,
                )
    k.pop()
    k.tag = 0.0


def letter(k, char, x0, font, rng, roof):
    wall = mat("wall", "#FBF1E2", rough=0.9, vary=0.05, scale=3)
    tris = glyph(char, font)
    me = solid(char, font, 0.045)
    xs = [p[0] for t in tris for p in t]
    zs = [p[1] for t in tris for p in t]
    lo, hi, top = min(xs), max(xs), max(zs)
    k.at(x0 - lo, 0, 0)
    # the letter stands upright: its face looks towards -y
    k.add(
        [(v.co.x, -v.co.z, v.co.y) for v in me.vertices],
        [tuple(p.vertices) for p in me.polygons],
        wall,
    )
    s = 1.0
    gx, gz = 0.245, 0.315
    cols = max(1, int((hi - lo) / gx))
    off = lo + ((hi - lo) - (cols - 1) * gx) / 2
    ok = lambda x, z, g=0.02: all(
        inside((x + dx, z + dz), tris)
        for dx in (-0.075 - g, 0, 0.075 + g)
        for dz in (-0.03 - g, 0.09, 0.20 + g)
    )
    for j in range(7):
        z = 0.10 + j * gz
        row = []
        x = lo + 0.09
        while x < hi - 0.05:  # windows find their own place along each floor
            if ok(x, z):
                row.append(x)
                x += gx
            else:
                x += 0.02
        for x in row:
            window(k, x, z, -DEPTH / 2, s, rng)

    # life on the roof
    def roof_at(x):
        z = top
        while z > 0 and not inside((x, z - 0.012), tris):
            z -= 0.012
        return z

    for f, kind in roof:
        x = lo + (hi - lo) * f
        z = roof_at(x) - 0.02
        if kind == "palm":
            palm(
                k,
                x,
                0.02,
                z,
                rng.uniform(0.52, 0.74),
                (rng.uniform(-0.14, 0.14), -0.05),
                rng,
                10,
                rng.uniform(0.36, 0.44),
            )
        elif kind == "parasol":
            parasol(k, x, -0.05, z, "#FF6F52", r=0.19, h=0.32)
            sunbed(k, x + 0.16, -0.02, z, 0.5)
        elif kind == "parasol2":
            parasol(k, x, -0.05, z, "#1FA3B5", r=0.19, h=0.32)
            sunbed(k, x - 0.16, -0.02, z, -0.4, "#FFC24B")
        elif kind == "bush":
            bush(k, x, -0.12, z, 0.085, flowers="#E8357F", rng=rng)
            bush(k, x + 0.12, 0.05, z, 0.07, rng=rng, seed=3)
        elif kind == "dome":
            t = mat("dome", "#17A2B5", rough=0.45)
            k.lathe(
                wall,
                [(0.17, 0), (0.17, 0.07), (0.18, 0.07), (0.18, 0.085), (0, 0.085)],
                16,
                x,
                0,
                z,
            )
            k.lathe(
                t,
                [
                    (0.158 * math.cos(q), 0.17 * math.sin(q))
                    for q in [i / 7 * math.pi / 2 for i in range(7)]
                ]
                + [(0, 0.178)],
                16,
                x,
                0,
                z + 0.085,
            )
            k.tube(
                mat("gold", "#F2B84B", rough=0.3), [(x, 0, z + 0.26), (x, 0, z + 0.36)], 0.008, 5
            )
    k.pop()
    return hi - lo


ROOFS = {
    "ahmed": [
        [(0.5, "dome")],
        [(0.16, "palm"), (0.86, "parasol")],
        [(0.12, "bush"), (0.88, "palm")],
        [(0.3, "parasol2"), (0.8, "bush")],
        [(0.38, "palm")],
    ],
    "aziz": [
        [(0.5, "palm")],
        [(0.25, "parasol"), (0.78, "bush")],
        [(0.5, "dome")],
        [(0.22, "bush"), (0.74, "palm")],
    ],
    "mhiri": [
        [(0.12, "palm"), (0.88, "bush")],
        [(0.16, "parasol2"), (0.86, "palm")],
        [(0.5, "dome")],
        [(0.34, "palm")],
        [(0.5, "parasol")],
    ],
}


def build(word):
    font = bpy.data.fonts.load(str(pathlib.Path(__file__).parents[1] / "title.ttf"))
    rng = random.Random(sum(map(ord, word)) + 3)
    k = Kit(word)
    x = 0
    for c, roof in zip(word.upper(), ROOFS[word]):
        x += letter(k, c, x, font, rng, roof) + 0.16
    w = x - 0.16
    k.verts = [Vector((v.x - w / 2, v.y, v.z)) for v in k.verts]
    return {word: k.build(35)}
