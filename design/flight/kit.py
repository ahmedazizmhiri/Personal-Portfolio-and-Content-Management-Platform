"""Modelling kit: everything is built flat (z up), then wrapped around a small planet."""

import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise

TAU = math.tau


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.use_denoising = True
    return s


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


_mats = {}


def mat(name, color, rough=0.85, emit=0, metal=0, vary=0.0, scale=6.0, spec=0.3, second=None):
    """Plain material. `vary` adds soft, hand-made variation; `second` a second colour for it."""
    if name in _mats:
        try:
            _mats[name].name
            return _mats[name]
        except ReferenceError:
            pass
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    col = (*srgb(color), 1)
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = col
        b.inputs["Emission Strength"].default_value = emit
    if vary or second:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 5
        r = nt.nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position = 0.32
        r.color_ramp.elements[1].position = 0.68
        if second:
            a, c = col, (*srgb(second), 1)
        else:
            a = tuple(x * (1 - vary) for x in col[:3]) + (1,)
            c = tuple(min(1, x * (1 + vary * 0.6)) for x in col[:3]) + (1,)
        r.color_ramp.elements[0].color = a
        r.color_ramp.elements[1].color = c
        g = nt.nodes.new("ShaderNodeNewGeometry")
        nt.links.new(g.outputs["Position"], n.inputs["Vector"])
        nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
        nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    m.diffuse_color = col
    _mats[name] = m
    return m


def clear_cache():
    _mats.clear()


