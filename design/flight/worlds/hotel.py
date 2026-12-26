"""World: the hotels by the sea (El Mouradi). Built flat, front towards -y, then wrapped."""

import math, random
import bpy, bmesh
from mathutils import Vector, noise
from kit import *
from nature import *

R = 8.0
LIVE = ()
rng = random.Random(16)


def coast(phi):
    """Distance from the centre to the water, by direction."""
    base = (
        5.0
        + 0.34 * math.sin(phi * 3 + 0.6)
        + 0.20 * math.sin(phi * 5 - 1.1)
        + 0.10 * math.sin(phi * 9 + 2)
    )

    def bay(at, width, depth):
        d = (phi - at + math.pi) % TAU - math.pi
        return depth * math.exp(-((d / width) ** 2))

    return base - bay(-1.38, 0.40, 1.15) + bay(-0.62, 0.22, 0.55) + bay(-2.35, 0.26, 0.45)


def height(x, y):
    rho = math.hypot(x, y)
    s = coast(math.atan2(y, x)) - rho
    if s < 0:
        return max(-0.55, s * 0.42)
    beach = 1 - math.exp(-s / 0.55)
    hill = noise.noise(Vector((x * 0.55, y * 0.55, 3))) * 0.5 + 0.5
    back = smooth(0.8, 3.6, y) * smooth(0.4, 1.6, s)
    pool = 1 - smooth(1.0, 1.18, math.hypot(x / 1.95, (y + 0.62) / 1.12))
    lawn = (
        0.035
        * (noise.noise(Vector((x * 1.4, y * 1.4, 7))) + 0.3)
        * smooth(0.9, 1.6, s)
        * (1 - smooth(0.3, 1.0, y))
    )
    return (
        0.20 * beach
        + lawn
        + 0.34 * back * hill * smooth(2.0, 3.4, max(abs(x), y * 0.9))
        - 0.16 * pool
    )


def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


G = 0.20  # ground level around the hotel


