"""Bakes soft light into a world and writes it out for the web.

  python3 bake.py hotel [samples]

Stored per vertex: position, normal, colour, sky light (with the light that the
sun bounces around), lamp light, and four small numbers: roughness, glow, wind, tag.
The sun itself and its shadows are left to the browser.
"""

import pathlib
import sys, time, math, importlib

ROOT = pathlib.Path(__file__).parent
sys.path[:0] = [str(ROOT), str(ROOT / "worlds")]
import bpy, bmesh, numpy as np
from mathutils import Vector, noise
from kit import *
import light

name, _, part = sys.argv[1].partition(":")
samples = int(sys.argv[2]) if len(sys.argv) > 2 else 128
s = reset()
clear_cache()
world = importlib.import_module(name)
t0 = time.time()
parts = world.build(part) if part else world.build()
if not isinstance(parts, dict):
    parts = {name: parts}
name = f"{name}-{part}" if part else name
WRAP = getattr(world, "WRAP", True)
R = world.R if WRAP else 0
skip = getattr(world, "LIVE", ("pool",))
for n, o in list(parts.items()):
    if n in skip:
        continue
    if not WRAP:
        continue
    cut_long(o, 0.45) if n not in ("land", "pool") else None
    wrap(o, R)

# --- one list of faces, with the colour of each corner
C = {"pos": [], "nor": [], "col": [], "par": [], "vid": [], "cen": [], "fn": []}
base = 0
faces = []


def noise_col(m, p):
    """Repeats the two-colour noise of the material at a point."""
    nt = m.node_tree
    ramp = next((x for x in nt.nodes if x.type == "VALTORGB"), None)
    tex = next((x for x in nt.nodes if x.type == "TEX_NOISE"), None)
    b = nt.nodes["Principled BSDF"]
    if not ramp or not tex:
        return b.inputs["Base Color"].default_value[:3]
    f = noise.fractal(Vector(p) * tex.inputs["Scale"].default_value * 0.5, 0.5, 2, 4) * 0.5 + 0.5
    return ramp.color_ramp.evaluate(f)[:3]


for n, o in parts.items():
    if n in skip:
        continue
    me = o.data
    me.calc_loop_triangles() if hasattr(me, "calc_loop_triangles") else None
    sway = me.attributes.get("sway")
    tag = me.attributes.get("tag")
    vc = me.color_attributes.get("Col")
    cn = me.corner_normals
    mats = []
    for m in me.materials:
        b = m.node_tree.nodes["Principled BSDF"]
        mats.append(
            (m, b.inputs["Roughness"].default_value, b.inputs["Emission Strength"].default_value)
        )
    cache = {}
    for p in me.polygons:
        m, rough, emit = mats[p.material_index]
        cen = Vector(p.center)
        fn = Vector(p.normal)
        idx = []
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index
            co = me.vertices[vi].co
            key = (p.material_index, vi)
            if key not in cache:
                if vc:
                    c = Vector(vc.data[vi].color[:3]) * (
                        0.90 + 0.22 * (noise.fractal(co * 9, 0.5, 2, 5) * 0.5 + 0.5)
                    )
                elif m.name == "land":
                    c = (1, 1, 1)
                else:
                    c = noise_col(m, co)
                cache[key] = tuple(c)
            idx.append(len(C["pos"]))
            C["pos"].append(tuple(co))
            C["nor"].append(tuple(cn[li].vector))
            C["col"].append(cache[key])
            C["vid"].append(base + vi)
            C["cen"].append(tuple(cen))
            C["fn"].append(tuple(fn))
            C["par"].append(
                (rough, emit, sway.data[vi].value if sway else 0, tag.data[vi].value if tag else 0)
            )
        faces.append(idx)
    base += len(me.vertices)
A = {k: np.array(v, dtype=np.float64) for k, v in C.items()}
print("corners", len(A["pos"]), "faces", len(faces), round(time.time() - t0, 1), "s")

# --- a copy with every face detached and slightly shrunk, so that corners hidden inside other things do not turn black
from mathutils.bvhtree import BVHTree

V, F = [], []
for o in s.collection.objects:
    if o.type == "MESH":
        at = len(V)
        V += [tuple(v.co) for v in o.data.vertices]
        F += [tuple(at + i for i in p.vertices) for p in o.data.polygons]