class Kit:
    """Collects faces per object, by material."""

    def __init__(self, name):
        self.name, self.verts, self.faces, self.slots, self.mats = name, [], [], [], []
        self.stack = [Matrix.Identity(4)]
        # per vertex: how much it moves in the wind, and a tag shared by one lamp or window
        self.sway, self.tags, self.tag = [], [], 0.0

    # transforms
    def push(self, m):
        self.stack.append(self.stack[-1] @ m)
        return self

    def pop(self):
        self.stack.pop()
        return self

    def at(self, x=0, y=0, z=0, rz=0, s=1, rx=0, ry=0):
        return self.push(
            Matrix.Translation((x, y, z))
            @ Matrix.Rotation(rz, 4, "Z")
            @ Matrix.Rotation(rx, 4, "X")
            @ Matrix.Rotation(ry, 4, "Y")
            @ Matrix.Diagonal((*(s if isinstance(s, tuple) else (s, s, s)), 1))
        )

    def slot(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def add(self, verts, faces, m, sway=None):
        t = self.stack[-1]
        base = len(self.verts)
        s = self.slot(m)
        self.sway += list(sway) if sway is not None else [0.0] * len(verts)
        self.tags += [self.tag] * len(verts)
        flip = t.determinant() < 0
        self.verts += [t @ Vector(v) for v in verts]
        self.faces += [tuple(base + i for i in (reversed(f) if flip else f)) for f in faces]
        self.slots += [s] * len(faces)
        return self

    # solids
    def box(self, m, x, y, z, w, d, h, bevel=0.0):
        """Centred on x, y; standing on z."""
        a, b = w / 2, d / 2
        if bevel <= 0:
            v = [
                (x - a, y - b, z),
                (x + a, y - b, z),
                (x + a, y + b, z),
                (x - a, y + b, z),
                (x - a, y - b, z + h),
                (x + a, y - b, z + h),
                (x + a, y + b, z + h),
                (x - a, y + b, z + h),
            ]
            return self.add(
                v,
                [
                    (3, 2, 1, 0),
                    (4, 5, 6, 7),
                    (0, 1, 5, 4),
                    (1, 2, 6, 5),
                    (2, 3, 7, 6),
                    (3, 0, 4, 7),
                ],
                m,
            )
        e = min(bevel, a * 0.9, b * 0.9, h * 0.45)
        rings = [(a - e, b - e, z), (a, b, z + e), (a, b, z + h - e), (a - e, b - e, z + h)]
        v = []
        f = []
        for p, q, zz in rings:
            c = e if p == a else 0.0
            pts = (
                [
                    (-p + c, -q),
                    (p - c, -q),
                    (p, -q + c),
                    (p, q - c),
                    (p - c, q),
                    (-p + c, q),
                    (-p, q - c),
                    (-p, -q + c),
                ]
                if c
                else [(-p, -q), (p, -q), (p, -q), (p, q), (p, q), (-p, q), (-p, q), (-p, -q)]
            )
            v += [(x + i, y + j, zz) for i, j in pts]
        for r in range(3):
            for i in range(8):
                f.append(
                    (r * 8 + i, r * 8 + (i + 1) % 8, (r + 1) * 8 + (i + 1) % 8, (r + 1) * 8 + i)
                )
        f += [tuple(range(7, -1, -1)), tuple(range(24, 32))]
        return self.add(v, f, m)

    def tube(self, m, pts, radii, seg=8, cap=True):
        """Swept circle along points."""
        pts = [Vector(p) for p in pts]
        v = []
        f = []
        if not isinstance(radii, (list, tuple)):
            radii = [radii] * len(pts)
        up = (
            Vector((0, 0, 1)) if abs((pts[-1] - pts[0]).normalized().z) < 0.9 else Vector((1, 0, 0))
        )
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            n = (up - t * up.dot(t)).normalized()
            b = t.cross(n)
            up = n
            for k in range(seg):
                a = k / seg * TAU
                v.append(p + (n * math.cos(a) + b * math.sin(a)) * radii[i])
        for i in range(len(pts) - 1):
            for k in range(seg):
                f.append(
                    (
                        i * seg + k,
                        i * seg + (k + 1) % seg,
                        (i + 1) * seg + (k + 1) % seg,
                        (i + 1) * seg + k,
                    )
                )
        if cap:
            f += [tuple(range(seg - 1, -1, -1)), tuple(range((len(pts) - 1) * seg, len(pts) * seg))]
        return self.add(v, f, m)

    def lathe(self, m, profile, seg=16, x=0, y=0, z=0, arc=TAU):
        """Turned shape: profile is a list of (radius, height)."""
        v = []
        f = []
        n = len(profile)
        closed = abs(arc - TAU) < 1e-6
        cols = seg if closed else seg + 1
        for k in range(cols):
            a = k / seg * arc
            v += [(x + r * math.cos(a), y + r * math.sin(a), z + h) for r, h in profile]
        for k in range(seg):
            j = (k + 1) % cols
            for i in range(n - 1):
                quad = (k * n + i, j * n + i, j * n + i + 1, k * n + i + 1)
                if profile[i][0] < 1e-6:
                    quad = (k * n + i, j * n + i + 1, k * n + i + 1)
                elif profile[i + 1][0] < 1e-6:
                    quad = (k * n + i, j * n + i, k * n + i + 1)
                f.append(quad)
        return self.add(v, f, m)

    def poly(self, m, pts, z=0, h=0):
        """Flat outline, or a prism when h is given. Points counter-clockwise."""
        n = len(pts)
        v = [(px, py, z) for px, py in pts]
        if not h:
            return self.add(v, [tuple(range(n))], m)
        v += [(px, py, z + h) for px, py in pts]
        return self.add(
            v,
            [tuple(range(n, 2 * n)), tuple(range(n - 1, -1, -1))]
            + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)],
            m,
        )

    def disc(self, m, outline, z, rings=8, centre=None, wall=0):
        """Filled outline made of rings, so that it can bend with the planet."""
        n = len(outline)
        cx, cy = centre or (sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n)
        v = [(cx, cy, z)]
        f = []
        for i in range(1, rings + 1):
            t = i / rings
            v += [(cx + (x - cx) * t, cy + (y - cy) * t, z) for x, y in outline]
        for j in range(n):
            f.append((0, 1 + j, 1 + (j + 1) % n))
        for i in range(rings - 1):
            for j in range(n):
                a, b = 1 + i * n + j, 1 + i * n + (j + 1) % n
                f.append((a, a + n, b + n, b))
        if wall:
            base = len(v)
            v += [(x, y, z - wall) for x, y in outline]
            o = 1 + (rings - 1) * n
            f += [(o + j, base + j, base + (j + 1) % n, o + (j + 1) % n) for j in range(n)]
        return self.add(v, f, m)

    def gem(self, m, x, y, z, r, turn=0.0):
        """The smallest solid: petals, pebbles, far lights."""
        v = [
            (
                x + r * math.cos(turn + a * TAU / 3),
                y + r * math.sin(turn + a * TAU / 3),
                z - r * 0.5,
            )
            for a in range(3)
        ] + [(x, y, z + r)]
        return self.add(v, [(0, 1, 3), (1, 2, 3), (2, 0, 3), (2, 1, 0)], m)

    def ball(self, m, x, y, z, r, seg=12, rings=8, squash=1.0, lumps=0.0, seed=0):
        v = [(x, y, z - r * squash)]
        f = []
        for i in range(1, rings):
            t = math.pi * i / rings
            for k in range(seg):
                a = k / seg * TAU
                d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t)))
                q = (
                    r * (1 + lumps * noise.noise(d * 2.1 + Vector((seed * 3.7, 0, seed))))
                    if lumps
                    else r
                )
                v.append((x + d.x * q, y + d.y * q, z + d.z * q * squash))
        v.append((x, y, z + r * squash))
        last = len(v) - 1
        for k in range(seg):
            f.append((0, 1 + (k + 1) % seg, 1 + k))
        for i in range(rings - 2):
            for k in range(seg):
                a, b = 1 + i * seg + k, 1 + i * seg + (k + 1) % seg
                f.append((a, b, b + seg, a + seg))
        for k in range(seg):
            f.append((last, 1 + (rings - 2) * seg + k, 1 + (rings - 2) * seg + (k + 1) % seg))
        return self.add(v, f, m)

    # finish
    def build(self, smooth=None):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([tuple(v) for v in self.verts], [], self.faces)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.slots)
        for name, values in (("sway", self.sway), ("tag", self.tags)):
            me.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", values)
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        if smooth is not None:
            shade(ob, smooth)
        return ob