def land():
    rings, seg = 50, 132
    v = [(0, 0, height(0, 0))]
    f = []
    far = 6.6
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
    me = bpy.data.meshes.new("land")
    me.from_pydata(v, [], f)
    ob = bpy.data.objects.new("land", me)
    bpy.context.collection.objects.link(ob)
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    sand, wet, grass, dry, deep = (
        Vector(srgb(c)) for c in ("#F6D5A2", "#D9A873", "#7FA244", "#B7B45A", "#3E8F9A")
    )
    for i, p in enumerate(v):
        s = coast(math.atan2(p[1], p[0])) - math.hypot(p[0], p[1])
        n = (
            noise.noise(Vector((p[0] * 1.1, p[1] * 1.1, 9))) * 0.5
            + noise.noise(Vector((p[0] * 4, p[1] * 4, 2))) * 0.2
        )
        green = smooth(0.85, 1.25, s + n * 0.9)
        c = sand.lerp(grass.lerp(dry, smooth(-0.1, 0.5, n)), green)
        c = wet.lerp(c, smooth(0.02, 0.16, s))
        c = deep.lerp(c, smooth(-0.75, -0.05, s))
        col.data[i].color = (*c, 1)
    m = bpy.data.materials.new("land")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Specular IOR Level"].default_value = 0.1
    at = nt.nodes.new("ShaderNodeVertexColor")
    at.layer_name = "Col"
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 26
    n1.inputs["Detail"].default_value = 6
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs["Factor"].default_value = 1
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position = 0.3
    rp.color_ramp.elements[0].color = (0.80, 0.80, 0.80, 1)
    rp.color_ramp.elements[1].position = 0.7
    rp.color_ramp.elements[1].color = (1.12, 1.12, 1.12, 1)
    ge = nt.nodes.new("ShaderNodeNewGeometry")
    nt.links.new(ge.outputs["Position"], n1.inputs["Vector"])
    nt.links.new(n1.outputs["Fac"], rp.inputs["Fac"])
    nt.links.new(at.outputs["Color"], mx.inputs[6])
    nt.links.new(rp.outputs["Color"], mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    return ob


# ------------------------------------------------------------------ the hotel
WALL = lambda: mat("wall", "#FBF1E2", rough=0.9, vary=0.05, scale=5)
TRIM = lambda: mat("trim", "#FFFFFF", rough=0.8)
BLUE = lambda: mat("blue", "#1F6FC4", rough=0.55)
TILE = lambda: mat("roof tile", "#D9704A", rough=0.85, vary=0.22, scale=22)
STONE = lambda: mat("stone", "#EFD9B8", rough=0.9, vary=0.10, scale=12)


def glass():
    q = rng.random()
    if q < 0.42:
        return mat("window warm", "#FFA53A", emit=1.5)
    if q < 0.60:
        return mat("window soft", "#F47B3C", emit=0.9)
    return mat("window dark", "#3E4C93", rough=0.15, spec=0.8)


BW, FH = 0.46, 0.40


def bay(k, w=BW, balcony=True, flowers=False, small=False):
    """One hotel room, seen from outside. In the xz plane, facing -y."""
    k.tag = rng.random()
    if small:
        wall_with_arch(k, WALL(), w, FH, 0.17, 0.21, 0.13, 0.07, glass(), 0.09, 6)
        k.box(TRIM(), 0, -0.012, 0.075, 0.22, 0.03, 0.018)
        return
    wall_with_arch(k, WALL(), w, FH, 0.30, 0.315, 0.20, 0.17, glass(), 0, 7)
    k.box(BLUE(), 0, 0.155, 0, 0.014, 0.014, 0.30)
    if balcony:
        k.box(TRIM(), 0, -0.075, -0.018, 0.40, 0.17, 0.03)
        k.box(WALL(), 0, -0.148, 0.012, 0.40, 0.022, 0.085)
        k.box(TRIM(), 0, -0.150, 0.092, 0.42, 0.034, 0.016)
        for s in (-1, 1):
            k.box(WALL(), s * 0.189, -0.08, 0.012, 0.022, 0.135, 0.085)
        if flowers:
            c = ("#E8357F", "#FF5C8A", "#FF7A4D")[rng.randrange(3)]
            for i in range(4):
                k.ball(
                    mat("bush#4F7D3A", "#4F7D3A", rough=0.9, second="#7FA04A", scale=16),
                    -0.14 + i * 0.093,
                    -0.165,
                    0.105,
                    0.043 + rng.random() * 0.012,
                    6,
                    4,
                    0.8,
                    0.5,
                    i,
                )
            fm = mat("flower" + c, c, rough=0.7)
            for i in range(16):
                k.gem(
                    fm,
                    rng.uniform(-0.18, 0.18),
                    -0.165 - rng.uniform(0.02, 0.045),
                    0.085 + rng.uniform(-0.04, 0.06),
                    0.016,
                    i,
                )


def facade(k, n, floors, skip=lambda i, j: False, small=False, balcony=True, first=0):
    """n rooms wide, centred on x, facing -y."""
    for j in range(first, floors):
        for i in range(n):
            if skip(i, j):
                continue
            k.at((i - (n - 1) / 2) * BW, 0, j * FH)
            bay(k, balcony=balcony and j > 0, flowers=rng.random() < 0.22, small=small)
            k.pop()
        k.box(TRIM(), 0, -0.008, (j + 1) * FH - 0.022, n * BW + 0.02, 0.03, 0.022)


def block(
    k, n, m, floors, front=True, back="small", left="small", right="small", roof=True, first=0
):
    """A building n rooms wide and m rooms deep. Origin at the middle of the front wall."""
    w, d, h = n * BW, m * BW, floors * FH
    if front:
        facade(k, n, floors, first=first)
    k.at(0, d, 0, rz=math.pi)
    facade(k, n, floors, small=back == "small")
    k.pop()
    k.at(-w / 2, d / 2, 0, rz=-math.pi / 2)
    facade(k, m, floors, small=left == "small")
    k.pop()
    k.at(w / 2, d / 2, 0, rz=math.pi / 2)
    facade(k, m, floors, small=right == "small")
    k.pop()
    if roof:
        k.box(STONE(), 0, d / 2, h - 0.03, w - 0.02, d - 0.02, 0.03)
        for x, y, a, b in (
            (0, 0.02, w + 0.06, 0.06),
            (0, d - 0.02, w + 0.06, 0.06),
            (-w / 2 + 0.0, d / 2, 0.06, d + 0.06),
            (w / 2, d / 2, 0.06, d + 0.06),
        ):
            k.box(WALL(), x, y, h - 0.01, a, b, 0.12)
            k.box(TRIM(), x, y, h + 0.105, a + 0.02, b + 0.02, 0.02)


def dome(k, x, y, z, r, color="#17A2B5", drum=0.10):
    k.lathe(
        WALL(),
        [
            (r * 1.04, 0),
            (r * 1.04, drum),
            (r * 1.10, drum),
            (r * 1.10, drum + 0.02),
            (r * 0.98, drum + 0.02),
        ],
        20,
        x,
        y,
        z,
    )
    prof = [
        (r * math.cos(t) * (1 + 0.05 * math.sin(2 * t)), r * 1.06 * math.sin(t))
        for t in [i / 9 * math.pi / 2 for i in range(9)]
    ] + [(0, r * 1.12)]
    k.lathe(mat("dome" + color, color, rough=0.45, vary=0.06), prof, 20, x, y, z + drum + 0.02)
    k.tube(
        mat("gold", "#F2B84B", rough=0.3, metal=0.6),
        [(x, y, z + drum + r * 1.1), (x, y, z + drum + r * 1.1 + 0.14)],
        0.008,
        5,
    )
    k.ball(
        mat("gold", "#F2B84B", rough=0.3, metal=0.6), x, y, z + drum + r * 1.1 + 0.15, 0.022, 8, 5
    )


def tower(k, x, y, s, h, color="#17A2B5"):
    k.box(WALL(), x, y, 0, s, s, h, 0.012)
    k.box(TRIM(), x, y, h, s + 0.07, s + 0.07, 0.04, 0.01)
    for a in range(4):
        k.at(x, y, h - 0.46, rz=a * math.pi / 2).at(0, -s / 2 - 0.002, 0)
        for dx in (-0.11, 0.11):
            k.at(dx, 0, 0)
            wall_with_arch(
                k,
                WALL(),
                0.22,
                0.36,
                0.14,
                0.28,
                0.17,
                0.05,
                mat("window warm", "#FFA53A", emit=1.5),
                0.03,
                7,
            )
            k.pop()
        k.pop()
        k.pop()
        k.at(x, y, h * 0.42, rz=a * math.pi / 2).at(0, -s / 2 - 0.002, 0)
        wall_with_arch(k, WALL(), 0.24, 0.34, 0.12, 0.26, 0.16, 0.05, glass(), 0.04, 7)
        k.pop()
        k.pop()
    dome(k, x, y, h + 0.04, s * 0.40, color)


def tiled_roof(k, x, y, z, w, d, h):
    """Small hipped roof with rows of round tiles."""
    a, b = w / 2, d / 2
    r = max(0, a - b)
    t = TILE()
    k.add(
        [
            (x - a, y - b, z),
            (x + a, y - b, z),
            (x + a, y + b, z),
            (x - a, y + b, z),
            (x - r, y, z + h),
            (x + r, y, z + h),
        ],
        [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)],
        t,
    )
    n = int(w / 0.045)
    for s in (-1, 1):
        for i in range(n):
            u = -a + (i + 0.5) * w / n
            reach = 1 if abs(u) <= r else max(0, (a - abs(u)) / b)
            if reach > 0.08:
                k.tube(
                    t,
                    [
                        (x + u, y + s * b * 1.02, z + 0.006),
                        (x + u, y + s * b * (1 - reach), z + h * reach + 0.006),
                    ],
                    0.014,
                    5,
                    False,
                )