tree = BVHTree.FromPolygons(V, F)
corner, middle, look = A["pos"], A["cen"], A["fn"]
away = np.linalg.norm(corner - middle, axis=1)
first = np.clip(0.07 / np.maximum(away, 1e-6), 0.14, 0.5)
probe = np.empty_like(corner)
buried = np.zeros(len(corner), bool)
for i in range(len(corner)):
    n = Vector(look[i])
    c, m = Vector(corner[i]), Vector(middle[i])
    up = c.normalized() if WRAP or getattr(world, "GLOBE", False) else Vector((0, 0, 1))
    good = None
    for q in (first[i], 0.32, 0.52, 0.72):
        p = c.lerp(m, max(q, first[i])) + n * 0.010
        h = tree.ray_cast(p, n, 0.05)
        if h[0] is not None:
            continue
        h = tree.ray_cast(
            p, up, 6
        )  # below the ground, or inside a wall: the first thing above shows its back
        if h[0] is not None and h[1].dot(up) > 0.2 and away[i] > 0.05:
            continue
        good = p
        break
    if good is None:
        buried[i] = True
        good = c.lerp(m, first[i]) + n * 0.010
    probe[i] = good
print("buried", round(buried.mean(), 3), round(time.time() - t0, 1), "s")
me = bpy.data.meshes.new("probe")
me.from_pydata(probe.tolist(), [], faces)
me.update()
ob = bpy.data.objects.new("probe", me)
s.collection.objects.link(ob)
white = bpy.data.materials.new("white")
white.use_nodes = True
white.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
me.materials.append(white)
for a in (
    "visible_diffuse",
    "visible_glossy",
    "visible_shadow",
    "visible_transmission",
    "visible_volume_scatter",
):
    setattr(ob, a, False)
me.normals_split_custom_set([tuple(v) for v in A["nor"]])

sun = light.sunset(s, sun_dir=getattr(world, "SUN", (-0.86, -0.20, 0.25)), strength=1.0, sky=1.0)
bg = next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND")
if getattr(world, "UNIFORM", False):  # it turns: light comes from everywhere
    for l in list(bg.inputs["Color"].links):
        s.world.node_tree.links.remove(l)
    bg.inputs["Color"].default_value = (0.62, 0.44, 0.60, 1)
if getattr(world, "GLOBE", False):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=world.R - 0.02)
    bpy.context.object.data.materials.append(mat("globe sea", "#1587A8"))
# the sea around the island gives some blue light from below
if WRAP:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=R - 0.01)
    sea = bpy.context.object
    sm = bpy.data.materials.new("seaw")
    sm.use_nodes = True
    sm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (
        *srgb(getattr(world, "SEA", "#1587A8")),
        1,
    )
    sm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
    sea.data.materials.append(sm)
s.cycles.use_denoising = False
s.cycles.max_bounces = 5
s.cycles.diffuse_bounces = 4
s.render.bake.margin = 0
emitters = [
    m
    for m in bpy.data.materials
    if m.use_nodes
    and m.node_tree.nodes.get("Principled BSDF")
    and m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value > 0
]
power = {
    m: m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value
    for m in emitters
}


def run(label, sun_on, sky_on, lamps_on, passes, spp):
    t = time.time()
    sun.data.energy = 4.0 if sun_on else 0
    bg.inputs["Strength"].default_value = 1.0 if sky_on else 0
    for m, q in power.items():
        m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = (
            q * 3.0 if lamps_on else 0
        )
    ca = me.color_attributes.get(label) or me.color_attributes.new(label, "FLOAT_COLOR", "CORNER")
    me.color_attributes.active_color = ca
    me.attributes.active_color_name = label
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    s.cycles.samples = spp
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="VERTEX_COLORS")
    out = np.empty(len(ca.data) * 4, dtype=np.float32)
    ca.data.foreach_get("color", out)
    out = out.reshape(-1, 4)[:, :3]
    print(
        label, round(time.time() - t), "s", "mean", out.mean(0).round(3), "max", out.max().round(2)
    )
    return out.astype(np.float64)


gi = (
    0
    if getattr(world, "UNIFORM", False)
    else run("bounce", True, False, False, {"INDIRECT"}, samples)
) + run("skylight", False, True, False, {"DIRECT", "INDIRECT"}, samples)
lamps = run("lamps", False, False, True, {"DIRECT", "INDIRECT"}, samples * 2)
# corners that no light can reach take the light of the rest of their face
at = 0
face_of = np.repeat(np.arange(len(faces)), [len(f) for f in faces])
ok = ~buried
count = np.bincount(face_of, ok, len(faces))
for a in (gi, lamps):
    mean = (
        np.stack([np.bincount(face_of, a[:, c] * ok, len(faces)) for c in range(3)], 1)
        / np.maximum(count, 1)[:, None]
    )
    fill = buried & (count[face_of] > 0)
    a[fill] = mean[face_of[fill]] * 0.85
np.savez_compressed(
    ROOT / "out" / f"{name}.npz",
    faces=np.array([len(f) for f in faces]),
    **A,
    gi=gi,
    lamps=lamps,
    R=getattr(world, "R", 0),
    coast=(
        np.array([world.coast(i / 256 * TAU) for i in range(256)])
        if WRAP and hasattr(world, "coast")
        else np.zeros(0)
    ),
)
print("done", round(time.time() - t0), "s")
