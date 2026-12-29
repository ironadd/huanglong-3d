"""Build a portable Cycles scene and JPEG from a mountain GLB in Blender 5.3.

  blender -b --factory-startup -P tools/blender_scene.py -- --glb exports/huanglong-3d.glb

The default output directory is exports/ at the project root. Supply --out to
choose another directory, and --terrain to use a matching alternate terrain.bin.
"""
import argparse
import json
import math
from pathlib import Path
import struct
import sys

import bpy
from mathutils import Vector
import numpy as np


def options():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--glb", type=Path)
    parser.add_argument("--terrain", type=Path, default=root / "public" / "terrain.bin")
    parser.add_argument("--out", type=Path, default=root / "exports")
    parser.add_argument("--samples", type=int, default=32)
    parser.add_argument("--width", type=int, default=1600)
    parser.add_argument("--preview-only", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.glb is None:
        site = json.loads((root / "package.json").read_text(encoding="utf-8"))["name"]
        args.glb = root / "exports" / (site + ".glb")
    args.out.mkdir(exist_ok=True, parents=True)
    return args


def load_model(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(path.resolve()), import_pack_images=True)
    with path.open("rb") as stream:
        stream.seek(12)
        length, kind = struct.unpack("<I4s", stream.read(8))
        if kind != b"JSON":
            raise ValueError("Expected GLB 2.0 JSON chunk")
        info = json.loads(stream.read(length))
    notice = info["asset"].get("copyright")
    if notice:
        bpy.data.texts.new("LICENSE & DATA").write(notice)
    cameras = [obj for obj in scene.objects if obj.type == 'CAMERA']
    if len(cameras) < 13:
        raise ValueError("Expected at least thirteen preset cameras")
    scene.camera = next(c for c in cameras if c.name == "五彩池")
    scene.name = "黄龙 · 五彩池与黄龙古寺"
    for obj in cameras:
        obj.data.clip_start = 0.08
        obj.data.clip_end = 60000
        obj.data.display_size = .64
    return scene


def node(tree, kind, x, y, title=""):
    result = tree.nodes.new(kind)
    result.location = x, y
    result.label = title
    return result


def mountains(scene,path):
    # The whole 36.864 km square DEM is included in this GLB.
    return scene
def haze(mat, start, end, fog):
    # Only the mountain surfaces receive this economical distance haze.
    tree = mat.node_tree
    output = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')
    previous = output.inputs["Surface"].links[0].from_socket
    x, y = output.location
    output.location.x += 550
    distance = node(tree, "ShaderNodeCameraData", x-240, y+430)
    fade = node(tree, "ShaderNodeMapRange", x, y+440, "大气透视 · 米")
    fade.inputs["From Min"].default_value = start
    fade.inputs["From Max"].default_value = end
    fade.inputs["To Max"].default_value = .825
    fade.interpolation_type = 'SMOOTHSTEP'
    fade.clamp = True
    air = node(tree, "ShaderNodeEmission", x, y-180, "天际")
    air.inputs["Color"].default_value = fog
    mix = node(tree, "ShaderNodeMixShader", x+300, y)
    tree.links.new(distance.outputs["View Distance"], fade.inputs[0])
    tree.links.new(fade.outputs[0], mix.inputs[0])
    tree.links.new(previous, mix.inputs[1])
    tree.links.new(air.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], output.inputs["Surface"])