def hotel(k):
    k.at(0, 1.25, G)
    # terrace in front of the ground floor
    k.box(STONE(), 0, -0.35, -0.10, 7.0, 1.0, 0.12)
    # main building, stepped towards the middle
    k.at(0, 0, 0)
    block(k, 9, 3, 5)
    k.pop()
    for s in (-1, 1):
        k.at(s * 2.92, 0.1, 0)
        block(k, 3, 3, 4)
        k.pop()
        # wings that reach towards the pool, one floor lower at each step
        k.at(s * 3.05, -1.28, 0, rz=-s * math.pi / 2)
        block(k, 5, 2, 3)
        k.pop()
        k.at(s * 3.05, -2.78, 0, rz=-s * math.pi / 2)
        block(k, 2, 2, 2)
        k.pop()
        tower(k, s * 3.86, 0.55, 0.62, 2.35)
        tower(k, s * 2.12, 0.02, 0.46, 2.42, "#F2B84B" if s > 0 else "#F2B84B")
        # pergola on the roof
        for i in range(5):
            k.box(
                mat("deck wood", "#C98F56", rough=0.7, vary=0.15, scale=30),
                s * 2.95 - 0.4 + i * 0.2,
                0.55,
                4 * FH + 0.42,
                0.03,
                0.8,
                0.025,
            )
        for px in (-0.4, 0.4):
            for py in (0.2, 0.9):
                k.box(TRIM(), s * 2.95 + px, py, 4 * FH, 0.035, 0.035, 0.42)
    k.tag = 0.02
    # entrance: a tall gate in a tiled frame
    k.at(0, -0.16, 0)
    k.box(WALL(), 0, 0.24, 0, 1.25, 0.24, 1.72)
    for s in (-1, 1):
        k.box(WALL(), s * 0.565, 0.03, 0, 0.12, 0.20, 1.72)
    k.box(WALL(), 0, 0.03, 1.60, 1.25, 0.20, 0.12)
    k.box(TRIM(), 0, 0.10, 1.72, 1.34, 0.38, 0.05, 0.01)
    k.at(0, -0.055, 0)
    wall_with_arch(
        k,
        BLUE(),
        1.02,
        1.62,
        0.62,
        1.18,
        0.74,
        0.16,
        mat("gate glow", "#FF9A2E", emit=1.5),
        0,
        16,
        0.5,
    )
    k.pop()
    tl = [
        mat("tile a", "#FFFFFF", rough=0.4),
        mat("tile b", "#2AA6B8", rough=0.4),
        mat("tile c", "#F2B84B", rough=0.4),
    ]
    for i in range(12):
        for side in (-1, 1):
            k.box(tl[i % 3], side * 0.46, -0.062, 0.05 + i * 0.105, 0.07, 0.02, 0.07)
    for i in range(9):
        k.box(tl[(i + 1) % 3], -0.42 + i * 0.105, -0.062, 1.42, 0.07, 0.02, 0.07)
    dome(k, 0, 0.32, 1.77, 0.36)
    k.pop()
    # roof garden
    for i in range(14):
        bush(
            k,
            rng.uniform(-1.9, 1.9),
            rng.uniform(0.3, 1.1),
            5 * FH,
            rng.uniform(0.05, 0.09),
            seed=i,
        )
    for x in (-1.35, -0.75, 0.75, 1.35):
        parasol(k, x, 0.75, 5 * FH, "#F2B84B", r=0.2, h=0.3)
    k.pop()


