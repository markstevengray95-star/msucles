"""Build MRI-derived brain assets in Blender 4.x; run with Blender's bundled Python."""
import bpy
import hashlib
import json
import os
import re
import shutil
import tarfile
import urllib.request
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
ATLAS = True
OUT = ROOT / "generated" / "detailed-atlas"
CACHE.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True, parents=True)
BASE = "https://s3.us-east-2.amazonaws.com/brainder/software/brain4blender/smallfiles/"
SOURCES = {"cortex": "pial_Full_obj.tar.bz2", "internal": "subcortical_obj.tar.bz2"}
if ATLAS:
    SOURCES["atlas"] = "pial_Destrieux_obj.tar.bz2"
    SOURCES["white"] = "white_Full_obj.tar.bz2"
CREDIT = "Brain for Blender by Anderson Winkler, https://brainder.org/brain-for-blender/ — CC BY-SA 3.0 Unported. Adapted: imported, uniformly scaled and centred, recoloured, simplified for web."
LICENSE = "https://creativecommons.org/licenses/by-sa/3.0/"
LIMIT = 120000

def source_files(group, filename):
    archive = CACHE / filename
    if not archive.exists():
        temp = archive.with_suffix(".partial")
        print("Downloading", BASE + filename, flush=True)
        try:
            with urllib.request.urlopen(BASE + filename, timeout=120) as response, temp.open("wb") as out:
                shutil.copyfileobj(response, out)
            temp.replace(archive)
        finally:
            if temp.exists():
                temp.unlink()
    with archive.open("rb") as handle:
        digest = hashlib.file_digest(handle, "sha256").hexdigest()
    dest = CACHE / group
    dest.mkdir(exist_ok=True)
    files = []
    with tarfile.open(archive, "r:bz2") as tar:
        for member in tar:
            if not member.isfile() or not member.name.lower().endswith(".obj"):
                continue
            name = Path(member.name).name
            if name.startswith("._"):
                continue
            path = dest / name
            if path in files:
                raise RuntimeError("Duplicate OBJ basename: " + name)
            with tar.extractfile(member) as src, path.open("wb") as dst:
                shutil.copyfileobj(src, dst)
            files.append(path)
    if not files:
        raise RuntimeError("No OBJ files in " + filename)
    return sorted(files), digest

def tissue_material(name, rgb, roughness):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    m.diffuse_color = (*rgb, 1)
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Metallic"].default_value = 0
    # Use standard glTF-compatible properties; no unsupported procedural textures.
    return m

def material_for(label, group):
    s = label.lower()
    if "ventric" in s or "aqueduct" in s or "csf" in s:
        return mats["cavity"]
    if group == "white" or "white" in s or "corpus" in s or s.startswith("cc_"):
        return mats["white"]
    if "cerebell" in s:
        return mats["cerebellum"]
    return mats["cortex" if group in ("cortex", "atlas") else "deep"]

bpy.ops.wm.read_factory_settings(use_empty=True)
mats = {
    "cortex": tissue_material("Cortical grey matter", (.55,.32,.29), .53),
    "deep": tissue_material("Deep grey matter", (.43,.29,.25), .59),
    "white": tissue_material("White matter", (.69,.59,.49), .57),
    "cerebellum": tissue_material("Cerebellar tissue", (.51,.28,.24), .55),
    "cavity": tissue_material("Ventricular space — illustrative", (.24,.53,.59), .45),
}
collections = {}
objects = []
hashes = {}
for group, filename in SOURCES.items():
    collection = bpy.data.collections.new(group.title())
    bpy.context.scene.collection.children.link(collection)
    collections[group] = collection
    paths, hashes[group] = source_files(group, filename)
    for path in paths:
        before = set(bpy.data.objects)
        bpy.ops.wm.obj_import(filepath=str(path), forward_axis="Y", up_axis="Z")
        imported = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
        if not imported:
            raise RuntimeError("Empty mesh: " + path.name)
        for i, o in enumerate(imported):
            label = path.stem + ("_" + str(i + 1) if len(imported)>1 else "")
            # Keep source names rather than guessing anatomical identities.
            o.name = group + "_" + re.sub(r"[^A-Za-z0-9_-]", "_", label)
            o["structure_id"] = o.name
            o["source_label"] = label
            o["anatomy_group"] = "cortex" if group == "atlas" else group
            o["source_group"] = group
            o["source_credit"] = CREDIT
            o.data.materials.clear()
            o.data.materials.append(material_for(label, group))
            for p in o.data.polygons:
                p.use_smooth = True
            for c in list(o.users_collection):
                c.objects.unlink(o)
            collection.objects.link(o)
            objects.append(o)

