"""Non-destructive material upgrade for the existing MRI-derived Blender brain."""
import bpy
import json
import math
import os
import struct
from pathlib import Path
from mathutils import Vector
from mathutils import noise

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "generated" / ("atlas" if os.environ.get("BRAIN_ATLAS") == "1" else "")
SOURCE = OUT / "brain.blend"
if not SOURCE.is_file():
    raise RuntimeError("Missing generated/brain.blend. Run BUILD-BRAIN.bat first.")
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene = bpy.context.scene
objects = [o for o in scene.objects if o.type == "MESH" and o.get("structure_id")]
if not objects:
    raise RuntimeError("No named MRI meshes found in brain.blend.")

# Linear RGB. These are illustrative tissue colours, not measured specimen colours.
# Each object uses one independently named material and retains its original source ID.
PALETTES = {
    "cortex": ((.40,.215,.175), (.68,.43,.37), .38),
    "deep": ((.32,.185,.155), (.55,.365,.32), .42),
    "white": ((.63,.53,.43), (.80,.71,.61), .46),
    "cerebellum": ((.39,.205,.17), (.64,.395,.33), .38),
    "cavity": ((.22,.41,.44), (.22,.41,.44), .48),
}
def category(o):
    s = str(o.get("source_label", o.name)).lower()
    if any(x in s for x in ("ventric", "aqueduct", "csf")):
        return "cavity"
    if "white" in s or "corpus" in s:
        return "white"
    if "cerebell" in s:
        return "cerebellum"
    return "cortex" if o.get("anatomy_group") == "cortex" else "deep"

def scalar(p):
    # Smooth broad and fine scale variation, not invented vessel patterns.
    a = noise.noise_vector(p * 10.0, noise_basis="PERLIN_ORIGINAL").x
    b = noise.noise_vector(p * 48.0 + Vector((5,9,2)), noise_basis="PERLIN_ORIGINAL").y
    c = noise.noise_vector(p * 135.0 + Vector((1,3,7)), noise_basis="PERLIN_ORIGINAL").z
    return max(0.0, min(1.0, .5 + .54*a + .22*b + .10*c))

original_counts = {}
for o in objects:
    print("Refining:", o.name, flush=True)
    mesh = o.data
    original_counts[o.name] = [len(mesh.vertices),len(mesh.polygons)]
    key = category(o)
    low, high, roughness = PALETTES[key]
    attr = mesh.color_attributes.get("TissueColour")
    if attr:
        mesh.color_attributes.remove(attr)
    attr = mesh.color_attributes.new(name="TissueColour", type="FLOAT_COLOR", domain="POINT")
    rgba = []
    for v in mesh.vertices:
        t = scalar(o.matrix_world @ v.co) if key != "cavity" else .5
        rgba.extend([low[i] + (high[i]-low[i])*t for i in range(3)] + [1.0])
    attr.data.foreach_set("color", rgba)
    index = mesh.color_attributes.find("TissueColour")
    mesh.color_attributes.active_color_index = index
    mesh.color_attributes.render_color_index = index
    m = bpy.data.materials.new("Tissue | "+o.name)
    m.use_nodes = True
    m.diffuse_color = tuple((low[i]+high[i])/2 for i in range(3)) + (1,)
    nodes = m.node_tree.nodes
    p = nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (1,1,1,1)
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Metallic"].default_value = 0
    p.inputs["Specular IOR Level"].default_value = .30
    colour = nodes.new("ShaderNodeVertexColor")
    colour.layer_name = "TissueColour"
    colour.label = "Baked tissue colour (GLB vertex attribute)"
    m.node_tree.links.new(colour.outputs["Color"], p.inputs["Base Color"])
    if key != "cavity":
        # Native Blender-only subtle subsurface response. GLB retains baked colour and PBR.
        p.inputs["Subsurface Weight"].default_value = .045
        p.inputs["Subsurface Scale"].default_value = .008
    mesh.materials.clear()
    mesh.materials.append(m)
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.update()
    if original_counts[o.name] != [len(mesh.vertices),len(mesh.polygons)]:
        raise RuntimeError("Unexpected geometry change: "+o.name)

scene["visual_scope"] = "Illustrative baked vertex tissue colours, not measured tissue pigmentation; source anatomy unchanged."
scene["source_credit"] = str(scene.get("source_credit","")) + " Further adaptation: baked tissue colours and PBR materials."
# Preserve original files and save a separate editable upgraded source.
# Phase 13: add packed procedural surface detail, preserving anatomical geometry.
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tissue_finish import apply_finish
apply_finish(objects,lambda o:None if category(o)=="cavity" else "white" if category(o)=="white" else "soft",22.0)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "brain-realistic.blend"))
for o in objects:
    n = len(o.data.polygons)
    budget = 18000 if o.get('source_group') == 'atlas' else 120000
    if n > budget:
        mod = o.modifiers.new("Web polygon budget", "DECIMATE")
        mod.ratio = budget/n
bpy.ops.object.select_all(action="DESELECT")
for o in objects:
    o.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
temp = OUT / "brain-realistic.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(temp), export_format="GLB", use_selection=True,
                          export_apply=True, export_extras=True)
# Verify that baked vertex colours really survived the export.
with temp.open("rb") as f:
    magic, version, length = struct.unpack("<4sII", f.read(12))
    chunk_len, chunk_type = struct.unpack("<II", f.read(8))
    if magic != b"glTF" or version != 2 or chunk_type != 0x4E4F534A or length != temp.stat().st_size:
        raise RuntimeError("Invalid GLB header.")
    gltf = json.loads(f.read(chunk_len).decode("utf-8"))
primitives = [p for mesh in gltf.get("meshes",[]) for p in mesh.get("primitives",[])]
if not primitives or any("COLOR_0" not in p.get("attributes",{}) for p in primitives):
    raise RuntimeError("Export did not retain tissue colours on every mesh primitive.")
if temp.stat().st_size > 90*1024*1024:
    raise RuntimeError("Upgraded GLB exceeds 90 MiB; reduce polygon budget before export.")
dest = OUT / "brain-realistic.glb"
temp.replace(dest)
manifest = {
    "source": "brain.blend; Brain for Blender by Anderson Winkler, https://brainder.org/brain-for-blender/",
    "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Baked illustrative vertex colours, packed tangent-space normal textures, tissue-specific PBR finish and web decimation.",
    "original_geometry_counts": original_counts,
    "web_primitives": len(primitives),
    "all_primitives_have_vertex_colour": True,
    "surface_finish": "Phase 13",
    "normal_mapped_materials": sum("normalTexture" in m for m in gltf.get("materials",[])),
    "glb_bytes": dest.stat().st_size,
    "limitations": "No new anatomy or measured pigmentation; no cerebral vasculature added; source labels and alignment await review."
}
(OUT / "brain-realistic-manifest.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
print("SUCCESS: brain-realistic.blend and brain-realistic.glb", flush=True)