# ------------------------------------------------------------------ gardens, pool, beach
def pool_outline(grow=0, n=64):
    pts = []
    for i in range(n):
        a = i / n * TAU
        r = 1 / math.sqrt((math.cos(a) / 1.42) ** 2 + (math.sin(a) / 0.58) ** 2)
        r *= 1 + 0.13 * math.cos(2 * a) + 0.07 * math.sin(3 * a + 0.4)
        r += grow
        pts.append((r * math.cos(a), r * math.sin(a) - 0.62))
    return pts


def ring(k, m, inner, outer, z0, z1):
    n = len(inner)
    v = (
        [(x, y, z1) for x, y in inner]
        + [(x, y, z1) for x, y in outer]
        + [(x, y, z0) for x, y in outer]
        + [(x, y, z0) for x, y in inner]
    )
    k.add(
        v,
        [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
        + [(n + i, 2 * n + i, 2 * n + (i + 1) % n, n + (i + 1) % n) for i in range(n)]
        + [(3 * n + i, i, (i + 1) % n, 3 * n + (i + 1) % n) for i in range(n)],
        m,
    )


def path(k, m, pts, w, z=0.012):
    v = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        d = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        s = Vector((-d.y, d.x)) * w / 2
        for q in (1, -1):
            px, py = x + s.x * q, y + s.y * q
            v.append((px, py, max(height(px, py), G) + z))
    k.add(v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], m)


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


