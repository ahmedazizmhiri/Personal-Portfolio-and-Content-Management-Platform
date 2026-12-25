"""Sunset light, the same for every world: a low golden sun and a violet sky."""

import bpy, math
from mathutils import Vector
from kit import srgb


def sunset(
    scene,
    sun_dir=(-0.80, -0.42, 0.34),
    strength=4.2,
    sky=1.0,
    warm="#FFB066",
    top="#5B4FD0",
    low="#FF9A76",
    away="#7A63D8",
):
    w = bpy.data.worlds.new("sky")
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = sky
    co = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(co.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs[1].default_value = -1
    mr.inputs[2].default_value = 1
    nt.links.new(sep.outputs["Z"], mr.inputs[0])
    nt.links.new(mr.outputs[0], ramp.inputs["Fac"])
    r = ramp.color_ramp
    r.elements[0].position = 0
    r.elements[0].color = (*srgb("#8A5BC0"), 1)
    r.elements[1].position = 1
    r.elements[1].color = (*srgb("#2B2F8F"), 1)
    for p, c in (
        (0.36, "#E77A8E"),
        (0.50, "#FFB07A"),
        (0.58, "#F58A8C"),
        (0.70, "#A86AC8"),
        (0.84, top),
    ):
        e = r.elements.new(p)
        e.color = (*srgb(c), 1)
    # brighter around the sun
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = Vector(sun_dir).normalized()
    nt.links.new(co.outputs["Generated"], dot.inputs[0])
    gl = nt.nodes.new("ShaderNodeMapRange")
    gl.inputs[1].default_value = 0.1
    gl.inputs[2].default_value = 1
    gl.interpolation_type = "SMOOTHERSTEP"
    nt.links.new(dot.outputs["Value"], gl.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "ADD"
    nt.links.new(gl.outputs[0], mix.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix.inputs[6])
    mix.inputs[7].default_value = (*[c * 0.9 for c in srgb(warm)], 1)
    nt.links.new(mix.outputs[2], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out.inputs[0])
    l = bpy.data.lights.new("sun", "SUN")
    l.energy = strength
    l.color = srgb(warm)
    l.angle = math.radians(2.2)
    o = bpy.data.objects.new("sun", l)
    scene.collection.objects.link(o)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector(sun_dir).to_track_quat("Z", "Y")
    return o


def camera(scene, eye, target, lens=50, size=(1280, 720)):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    o = bpy.data.objects.new("cam", c)
    scene.collection.objects.link(o)
    scene.camera = o
    o.location = eye
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y")
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    return o