def shade(ob, angle=35):
    """Smooth faces, with sharp edges above the angle."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    limit = math.radians(angle)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = not (len(e.link_faces) != 2 or e.calc_face_angle(0) > limit)
    bm.to_mesh(me)
    bm.free()
    me.update()


def wrap(ob, R):
    """Bends a flat model around a planet of radius R, whose top is the origin of the plane."""
    for v in ob.data.vertices:
        p = ob.matrix_world @ v.co
        rho = math.hypot(p.x, p.y)
        t = rho / R
        k = math.sin(t) / rho if rho > 1e-9 else 1 / R
        v.co = Vector((p.x * k, p.y * k, math.cos(t))) * (R + p.z)
    ob.matrix_world = Matrix.Identity(4)
    ob.data.update()


def cut_long(ob, size, tall=0.62):
    """Adds edges to long faces, so that they can bend."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    mark = bm.faces.layers.int.new("from")
    before = []
    for i, f in enumerate(bm.faces):
        f[mark] = i
        before.append(f.normal.copy())
    for _ in range(4):
        long = [
            e
            for e in bm.edges
            if math.hypot(e.verts[0].co.x - e.verts[1].co.x, e.verts[0].co.y - e.verts[1].co.y)
            > size
            or abs(e.verts[0].co.z - e.verts[1].co.z) > tall
        ]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    bm.normal_update()
    # some of the new faces look the other way
    for f in bm.faces:
        if f.normal.dot(before[f[mark]]) < 0:
            f.normal_flip()
    bm.faces.layers.int.remove(mark)
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()


def arch_outline(w, h, spring, point=0.0, n=10):
    """Doorway outline from bottom left to bottom right. point > 0 gives a slightly pointed arch."""
    r = w / 2
    pts = [(-r, 0)]
    for i in range(n + 1):
        a = math.pi - math.pi * i / n
        x = math.cos(a) * r
        y = math.sin(a)
        pts.append((x, spring + (h - spring) * (y ** (1 - point * 0.5))))
    pts.append((r, 0))
    return pts


def wall_with_arch(k, m, w, h, aw, ah, spring, depth, back=None, sill=0.0, n=8, point=0.2):
    """Wall panel in the xz plane (facing -y) with an arched opening of the given depth."""
    arch = [(x, z + sill) for x, z in arch_outline(aw, ah, spring, point, n)]
    # front face: fan between the outer frame and the arch
    top = [(-w / 2 + w * i / (len(arch) - 3), h) for i in range(len(arch) - 2)]
    v = [(-w / 2, 0, 0)] + [(x, 0, z) for x, z in top] + [(w / 2, 0, 0)]
    outer = len(v)
    v += [(x, 0, z) for x, z in arch]
    f = [(i, outer + i, outer + i + 1, i + 1) for i in range(outer - 1)]
    if sill > 0:
        f.append((0, outer - 1, outer + len(arch) - 1, outer))
    k.add([(x, y, z) for x, y, z in v], [tuple(reversed(q)) for q in f], m)
    # sides of the opening
    v = [(x, 0, z) for x, z in arch] + [(x, depth, z) for x, z in arch]
    c = len(arch)
    k.add(
        v,
        [tuple(reversed((i, c + i, c + i + 1, i + 1))) for i in range(c - 1)]
        + ([tuple(reversed((c - 1, 2 * c - 1, c, 0)))] if sill > 0 else []),
        m,
    )
    if back:
        k.add([(x, depth, z) for x, z in arch], [tuple(range(c))], back)
