"""Ground for a small planet: a height map with a shore, painted by hand-written rules."""

import bpy, math
from mathutils import Vector, noise
from kit import *


def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def bay(phi, at, width, depth):
    d = (phi - at + math.pi) % TAU - math.pi
    return depth * math.exp(-((d / width) ** 2))


def bump(x, y, cx, cy, r, h=1.0):
    return h * smooth(1, 0, math.hypot(x - cx, y - cy) / r)


def n2(x, y, s=1.0, z=0.0):
    return noise.noise(Vector((x * s, y * s, z)))


def ground(name, coast, height, paint, far=6.6, rings=50, seg=132):
    v = [(0, 0, height(0, 0))]
    f = []
    for i in range(1, rings + 1):
        q = far * (i / rings) ** 0.85
        for j in range(seg):
            a = j / seg * TAU
            x, y = q * math.cos(a), q * math.sin(a)
            v.append((x, y, height(x, y)))
    for j in range(seg):
        f.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(rings - 1):
        for j in range(seg):
            a, b = 1 + i * seg + j, 1 + i * seg + (j + 1) % seg
            f.append((a, a + seg, b + seg, b))
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    wet, deep = Vector(srgb("#D9A873")), Vector(srgb("#3E8F9A"))
    for i, p in enumerate(v):
        s = coast(math.atan2(p[1], p[0])) - math.hypot(p[0], p[1])
        c = Vector(paint(p[0], p[1], s, p[2]))
        c = wet.lerp(c, smooth(0.02, 0.16, s))
        c = deep.lerp(c, smooth(-0.75, -0.05, s))
        col.data[i].color = (*c, 1)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.95
    me.materials.append(m)
    for q in me.polygons:
        q.use_smooth = True
    return ob


def shades(*hexes):
    return [Vector(srgb(h)) for h in hexes]


def path(k, m, pts, w, height, floor=-9, z=0.012):
    v = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        d = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        s = Vector((-d.y, d.x)) * w / 2
        for q in (1, 0, -1):
            px, py = x + s.x * q, y + s.y * q
            v.append((px, py, max(height(px, py), floor) + z))
    k.add(
        v,
        [
            (3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3)
            for i in range(n - 1)
            for j in (0, 1)
        ],
        m,
    )


def curve(pts, n=10):
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for j in range(n):
            t = j / n
            out.append(
                tuple(
                    0.5
                    * (
                        2 * b
                        + (c - a) * t
                        + (2 * a - 5 * b + 4 * c - d) * t * t
                        + (3 * b - a - 3 * c + d) * t**3
                    )
                    for a, b, c, d in zip(p0, p1, p2, p3)
                )
            )
    return out + [pts[-1]]


def circle(r, n=40, cx=0, cy=0):
    return [(cx + r * math.cos(i / n * TAU), cy + r * math.sin(i / n * TAU)) for i in range(n)]