def surface_details():
    for mat in bpy.data.materials:
        if mat.name.startswith(("山体", "远山", "林冠", "层状岩壁", "节理面", "风化岩")):
            haze(mat, 46, 5400, (.55, .70, .85, 1))
        if mat.name.startswith(("林冠","常绿灌木")):
            tree = mat.node_tree
            bsdf = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
            tc = node(tree,"ShaderNodeTexCoord",-1360,-470)
            freckle=node(tree,"ShaderNodeTexNoise",-1070,-390)
            freckle.inputs["Scale"].default_value=2.45
            freckle.inputs["Detail"].default_value=5.5
            freckle.inputs["Roughness"].default_value=.71
            tree.links.new(tc.outputs["Object"],freckle.inputs["Vector"])
            bump=node(tree,"ShaderNodeBump",-510,-530)
            bump.inputs["Strength"].default_value=.86
            bump.inputs["Distance"].default_value=.29
            tree.links.new(freckle.outputs["Fac"],bump.inputs["Height"])
            tree.links.new(bump.outputs[0],bsdf.inputs["Normal"])
            ramp=node(tree,"ShaderNodeMapRange",-719,-670)
            ramp.inputs["From Min"].default_value=.35
            ramp.inputs["From Max"].default_value=.51
            tree.links.new(freckle.outputs["Fac"],ramp.inputs[0])
            tree.links.new(ramp.outputs[0],bsdf.inputs["Alpha"])
        if mat.name.startswith(("水帘","碎沫")):
            tree=mat.node_tree
            bsdf=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
            tc=node(tree,"ShaderNodeTexCoord",-1290,-520)
            scale=node(tree,"ShaderNodeVectorMath",-1030,-580)
            scale.operation='MULTIPLY'
            scale.inputs[1].default_value=(5.4,.41,5.4) if mat.name.startswith("水帘") else (3,3,3)
            fine=node(tree,"ShaderNodeTexNoise",-790,-504)
            fine.inputs["Scale"].default_value=1.68
            fine.inputs["Detail"].default_value=5.47
            fine.inputs["Roughness"].default_value=.73
            bump=node(tree,"ShaderNodeBump",-510,-540)
            bump.inputs["Strength"].default_value=.79
            bump.inputs["Distance"].default_value=.061
            through=node(tree,"ShaderNodeMapRange",-724,-760)
            through.inputs["From Min"].default_value=.34
            through.inputs["From Max"].default_value=.61
            tree.links.new(tc.outputs["Object"],scale.inputs[0])
            tree.links.new(scale.outputs[0],fine.inputs["Vector"])
            tree.links.new(fine.outputs["Fac"],through.inputs[0])
            tree.links.new(through.outputs[0],bsdf.inputs["Alpha"])
            tree.links.new(fine.outputs["Fac"],bump.inputs["Height"])
            tree.links.new(bump.outputs[0],bsdf.inputs["Normal"])
        if mat.name.startswith(("钙华","彩池 · 碧水")):
            tree = mat.node_tree
            p = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
            water=mat.name.startswith("彩池")
            tex=node(tree,"ShaderNodeTexCoord",-1500,-800)
            grain=node(tree,"ShaderNodeTexNoise",-1320,-810)
            grain.inputs['Scale'].default_value=1.42 if water else 5.1
            grain.inputs['Detail'].default_value=6.0
            grain.inputs['Roughness'].default_value=.73
            tree.links.new(tex.outputs["Object"],grain.inputs['Vector'])
            contrast=node(tree,"ShaderNodeMapRange",-980,-810)
            contrast.inputs['From Min'].default_value=.33
            contrast.inputs['From Max'].default_value=.68
            contrast.inputs['To Min'].default_value=.42 if water else .33
            contrast.inputs['To Max'].default_value=1.07 if water else 1.26
            tree.links.new(grain.outputs['Fac'],contrast.inputs[0])
            color=p.inputs['Base Color']
            if color.is_linked:
                src=color.links[0].from_socket
                mix=node(tree,'ShaderNodeMixRGB',-460,-810)
                mix.blend_type='MULTIPLY'
                mix.inputs[0].default_value=.89
                tree.links.new(src,mix.inputs[1])
                tree.links.new(contrast.outputs[0],mix.inputs[2])
                tree.links.new(mix.outputs[0],color)
            if not water:
                pore=node(tree,'ShaderNodeBump',-460,-650)
                pore.inputs['Strength'].default_value=.75
                pore.inputs['Distance'].default_value=.138
                tree.links.new(grain.outputs['Fac'],pore.inputs['Height'])
                tree.links.new(pore.outputs[0],p.inputs['Normal'])
        if mat.name.startswith("彩池 · 碧水"):
            p.inputs['IOR'].default_value=1.333
            p.inputs["Specular IOR Level"].default_value=.26
            tree = mat.node_tree
            bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
            coord = node(tree, "ShaderNodeTexCoord", -1160, -440)
            stretch = node(tree, "ShaderNodeVectorMath", -970, -440)
            stretch.operation='MULTIPLY'
            stretch.inputs[1].default_value=(.65,1.0,2.5)
            ripple = node(tree, "ShaderNodeTexNoise", -798, -360)
            ripple.inputs["Scale"].default_value=1.1
            ripple.inputs["Roughness"].default_value=.45
            ripple.inputs["Detail"].default_value=3.6
            bump = node(tree, "ShaderNodeBump", -590, -410)
            bump.inputs["Strength"].default_value=.33
            bump.inputs["Distance"].default_value=.048
            tree.links.new(coord.outputs["Object"],stretch.inputs[0])
            tree.links.new(stretch.outputs[0],ripple.inputs[0])
            tree.links.new(ripple.outputs["Fac"],bump.inputs["Height"])
            tree.links.new(bump.outputs[0],bsdf.inputs["Normal"])
        if mat.name.startswith(("山体", "远山")):
            tree = mat.node_tree
            bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
            location = node(tree, "ShaderNodeTexCoord", -1050, -590)
            detail = node(tree, "ShaderNodeTexNoise", -810, -590)
            tree.links.new(location.outputs["Object"], detail.inputs["Vector"])
            detail.inputs["Scale"].default_value = .095
            detail.inputs["Detail"].default_value = 5.3
            detail.inputs["Roughness"].default_value = .65
            bump = node(tree, "ShaderNodeBump", -340, -580)
            bump.inputs["Strength"].default_value = .69
            bump.inputs["Distance"].default_value = 1.82
            tree.links.new(detail.outputs["Fac"], bump.inputs["Height"])
            tree.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
            if mat.name.startswith("远山"):
                ramp = node(tree, "ShaderNodeValToRGB", -519, 420)
                ramp.color_ramp.elements[0].position = .21
                ramp.color_ramp.elements[1].position = .77
                ramp.color_ramp.elements[0].color = (.017, .037, .018, 1.)
                ramp.color_ramp.elements[1].color = (.147, .157, .109, 1.)
                tree.links.new(detail.outputs["Fac"], ramp.inputs["Fac"])
                tree.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])