# Read actual source-coordinate vertices, not cached object bounding boxes.
# Blender can defer updating object bounds after a mesh transform.
bpy.context.view_layer.update()
cortex = [o for o in objects if o["source_group"] == "cortex"]
if len(cortex) < 2:
    raise RuntimeError("Expected separate cortical hemisphere geometry; inspect source archive.")

def world_vertices(mesh_objects):
    for obj in mesh_objects:
        matrix = obj.matrix_world.copy()
        for vertex in obj.data.vertices:
            yield matrix @ vertex.co

def vertex_bounds(mesh_objects):
    lo = Vector((float("inf"),)*3)
    hi = Vector((float("-inf"),)*3)
    for p in world_vertices(mesh_objects):
        for i in range(3):
            lo[i] = min(lo[i], p[i])
            hi[i] = max(hi[i], p[i])
    return lo, hi

lo, hi = vertex_bounds(cortex)
extent = max(hi - lo)
if not (extent > 0):
    raise RuntimeError("Invalid cortical dimensions")
center = (lo + hi) / 2
registration = None

if ATLAS:
    atlas_meshes = [o for o in objects if o["source_group"] == "atlas"]
    if len(atlas_meshes) < 140:
        raise RuntimeError("Expected at least 140 separately parcellated cortical regions.")
    print("ATLAS FIX V4: comparing original source coordinates before normalization.", flush=True)
    amin, amax = vertex_bounds(atlas_meshes)
    bounds_delta = max((amin-lo).length, (amax-hi).length)/extent
    print("Full cortex bounds:", tuple(lo), tuple(hi), flush=True)
    print("Atlas bounds:", tuple(amin), tuple(amax), flush=True)
    print("Normalized bounds difference:", bounds_delta, flush=True)
    # Verify each atlas parcel against its own hemisphere's original surface.
    # Nearest-vertex checks avoid depending on stale Blender bounding boxes.
    # No mesh is independently rescaled or moved to force a match.
    registration = {"method": "source-space nearest cortical vertex, per hemisphere",
                    "bounds_difference_relative": bounds_delta, "regions": []}
    failures = []
    warnings = []
    registration["thresholds"] = {"review_p95_relative": .01, "reject_p95_relative": .025, "reject_max_relative": .04}
    for side in ("lh", "rh"):
        originals = [o for o in cortex if str(o["source_label"]).lower().startswith(side+".")]
        parcels = [o for o in atlas_meshes if str(o["source_label"]).lower().startswith(side+".")]
        if not originals or not parcels:
            raise RuntimeError("Missing named hemisphere: "+side)
        tree = KDTree(sum(len(o.data.vertices) for o in originals))
        for index, p in enumerate(world_vertices(originals)):
            tree.insert(p, index)
        tree.balance()
        for o in parcels:
            stride = max(1, len(o.data.vertices)//1500)
            mat = o.matrix_world.copy()
            errors = sorted(tree.find(mat @ o.data.vertices[i].co)[2]/extent
                            for i in range(0, len(o.data.vertices), stride))
            if not errors:
                raise RuntimeError("Empty cortical region: "+o.name)
            p95 = errors[int(.95*(len(errors)-1))]
            worst = errors[-1]
            registration["regions"].append({"id": o.name, "samples":len(errors),
                                            "p95_relative":p95, "max_relative":worst})
            if p95 > .025 or worst > .04:
                failures.append((o.name, p95, worst))
            elif p95 > .01:
                warnings.append({"id": o.name, "p95_relative": p95, "max_relative": worst})
    if len(registration["regions"]) != len(atlas_meshes):
        raise RuntimeError("Unrecognised hemisphere labels in atlas.")
    registration["review_warnings"] = warnings
    registration["rejected_regions"] = failures
    registration["status"] = "failed" if failures else "provisional_review" if warnings else "within_educational_tolerance"
    (OUT / "registration-report.json").write_text(json.dumps(registration, indent=2), encoding="utf-8")
    if failures:
        print("Regions failing alignment:", failures, flush=True)
        raise RuntimeError("Atlas surface registration failed; inspect registration-report.json.")
    if warnings:
        print("REVIEW REQUIRED: minor surface discrepancies in", len(warnings), "regions:", warnings, flush=True)
    print("Educational export alignment gate passed for", len(atlas_meshes), "atlas regions; not clinical validation.", flush=True)
    # Remove the duplicate full surface after validation; keep all deep structures.
    for o in cortex:
        objects.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)