def gardens(k):
    stone = STONE()
    deck = mat("pool deck", "#F3E3C8", rough=0.9, vary=0.06, scale=14)
    k.disc(deck, pool_outline(0.62), G + 0.025, 9, wall=0.14)
    ring(
        k, mat("pool rim", "#FFFFFF", rough=0.6), pool_outline(0), pool_outline(0.075), G, G + 0.055
    )
    # sunbeds and parasols around the pool
    out = pool_outline(0.34)
    for i in range(2, 64, 5):
        x, y = out[i]
        if y > -0.28 and abs(x) < 0.9:
            continue
        a = math.atan2(y + 0.62, x)
        parasol(
            k,
            x,
            y,
            G + 0.015,
            *(("#FF6F52", "#FFF6E8") if i % 2 else ("#FFC24B", "#FFF6E8")),
            r=0.21,
            h=0.34
        )
        for s in (-1, 1):
            sunbed(
                k,
                x + math.cos(a + math.pi / 2) * 0.14 * s,
                y + math.sin(a + math.pi / 2) * 0.14 * s,
                G + 0.015,
                a + math.pi / 2,
                ("#2AA6B8", "#FF6F52")[i % 2],
            )
    path(k, stone, curve([(0, -1.62), (0.1, -2.1), (0.62, -2.65), (0.95, -3.2)]), 0.24)
    path(k, stone, curve([(-1.9, -0.7), (-2.4, -1.4), (-2.2, -2.3), (-1.5, -2.9)]), 0.16)
    path(k, stone, curve([(1.9, -0.7), (2.4, -1.5), (2.3, -2.4), (1.6, -2.9), (0.95, -3.1)]), 0.16)
    # back of the hotel: arrival drive
    road = mat("road", "#8D7F96", rough=0.95, vary=0.06, scale=18)
    path(
        k,
        road,
        curve(
            [
                (-4.6, 3.05),
                (-3.2, 3.3),
                (-1.4, 3.42),
                (0, 3.45),
                (1.4, 3.42),
                (3.2, 3.3),
                (4.6, 3.0),
            ]
        ),
        0.42,
        0.02,
    )
    k.lathe(stone, [(0.62, 0), (0.62, 0.05), (0.55, 0.05), (0.55, 0.02), (0, 0.02)], 28, 0, 3.95, G)
    k.lathe(
        TRIM(),
        [
            (0.20, 0),
            (0.20, 0.10),
            (0.05, 0.12),
            (0.05, 0.26),
            (0.16, 0.30),
            (0.17, 0.33),
            (0, 0.31),
        ],
        18,
        0,
        3.95,
        G,
    )
    # planting
    spots = [
        (-1.62, -0.02),
        (1.62, -0.02),
        (-2.05, -1.5),
        (2.05, -1.5),
        (-1.1, -1.75),
        (1.15, -1.95),
        (-0.55, -1.98),
        (-3.0, -2.35),
        (3.1, -2.3),
        (-2.72, -3.0),
        (2.7, -2.95),
        (-4.4, -0.2),
        (4.45, -0.4),
        (-4.55, 0.9),
        (4.6, 0.8),
        (-4.2, -1.5),
        (4.15, -1.7),
        (-0.62, 4.35),
        (0.7, 4.4),
        (-1.7, 3.95),
        (1.8, 3.9),
        (-3.6, -2.6),
        (3.75, -2.5),
        (0.2, -2.7),
        (-1.9, -3.25),
    ]
    for i, (x, y) in enumerate(spots):
        out2 = math.hypot(x, y) or 1
        h = rng.uniform(0.78, 1.28)
        palm(
            k,
            x,
            y,
            max(height(x, y), 0.02) - 0.02,
            h,
            (x / out2 * rng.uniform(0.02, 0.2), y / out2 * rng.uniform(0.02, 0.2)),
            rng,
            11,
            rng.uniform(0.50, 0.62),
        )
    for i in range(90):
        a = rng.random() * TAU
        q = rng.uniform(1.6, 4.4)
        x, y = q * math.cos(a), q * math.sin(a)
        if (
            coast(a) - q < 1.05
            or (abs(x) < 4.35 and 0.7 < y < 2.9)
            or (abs(x) < 1.95 and -1.55 < y < 0.7)
            or abs(y - 3.3) < 0.45
        ):
            continue
        bush(
            k,
            x,
            y,
            max(height(x, y), G) - 0.02,
            rng.uniform(0.07, 0.15),
            seed=i,
            flowers=("#E8357F", "#FF7AA8", None, "#FFC24B", None)[i % 5],
            rng=rng,
        )
    for x in (-3.35, -2.75, -2.15, 2.15, 2.75, 3.35):
        cypress(
            k,
            x,
            3.72 + 0.1 * math.sin(x * 5),
            max(height(x, 3.72), G) - 0.02,
            rng.uniform(0.8, 1.1),
        )
    for i, (x, y) in enumerate(
        [
            (-4.0, 2.2),
            (4.1, 2.1),
            (-3.4, 4.0),
            (3.5, 3.95),
            (-1.0, 4.75),
            (1.2, 4.7),
            (4.7, 1.6),
            (-4.75, 1.7),
        ]
    ):
        pine(k, x, y, max(height(x, y), G) - 0.02, rng.uniform(0.75, 1.0), i, rng)
    for x, y in (
        (-0.75, -1.52),
        (0.75, -1.60),
        (-1.75, -1.1),
        (1.8, -1.1),
        (0.38, -2.25),
        (0.98, -2.72),
        (-2.55, -1.75),
        (2.55, -1.8),
        (-0.9, 3.12),
        (0.9, 3.12),
        (-2.4, 3.05),
        (2.4, 3.05),
        (-0.8, 0.55),
        (0.8, 0.55),
    ):
        lamp(k, x, y, max(height(x, y), G))


