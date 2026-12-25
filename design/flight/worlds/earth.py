"""The last world: Earth itself, with the places still to see."""

import pathlib
import sys, math, random, json
from mathutils.geometry import delaunay_2d_cdt
from island import *
from city import *
import light as _light

R = 8.0
WRAP = False
LIVE = ()
SEA = None
UNIFORM = True
GLOBE = True
rng = random.Random(27)
UP = 0.13


def on(lon, lat, r=R):
    a, b = math.radians(lon), math.radians(lat)
    return (
        Vector((math.cos(b) * math.sin(a), -math.cos(b) * math.cos(a), math.sin(b))) * r
    )  # longitude 0 looks towards -y


def inside(p, ring):
    x, y = p
    hit = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def continents():
    data = json.load(open(pathlib.Path(__file__).parents[1] / "out/continents.json"))
    k = Kit("land")
    me_cols = []
    sand, green, dark0, dry, snow, rock = shades(
        "#F4D29A", "#8DB552", "#4F8F4A", "#EDB45A", "#FFFFFF", "#C89A6A"
    )
    v, f, col = [], [], []

    def colour(lon, lat, edge):
        lon = (lon + 180) % 360 - 180
        a = abs(lat)
        n = n2(lon * 0.09, lat * 0.09, 1, 3) * 0.5 + n2(lon * 0.3, lat * 0.3, 1, 8) * 0.3
        desert = max(
            bump(lon, lat, 10, 23, 26),
            bump(lon, lat, 48, 24, 16),
            bump(lon, lat, 28, 24, 14),
            bump(lon, lat, 134, -25, 15),
            bump(lon, lat, -110, 32, 11),
            bump(lon, lat, 62, 40, 16) * 0.8,
            bump(lon, lat, 100, 42, 14) * 0.8,
            bump(lon, lat, 20, -24, 9),
            bump(lon, lat, -69, -23, 6),
        )
        c = green.lerp(dark0, smooth(-0.1, 0.4, n) * (1 if a < 14 or a > 45 else 0.4))
        c = c.lerp(dry, smooth(0.25, 0.65, desert + n * 0.5))
        c = c.lerp(rock, smooth(0.35, 0.6, n) * 0.5)
        c = c.lerp(snow, smooth(60, 73, a + n * 9))
        return sand.lerp(c, edge)

    for rings in data:
        ring = [tuple(p) for p in rings[0]]
        # coasts that cross the date line go on beyond 180 degrees
        flat = [ring[0]]
        for p in ring[1:]:
            x = p[0]
            while x - flat[-1][0] > 180:
                x -= 360
            while x - flat[-1][0] < -180:
                x += 360
            flat.append((x, p[1]))
        ring = flat
        lon = [p[0] for p in ring]
        lat = [p[1] for p in ring]
        if max(lat) < -60:
            ring = [p for p in ring if p[1] > -89.5]
            lat = [p[1] for p in ring]
        # long straight edges get points of their own
        full = []
        for a, b in zip(ring, ring[1:] + ring[:1]):
            m = max(1, int(math.hypot(a[0] - b[0], a[1] - b[1]) / 4.5))
            full += [(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(m)]
        ring = full
        polar = max(lat) < -60
        pts = list(ring)
        step = 4.2
        y = min(lat) + step / 2
        row = 0
        while y < max(lat):
            wide = step / max(0.25, math.cos(math.radians(y)))
            x = min(lon) + (row % 2) * wide / 2
            while x < max(lon):
                p = (x + rng.uniform(-0.5, 0.5), y + rng.uniform(-0.5, 0.5))
                if (
                    inside(p, ring)
                    and min(
                        math.hypot((p[0] - q[0]) * math.cos(math.radians(y)), p[1] - q[1])
                        for q in ring
                    )
                    > 1.7
                ):
                    pts.append(p)
                x += wide
            y += step
            row += 1
        n = len(ring)
        res = delaunay_2d_cdt([Vector(p) for p in pts], [], [list(range(n))], 1, 1e-6)
        vs, _, tris = res[0], res[1], res[2]
        base = len(v)
        rim = {}
        for i, p in enumerate(vs):
            edge = 0 if res[3][i] and min(res[3][i]) < n else 1
            d = (
                min(
                    math.hypot((p[0] - q[0]) * math.cos(math.radians(p[1])), p[1] - q[1])
                    for q in ring[::2]
                )
                if edge
                else 0
            )
            hill = max(0, n2(p[0] * 0.11, p[1] * 0.11, 1, 5)) * 0.16 * smooth(2, 7, d)
            v.append(tuple(on(p[0], p[1], R + UP + hill)))
            col.append(colour(p[0], p[1], smooth(0.5, 4.0, d)))
        for t in tris:
            f.append(tuple(base + i for i in t))
        # cliffs around it
        b2 = len(v)
        for p in ring:
            v += [tuple(on(p[0], p[1], R + UP)), tuple(on(p[0], p[1], R - 0.12))]
            col += [sand * 1.02, Vector(srgb("#C98F5E"))]
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
        for i in range(n):
            q = (b2 + 2 * i, b2 + 2 * i + 1, b2 + 2 * ((i + 1) % n) + 1, b2 + 2 * ((i + 1) % n))
            f.append(q if area > 0 else tuple(reversed(q)))
    import bpy

    me = bpy.data.meshes.new("land")
    me.from_pydata(v, [], f)
    ob = bpy.data.objects.new("land", me)
    bpy.context.collection.objects.link(ob)
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for i, c in enumerate(col):
        ca.data[i].color = (*c, 1)
    # tops look outwards
    for p in me.polygons:
        if len(p.vertices) == 3 and p.normal.dot(p.center) < 0:
            p.flip()
    m = bpy.data.materials.new("land")
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.95
    me.materials.append(m)
    shade(ob, 40)
    return ob


def stand(k, lon, lat, turn=0, s=1.0, lift=0.0):
    """Moves to a place on the globe, with z pointing away from its centre."""
    p = on(lon, lat, R + UP + lift)
    z = p.normalized()
    x = Vector((0, 0, 1)).cross(z).normalized()
    y = z.cross(x)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = p
    k.push(
        m
        @ Matrix.Rotation(turn, 4, "Z")
        @ Matrix.Scale(s * (1.22 if -12 < lon < 45 and 33 < lat < 56 else 1.5), 4)
    )


def landmarks(k):
    gold = mat("gold", "#F2B84B", rough=0.3)
    w = trim()
    marble = mat("marble", "#FFF3E2", rough=0.7, vary=0.05)
    red = mat("london red", "#D8232F", rough=0.4)
    rock0 = mat("rock hill", "#8C9A6A", rough=0.95, second="#B7A06E", scale=6)
    steel = mat("steel", "#C9CEDD", rough=0.3)
    snow = mat("snow", "#FFFFFF", rough=0.8)
    # Tunisia: home
    stand(k, 9.6, 34.6, 0, 0.62)
    cube_house(k, -0.42, 0.15, 0, 0.62, 0.5, 0.52, rng, 0.1, True, flowers=True)
    cube_house(k, 0.25, 0.30, 0, 0.5, 0.45, 0.42, rng, -0.1)
    palm(k, -0.05, -0.22, 0, 0.95, (0.1, 0), rng, 10, 0.5)
    palm(k, 0.62, -0.1, 0, 0.75, (0.12, 0), rng, 10, 0.44)
    k.pop()
    # Paris
    import france

    stand(k, 2.3, 47.6, 0, 0.40)
    s0 = france.height
    france.height = lambda x, y: 0
    france.tower(k, 0, 0, 1.0)
    france.height = s0
    k.pop()
    # London
    import london

    g0 = london.G
    london.G = 0
    stand(k, -1.6, 53.2, 0.3, 0.42)
    london.big_ben(k, 0, 0, 0)
    k.pop()
    london.G = g0
    # Pisa and the lakes of the north
    stand(k, 11.6, 44.6, 0.4, 0.46)
    k.at(0, 0, 0, ry=0.12)
    for i in range(7):
        z = i * 0.24
        k.lathe(
            marble,
            [(0.24, z), (0.24, z + 0.20), (0.275, z + 0.205), (0.275, z + 0.24), (0.20, z + 0.24)],
            16,
        )
    k.lathe(marble, [(0.17, 1.68), (0.17, 1.92), (0.19, 1.93), (0.19, 1.96), (0, 1.96)], 14)
    k.pop()
    k.pop()
    # Greece
    stand(k, 22.6, 39.4, 0.2, 0.40)
    k.box(marble, 0, 0, 0, 1.3, 0.8, 0.10)
    k.box(marble, 0, 0, 0.10, 1.2, 0.7, 0.06)
    for i in range(6):
        for y in (-0.27, 0.27):
            k.lathe(
                marble,
                [(0.055, 0), (0.048, 0.52), (0.07, 0.56), (0, 0.56)],
                8,
                -0.5 + i * 0.2,
                y,
                0.16,
            )
    k.box(marble, 0, 0, 0.72, 1.2, 0.7, 0.10)
    k.add(
        [
            (-0.62, -0.37, 0.82),
            (0.62, -0.37, 0.82),
            (0.62, 0.37, 0.82),
            (-0.62, 0.37, 0.82),
            (-0.62, 0, 1.06),
            (0.62, 0, 1.06),
        ],
        [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)],
        TILE(),
    )
    k.pop()
    # Cappadocia
    for i, (a, b, c, z) in enumerate(
        (
            (33.5, 39.6, "#FF6F52", 0.75),
            (37.0, 40.6, "#FFC24B", 1.05),
            (36.2, 37.8, "#17A2B5", 0.55),
        )
    ):
        stand(k, a, b, i, 0.55, z * 0.55)
        m1, m2 = mat("balloon" + c, c, rough=0.6), mat("balloon w", "#FFF6E8", rough=0.6)
        for q in range(12):
            t0, t1 = q / 12 * TAU, (q + 1) / 12 * TAU
            prof = [
                (0.05, 0),
                (0.17, 0.12),
                (0.31, 0.32),
                (0.36, 0.52),
                (0.31, 0.72),
                (0.17, 0.86),
                (0, 0.90),
            ]
            v = [(r * math.cos(t), r * math.sin(t), 0.22 + h) for r, h in prof for t in (t0, t1)]
            k.add(
                v, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(6)], m1 if q % 2 else m2
            )
        k.box(mat("basket", "#B9783F", rough=0.9), 0, 0, 0, 0.11, 0.11, 0.09)
        for x, y in ((-0.05, -0.05), (0.05, -0.05), (0.05, 0.05), (-0.05, 0.05)):
            k.tube(
                mat("basket", "#B9783F", rough=0.9),
                [(x, y, 0.09), (x * 0.9, y * 0.9, 0.23)],
                0.005,
                3,
            )
        k.pop()
    # Egypt
    py = mat("pyramid", "#EBC27C", rough=0.95, vary=0.08, scale=9)
    for a, b, s in ((30.2, 28.4, 0.95), (33.6, 26.6, 0.68), (27.2, 26.4, 0.50)):
        stand(k, a, b, 0.5, s)
        k.add(
            [
                (-0.5, -0.5, -0.05),
                (0.5, -0.5, -0.05),
                (0.5, 0.5, -0.05),
                (-0.5, 0.5, -0.05),
                (0, 0, 0.68),
            ],
            [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
            py,
        )
        k.pop()
    # Gulf
    stand(k, 54.6, 23.8, 0, 0.55)
    for i, (r, h) in enumerate(((0.22, 0.7), (0.17, 1.2), (0.12, 1.65), (0.07, 2.05), (0.02, 2.5))):
        k.lathe(steel, [(r, h - (0.72 if i == 0 else 0.55)), (r, h), (0, h)], 6)
    for x, y, h in (
        (-0.42, 0.1, 0.55),
        (0.40, -0.05, 0.75),
        (-0.32, -0.3, 0.42),
        (0.28, 0.34, 0.5),
    ):
        k.box(mat("tower blue", "#7FB6E0", rough=0.3), x, y, 0, 0.17, 0.17, h)
    k.pop()
    # East Africa
    stand(k, 36.5, -3.2, 0, 1.0)
    k.lathe(rock0, [(0.62, -0.05), (0.40, 0.16), (0.22, 0.34), (0.15, 0.42)], 14)
    k.lathe(snow, [(0.225, 0.335), (0.15, 0.43), (0.05, 0.44), (0, 0.41)], 14)
    k.pop()
    for a, b in ((31.5, -7.5), (41.0, -1.0), (28.5, -13.0)):
        stand(k, a, b, 0, 0.8)
        pine(k, 0, 0, 0, 0.62, 2, rng)
        k.pop()
    # Madagascar: baobabs
    for a, b in ((46.6, -18.6), (45.9, -21.6)):
        stand(k, a, b, 0, 0.55)
        t = mat("baobab", "#C79A73", rough=0.9)
        k.lathe(t, [(0.20, 0), (0.17, 0.3), (0.15, 0.8), (0.13, 0.9)], 10)
        for q in range(6):
            an = q / 6 * TAU
            k.tube(
                t, [(0, 0, 0.85), (0.22 * math.cos(an), 0.22 * math.sin(an), 1.02)], [0.05, 0.02], 5
            )
            k.ball(
                mat("tree#6B9A45", "#6B9A45", rough=0.9, second="#9DBB55", scale=9),
                0.27 * math.cos(an),
                0.27 * math.sin(an),
                1.08,
                0.13,
                7,
                5,
                0.6,
                0.4,
                q,
            )
        k.pop()
    # India
    stand(k, 78.0, 26.4, 0, 0.48)
    k.box(marble, 0, 0, 0, 1.7, 1.4, 0.10)
    k.box(marble, 0, 0, 0.10, 0.86, 0.86, 0.56)
    for a in range(4):
        k.at(0, 0, 0.10, rz=a * math.pi / 2)
        k.at(0, -0.432, 0)
        wall_with_arch(
            k,
            marble,
            0.40,
            0.62,
            0.24,
            0.44,
            0.28,
            0.07,
            mat("window soft", "#F47B3C", emit=0.9),
            0,
            8,
            0.4,
        )
        k.pop()
        k.pop()
    k.lathe(
        marble,
        [
            (0.24, 0.66),
            (0.24, 0.78),
            (0.29, 0.88),
            (0.30, 0.98),
            (0.24, 1.10),
            (0.10, 1.21),
            (0.02, 1.29),
            (0, 1.36),
        ],
        18,
    )
    for x, y in ((-0.33, -0.33), (0.33, -0.33), (0.33, 0.33), (-0.33, 0.33)):
        k.lathe(
            marble, [(0.09, 0.66), (0.09, 0.74), (0.11, 0.79), (0.08, 0.87), (0, 0.93)], 10, x, y
        )
    for x, y in ((-0.78, -0.62), (0.78, -0.62), (0.78, 0.62), (-0.78, 0.62)):
        k.lathe(
            marble, [(0.06, 0.1), (0.045, 0.95), (0.075, 0.97), (0.07, 1.05), (0, 1.13)], 10, x, y
        )
    k.pop()
    # The long wall
    wl = mat("great wall", "#D7B48A", rough=0.95, vary=0.1, scale=9)
    pts = curve([(100, 38.5), (104, 40.4), (108, 39.4), (112, 41.0), (116.5, 40.2), (120, 41.6)], 6)
    for (a, b), (c, d) in zip(pts, pts[1:]):
        p, q = on(a, b, R + UP + 0.02), on(c, d, R + UP + 0.02)
        mid = (p + q) / 2
        z = mid.normalized()
        x = (q - p).normalized()
        y = z.cross(x)
        m = Matrix((x, y, z)).transposed().to_4x4()
        m.translation = mid
        k.push(m)
        k.box(wl, 0, 0, -0.06, (q - p).length * 1.06, 0.10, 0.24)
        k.pop()
    for a, b in pts[::6]:
        stand(k, a, b, 0, 0.5)
        k.box(wl, 0, 0, -0.05, 0.30, 0.30, 0.62)
        k.box(wl, 0, 0, 0.57, 0.36, 0.36, 0.06)
        k.pop()
    # South-east Asia
    stand(k, 101.5, 16.2, 0, 0.50)
    for i, (r, h) in enumerate(((0.42, 0.0), (0.32, 0.22), (0.23, 0.42), (0.14, 0.60))):
        k.lathe(gold, [(r, h), (r * 0.92, h + 0.16), (r * 1.06, h + 0.19), (r * 0.8, h + 0.22)], 14)
    k.lathe(gold, [(0.10, 0.82), (0.12, 0.92), (0.05, 1.10), (0.012, 1.45), (0, 1.5)], 12)
    k.pop()
    # Japan
    stand(k, 138.4, 36.6, 0, 0.72)
    k.lathe(
        mat("fuji", "#6D7FB8", rough=0.95, vary=0.1, scale=7),
        [(0.62, -0.06), (0.42, 0.12), (0.26, 0.32), (0.17, 0.46)],
        18,
    )
    k.lathe(snow, [(0.27, 0.31), (0.17, 0.47), (0.11, 0.49), (0, 0.44)], 18)
    k.pop()
    stand(k, 134.2, 34.2, 0.3, 0.62)
    for x in (-0.2, 0.2):
        k.tube(red, [(x * 1.12, 0, 0), (x, 0, 0.46)], 0.028, 8)
    k.box(red, 0, 0, 0.36, 0.50, 0.035, 0.035)
    k.box(red, 0, 0, 0.46, 0.64, 0.06, 0.05)
    k.box(mat("torii top", "#2B2A5E", rough=0.6), 0, 0, 0.51, 0.68, 0.075, 0.02)
    k.pop()
    # Australia
    stand(k, 147.5, -31.8, 0.5, 0.60)
    k.box(mat("opera base", "#E3B98A", rough=0.9), 0, 0, -0.03, 1.05, 0.46, 0.11)
    for i, (x, s) in enumerate(((-0.34, 0.72), (-0.12, 1.0), (0.12, 0.84), (0.34, 0.60))):
        for y in (-1, 1):
            v = [
                (x - 0.02, 0, 0.08 + 0.46 * s),
                (x + 0.20 * s, y * 0.19 * s, 0.08),
                (x - 0.16 * s, y * 0.05, 0.08),
                (x + 0.05 * s, y * 0.16 * s, 0.08 + 0.27 * s),
            ]
            k.add(v, [(0, 3, 2), (3, 1, 2), (0, 2, 3), (3, 2, 1)], snow)
    k.pop()
    stand(k, 131.0, -25.3, 0.2, 0.9)
    k.ball(
        mat("uluru", "#D9643C", rough=0.95, vary=0.1, scale=7), 0, 0, 0, 0.30, 14, 8, 0.5, 0.3, 4
    )
    k.pop()
    # New York
    stand(k, -75.5, 41.8, 0.2, 0.46)
    for x, y, h, c in (
        (0, 0, 1.45, "#F3D9A8"),
        (-0.32, 0.12, 0.95, "#B9CDE8"),
        (0.30, 0.08, 1.12, "#E8B79A"),
        (0.05, 0.36, 0.8, "#CFE0F2"),
        (-0.12, -0.32, 0.62, "#F3D9A8"),
        (0.42, -0.26, 0.55, "#B9CDE8"),
    ):
        m = mat("ny" + c, c, rough=0.6)
        k.box(m, x, y, 0, 0.24, 0.24, h)
        for q in range(int(h / 0.16)):
            k.tag = (x + q * 0.13) % 1
            k.box(mat("window warm", "#FFA53A", emit=1.5), x, y, 0.08 + q * 0.16, 0.246, 0.17, 0.05)
            k.box(mat("window warm", "#FFA53A", emit=1.5), x, y, 0.08 + q * 0.16, 0.17, 0.246, 0.05)
            k.tag = 0
    k.lathe(steel, [(0.07, 1.45), (0.04, 1.62), (0.01, 1.95), (0, 1.96)], 8)
    k.pop()
    # San Francisco
    stand(k, -119.5, 38.6, 1.2, 0.70)
    br = mat("golden gate", "#E2452E", rough=0.5)
    k.box(br, 0, 0, 0.20, 1.7, 0.10, 0.03)
    for x in (-0.42, 0.42):
        for y in (-0.05, 0.05):
            k.box(br, x, y, -0.05, 0.04, 0.03, 0.72)
        for z in (0.36, 0.52, 0.64):
            k.box(br, x, 0, z, 0.04, 0.12, 0.03)
    for y in (-0.05, 0.05):
        cab = [
            (
                x,
                y,
                0.23
                + (
                    0.42 * (abs(x) / 0.42) ** 2
                    if abs(x) <= 0.42
                    else 0.42 * (1 - (abs(x) - 0.42) / 0.43)
                ),
            )
            for x in [i / 24 * 1.7 - 0.85 for i in range(25)]
        ]
        k.tube(br, cab, 0.011, 4)
        for i in range(2, 23, 2):
            k.tube(br, [cab[i], (cab[i][0], y, 0.22)], 0.004, 3)
    k.pop()
    # Mexico
    stand(k, -92.5, 18.4, 0.3, 0.55)
    st = mat("maya", "#E6CFA0", rough=0.95, vary=0.08, scale=9)
    for i in range(6):
        k.box(st, 0, 0, i * 0.11 - 0.03, 0.95 - i * 0.13, 0.95 - i * 0.13, 0.12)
    k.box(st, 0, 0, 0.63, 0.22, 0.22, 0.17)
    k.box(st, 0, -0.33, -0.02, 0.20, 0.34, 0.34)
    k.pop()
    # Rio
    stand(k, -45.5, -20.6, 0.2, 0.62)
    k.lathe(rock0, [(0.36, -0.05), (0.26, 0.30), (0.13, 0.54), (0.09, 0.58), (0, 0.58)], 12)
    k.box(marble, 0, 0, 0.56, 0.10, 0.10, 0.08)
    k.lathe(marble, [(0.055, 0.64), (0.045, 0.92), (0.035, 0.98), (0, 0.99)], 10)
    k.ball(marble, 0, 0, 1.02, 0.036, 8, 6)
    k.box(marble, 0, 0, 0.885, 0.46, 0.045, 0.05)
    k.pop()
    # Easter Island, very alone
    stand(k, -109.3, -27.1, 0, 0.8, -0.10)
    k.lathe(
        mat("islet", "#8DB552", rough=0.95),
        [(0.34, -0.12), (0.30, 0.04), (0.16, 0.08), (0, 0.09)],
        14,
    )
    mo = mat("moai", "#A79A92", rough=0.95, vary=0.1, scale=9)
    for x in (-0.13, 0.02, 0.16):
        k.box(mo, x, 0, 0.05, 0.085, 0.075, 0.20, 0.012)
        k.box(mo, x, -0.045, 0.14, 0.028, 0.035, 0.055)
        k.box(mo, x, -0.03, 0.20, 0.09, 0.05, 0.022)
    k.pop()
    # palms on warm coasts, snow in the north
    for a, b in (
        (-80.5, 26.6),
        (-69.5, 19.0),
        (-61.0, 8.0),
        (-37.5, -7.0),
        (-15.5, 14.5),
        (12.5, -8.0),
        (55.5, 18.5),
        (75.8, 12.5),
        (80.6, 7.6),
        (107.0, -6.6),
        (115.0, -8.4),
        (121.5, 15.5),
        (146.0, -17.5),
        (39.5, -8.5),
    ):
        stand(k, a, b, 0, 0.62)
        palm(
            k,
            0,
            0,
            -0.03,
            rng.uniform(0.7, 1.0),
            (rng.uniform(-0.15, 0.15), rng.uniform(-0.1, 0.1)),
            rng,
            9,
            0.5,
        )
        k.pop()
    for a, b in (
        (-102, 55),
        (-112, 58),
        (-94, 52),
        (28, 63),
        (38, 60),
        (60, 60),
        (72, 62),
        (90, 60),
        (104, 62),
        (120, 60),
        (18, 62),
        (-72, 52),
        (14, 60),
        (48, 56),
        (82, 54),
        (-122, 54),
        (24, 57),
        (134, 56),
        (-58, -6),
        (-62, -3),
        (-66, -7),
        (-54, -10),
        (-70, -12),
        (20, 2),
        (24, -2),
        (17, -3),
        (102, 24),
        (110, 26),
        (-85, 36),
        (-90, 42),
        (-98, 46),
        (8, 60),
    ):
        stand(k, a, b, 0, 0.62)
        (cypress if abs(b) > 45 else tree)(k, 0, 0, -0.03, rng.uniform(0.55, 0.85))
        k.pop()


def TILE():
    return mat("roof tile", "#D9704A", rough=0.85, vary=0.22, scale=22)


def build():
    parts = {"land": continents()}
    k = Kit("landmarks")
    landmarks(k)
    parts["landmarks"] = k.build(40)
    return parts