# Apply exactly the same normalization to all retained meshes.
transform = Matrix.Scale(1.0 / extent, 4) @ Matrix.Translation(-center)
for o in objects:
    o.data.transform(transform @ o.matrix_world)
    o.matrix_world = Matrix.Identity(4)
    o.data.update()
    if len(o.data.polygons) == 0:
        raise RuntimeError("Missing polygons: " + o.name)
bpy.context.view_layer.update()

scene = bpy.context.scene
scene["source_credit"] = CREDIT
scene["asset_license"] = LICENSE
if len([o for o in objects if o["source_group"]=="white"]) != 2: raise RuntimeError("Expected two source white surfaces")
scene["scale_note"] = "Normalized display units; source axes preserved pending anatomical orientation review."
# Keep full-resolution original geometry in editable Blender source.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "detailed-atlas.blend"))
manifest = {
    "schema": 1, "scope": "Alternative same-source Destrieux cortex, original subcortical meshes, two white matter boundary surfaces; not a white matter volume or full brainstem segmentation", "source": CREDIT, "license": LICENSE,
    "atlas": "Destrieux",
    "registration": registration,
    "source_sha256": hashes, "scale": "largest cortical dimension = 1 display unit",
    "status": "MRI-derived meshes; labels, alignment and orientation require review before production",
    "structures": [{"id": o.name, "source_label": o["source_label"], "group": o["anatomy_group"],
                    "source_faces": len(o.data.polygons)} for o in objects]
}
# Limit web geometry without replacing it with synthetic shapes.
for o in objects:
    n = len(o.data.polygons)
    budget = 10000 if o["source_group"] == "atlas" else 65000
    if n > budget:
        mod = o.modifiers.new("Web polygon budget", "DECIMATE")
        mod.ratio = budget / n
bpy.ops.object.select_all(action="DESELECT")
for o in objects:
    o.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
glb = OUT / "detailed-atlas.glb"
bpy.ops.export_scene.gltf(filepath=str(glb), export_format="GLB", use_selection=True,
                          export_apply=True, export_extras=True)
if not glb.exists() or glb.stat().st_size < 1024:
    raise RuntimeError("Invalid GLB export")
with glb.open("rb") as f:
    if f.read(4) != b"glTF":
        raise RuntimeError("Bad GLB header")
manifest["glb_bytes"] = glb.stat().st_size
(OUT / "detailed-atlas-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
(OUT / "ATTRIBUTION.txt").write_text(CREDIT + "\n" + LICENSE + "\n", encoding="utf-8")
if glb.stat().st_size > 90 * 1024 * 1024:
    raise RuntimeError("GLB exceeds 90 MiB; reduce LIMIT before publishing.")
print("SUCCESS: saved detailed atlas and manifest in", OUT, flush=True)