def beach(k):
    """Rows of parasols on the sand, a straw bar, a pier and boats."""
    wood = mat("deck wood", "#C98F56", rough=0.7, vary=0.15, scale=30)
    straw = mat("straw", "#E2B565", rough=0.95, vary=0.25, scale=40)
    for row in range(2):
        for i in range(11):
            a = -1.86 + i * 0.092 + row * 0.03
            q = coast(a) - 0.36 - row * 0.36
            x, y = q * math.cos(a), q * math.sin(a)
            if abs(a + 1.28) < 0.06:
                continue
            parasol(
                k,
                x,
                y,
                height(x, y) - 0.01,
                *(("#FF6F52", "#FFF6E8") if (i + row) % 2 else ("#1FA3B5", "#FFF6E8")),
                r=0.17,
                h=0.30
            )
            sunbed(
                k,
                x + 0.10,
                y - 0.02,
                height(x, y) - 0.005,
                rng.uniform(-0.2, 0.2) + math.pi,
                "#FFC24B" if row else "#2AA6B8",
            )
    # pier
    a = -1.28
    c, s = math.cos(a), math.sin(a)
    start = coast(a) - 0.5
    k.at(0, 0, 0, rz=a)
    for i in range(30):
        k.box(wood, start + i * 0.072, 0, 0.085, 0.064, 0.26, 0.018)
    for i in range(8):
        for e in (-0.12, 0.12):
            k.tube(
                wood,
                [(start + 0.05 + i * 0.29, e, -0.6), (start + 0.05 + i * 0.29, e, 0.20)],
                0.016,
                6,
            )
    k.box(wood, start + 2.28, 0, 0.085, 0.52, 0.62, 0.018)
    k.at(start + 2.28, 0, 0.10)
    for px in (-0.2, 0.2):
        for py in (-0.24, 0.24):
            k.tube(wood, [(px, py, 0), (px, py, 0.40)], 0.014, 6)
    k.lathe(straw, [(0.44, 0.36), (0.30, 0.47), (0.13, 0.60), (0, 0.70)], 14)
    k.lathe(straw, [(0.44, 0.36), (0.10, 0.42), (0, 0.42)], 14)
    lamp(k, 0, 0, 0, 0.28)
    k.pop()
    k.pop()
    # straw bar
    k.at(-2.35, -3.2, height(-2.35, -3.2), rz=0.35, s=0.78)
    k.lathe(wood, [(0.30, 0), (0.30, 0.20), (0.34, 0.20), (0.34, 0.225), (0, 0.225)], 18)
    for i in range(6):
        k.tube(
            wood,
            [
                (0.36 * math.cos(i / 6 * TAU), 0.36 * math.sin(i / 6 * TAU), 0),
                (0.36 * math.cos(i / 6 * TAU), 0.36 * math.sin(i / 6 * TAU), 0.46),
            ],
            0.014,
            5,
        )
    k.lathe(straw, [(0.60, 0.40), (0.42, 0.54), (0.18, 0.72), (0, 0.82)], 16)
    k.lathe(straw, [(0.60, 0.40), (0.20, 0.46), (0, 0.46)], 16)
    k.ball(mat("lamp glow", "#FFC070", emit=5), 0, 0, 0.36, 0.04, 8, 6)
    k.pop()
    for i, (x, y, r) in enumerate(
        [
            (3.55, -3.35, 0.2),
            (3.85, -3.05, 0.14),
            (3.3, -3.62, 0.11),
            (-3.75, -3.2, 0.19),
            (-3.95, -2.85, 0.13),
            (-4.9, 1.6, 0.2),
            (4.95, 1.9, 0.22),
            (0.6, 5.2, 0.2),
            (-1.4, 5.1, 0.16),
        ]
    ):
        rock(k, x, y, height(x, y), r, i)