def daylight(scene):
    scene.world = bpy.data.worlds.new("黄龙 · 午后")
    tree = scene.world.node_tree
    tree.nodes.clear()
    output = node(tree, "ShaderNodeOutputWorld", 360, 0)
    sky = node(tree, "ShaderNodeTexSky", -380, 0, "高山大气")
    env = node(tree, "ShaderNodeBackground", 0, 0)
    altitude = math.radians(52)
    azimuth = math.radians(43)
    sky.sky_type = 'MULTIPLE_SCATTERING'
    sky.altitude = 3500
    sky.sun_disc = False
    sky.sun_elevation = altitude
    sky.sun_rotation = azimuth
    sky.aerosol_density = 1.02
    env.inputs["Strength"].default_value = .265
    tree.links.new(sky.outputs[0], env.inputs[0])
    tree.links.new(env.outputs[0], output.inputs[0])
    sun = bpy.data.lights.new("日光", 'SUN')
    sun.energy = 4.15
    sun.color = (1, .887, .765)
    sun.angle = math.radians(1.19)
    light = bpy.data.objects.new("日光", sun)
    scene.collection.objects.link(light)
    direction = Vector((math.cos(altitude)*math.sin(azimuth),
                        math.cos(altitude)*math.cos(azimuth), math.sin(altitude)))
    light.location = direction * 1220
    light.rotation_euler = (-direction).to_track_quat('-Z', 'Y').to_euler()


def render_settings(scene, args):
    scene.render.engine = 'CYCLES'
    cycles = scene.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA', 'METAL', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
        except (TypeError, RuntimeError):
            continue
        if any(d.type == backend for d in prefs.devices):
            for device in prefs.devices:
                device.use = device.type == backend
            cycles.device = 'GPU'
            break
    cycles.samples = args.samples
    cycles.use_denoising = True
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = .045
    cycles.max_bounces = 5
    cycles.diffuse_bounces = 2
    cycles.glossy_bounces = 3
    cycles.transparent_max_bounces = 12
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .12
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width * 9/16)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 95
    scene.render.filepath = "//" + args.glb.stem + ".jpg"
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                # Do not store the workstation's home folder in the Shading
                # workspace file browser, even in the unused directory buffer.
                if space.type == 'FILE_BROWSER' and space.params:
                    space.params.directory = b"//" + b"./" * 250
                    space.params.directory = b"//"
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.clip_end = 60000
            space.clip_start = .08
            space.camera = scene.camera
            space.overlay.show_overlays = False
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.type = 'MATERIAL'
            space.shading.use_scene_lights = True
            space.shading.use_scene_world = True


def main():
    args = options()
    scene = load_model(args.glb)
    mountains(scene, args.terrain)

    surface_details()
    daylight(scene)
    render_settings(scene, args)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = scene.camera
    bpy.ops.file.pack_all()
    for image in bpy.data.images:
        if image.source == 'FILE' and not image.packed_file:
            raise RuntimeError("Texture not packed: " + image.name)
        if image.packed_file:
            suffix = '.jpg' if image.file_format == 'JPEG' else '.png'
            image.filepath_raw = "//textures/" + image.name + suffix
            for entry in image.packed_files:
                entry.filepath = image.filepath_raw
    if not args.preview_only:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str((args.out / args.glb.name).with_suffix('.blend').resolve()),
                                    compress=True, relative_remap=False)
    scene.render.filepath = str((args.out / args.glb.name).with_suffix('.jpg').resolve())
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