def boats(k):
    a = -1.28
    q = coast(a) + 0.75
    rowboat(k, q * math.cos(a) + 0.33, q * math.sin(a) + 0.10, 0.01, 2.95 + 0.2, 1.0, "#2A6FD0")
    rowboat(k, q * math.cos(a) - 0.22, q * math.sin(a) - 0.10, 0.01, 2.8, 1.0, "#FF6F52")
    sailboat(k, 2.55, -4.95, 0.02, 0.9, 0.95)
    sailboat(k, -2.75, -5.15, 0.02, -0.5, 0.8, "#FFF8EC", "#FFC24B")
    sailboat(k, 5.9, -1.2, 0.02, 1.9, 0.8, "#FFF8EC", "#1FA3B5")
    sailboat(k, -5.95, 0.4, 0.02, -1.2, 0.8)
    sailboat(k, 0.8, 6.1, 0.02, 0.4, 0.85, "#FFF8EC", "#FFC24B")


def coach(k, x, y, z, rz, color="#FF6F52"):
    """The bus that brings the guests."""
    body = mat("coach", "#FFFFFF", rough=0.35)
    c = mat("coach" + color, color, rough=0.4)
    g = mat("window dark", "#3E4C93", rough=0.15, spec=0.8)
    w = mat("tyre", "#2B2838", rough=0.9)
    k.at(x, y, z, rz=rz)
    k.box(body, 0, 0, 0.05, 1.02, 0.27, 0.34, 0.035)
    k.box(c, 0, 0, 0.10, 1.03, 0.275, 0.07)
    k.box(g, 0.0, 0, 0.215, 0.94, 0.278, 0.10, 0.012)
    k.box(g, 0.49, 0, 0.19, 0.06, 0.23, 0.15, 0.01)
    for a in (-0.32, 0.30):
        for s in (-1, 1):
            k.at(a, s * 0.125, 0.06, rx=math.pi / 2)
            k.lathe(w, [(0, -0.02), (0.06, -0.02), (0.06, 0.02), (0, 0.02)], 12)
            k.pop()
    k.pop()


def build():
    parts = {"land": land()}
    k = Kit("hotel")
    hotel(k)
    parts["hotel"] = k.build(40)
    k = Kit("gardens")
    gardens(k)
    coach(k, 1.35, 3.40, G + 0.03, 0.02)
    coach(k, -1.5, 3.42, G + 0.03, math.pi, "#1FA3B5")
    parts["gardens"] = k.build(40)
    k = Kit("beach")
    beach(k)
    boats(k)
    parts["beach"] = k.build(40)
    k = Kit("pool")
    k.disc(mat("pool water", "#12B5CF", rough=0.02), pool_outline(0.01), G + 0.040, 14)
    parts["pool"] = k.build()
    return parts
