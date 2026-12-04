"""Schematic 3D nervous-system teaching model. Not anatomically registered."""
import bpy, math, json, struct
from pathlib import Path
from mathutils import Vector
OUT=Path(__file__).resolve().parent/"generated"/"pathways"
OUT.mkdir(parents=True,exist_ok=True)
marker=OUT/"BUILD-SUCCESS.txt";marker.unlink(missing_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
objects=[]
# Coordinates specified in glTF space (X right, Y up, Z toward viewer).
def xyz(p):return (p[0],-p[2],p[1])
def mat(name,rgb):
    m=bpy.data.materials.new(name)
    if m.node_tree is None:m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*rgb,1)
    p.inputs["Roughness"].default_value=.48
    return m
M={k:mat(k,v) for k,v in {
"brain":(.48,.27,.23),"cord":(.71,.59,.42),"grey":(.33,.23,.20),
"skin":(.62,.38,.27),"receptor":(.87,.64,.28),"muscle":(.54,.10,.09),
"tendon":(.78,.68,.51),"sensory":(.11,.52,.57),"motor":(.71,.40,.15),
"ganglion":(.61,.46,.28)}.items()}
def reg(o,name,part,m):
    o.name=name;o.data.materials.append(M[m])
    for f in o.data.polygons:f.use_smooth=True
    o["pathway_part"]=part;o["structure_id"]=name
    objects.append(o);return o
def blob(name,part,p,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=xyz(p))
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=scale[0];v.co.y*=scale[2];v.co.z*=scale[1]
    return reg(o,name,part,m)
def tube(name,part,points,radius,m):
    c=bpy.data.curves.new(name,"CURVE");c.dimensions="3D";c.bevel_depth=radius;c.bevel_resolution=4;c.resolution_u=12
    s=c.splines.new("BEZIER");s.bezier_points.add(len(points)-1)
    for bp,p in zip(s.bezier_points,points):
        bp.co=xyz(p);bp.handle_left_type="AUTO";bp.handle_right_type="AUTO"
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target="MESH")
    return reg(bpy.context.object,name,part,m)
# Brain symbol and spinal cord section: schematic orientation only.
for x in [-.30,.30]:
    blob("Cerebral hemisphere symbol","brain",(x,2.8,0),(.39,.58,.42),"brain")
blob("Brainstem symbol","brain",(0,2.16,0),(.20,.32,.22),"brain")
tube("Spinal cord symbol","cord",[(0,2.03,0),(0,1.1,0),(0,0,0),(0,-1.18,0)],.25,"cord")
# Enlarged transverse section, dorsal and ventral regions shown schematically.
blob("Spinal cord transverse section","cord",(0,0,.15),(.56,.45,.18),"cord")
for s in [-1,1]:
    blob("Dorsal grey horn","grey",(s*.15,.15,.29),(.13,.23,.065),"grey")
    blob("Ventral grey horn","grey",(s*.17,-.16,.29),(.19,.16,.065),"grey")
blob("Grey commissure","grey",(0,0,.29),(.27,.09,.065),"grey")
# Skin patch with receptor endings.
for i in range(3):
    blob("Skin layer "+str(i+1),"skin",(-3.03,.28-i*.15,0),(.75,.11,.48),"skin")
for i in range(5):
    x=-3.03+(i-2)*.14
    tube("Sensory ending "+str(i+1),"receptor",[(x,.21,.34),(x,.10,.40),(-3.03,-.08,.40)],.023,"receptor")
blob("Dorsal root ganglion symbol","ganglion",(-1.15,.48,.12),(.18,.12,.12),"ganglion")
# Muscle fascicles; visual contraction indicator in viewer is symbolic.
for i in range(7):
    y=-.75+(i-3)*.087
    blob("Flexor fascicle "+str(i+1),"muscle",(3,y,0),(.70,.07,.13),"muscle")
for x in [2.18,3.82]:
    blob("Tendon","tendon",(x,-.75,0),(.28,.09,.13),"tendon")
# Sample polylines are also the signal animation paths, exported as metadata.
routes={
"sensory":[(-3.03,-.08,.40),(-2.4,.13,.36),(-1.6,.48,.17),(-1.15,.48,.12),(-.65,.30,.34),(-.18,.14,.38)],
"ascending":[(-.18,.14,.38),(-.38,.52,.26),(-.38,1.45,.18),(-.31,2.32,.18),(-.31,2.78,.43)],
"descending":[(.31,2.78,.43),(.38,2.1,.20),(.37,1.25,.20),(.36,.45,.25),(.18,-.15,.38)],
"motor":[(.18,-.15,.38),(.72,-.28,.35),(1.50,-.55,.20),(2.10,-.75,.15),(2.65,-.75,.17)]
}
for k,pts in routes.items():
    o=tube(k+" pathway",k,pts,.038,"sensory" if k in ["sensory","ascending"] else "motor")
    o["route_id"]=k;o["route_points_json"]=json.dumps(pts)
bpy.context.scene["scope"]="Schematic teaching layout. Pathways, spacing and shapes not anatomical tracts or measured geometry."
# Phase 13: add packed procedural surface detail, preserving anatomical geometry.
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tissue_finish import apply_finish
apply_finish(objects,lambda o:"muscle" if o["pathway_part"]=="muscle" else "schematic" if o["pathway_part"] in ("sensory","ascending","descending","motor") else "soft",2.5)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"pathways.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
temp=OUT/"pathways.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(temp),export_format="GLB",use_selection=True,export_extras=True)
with temp.open("rb") as f:
    magic,version,size=struct.unpack("<4sII",f.read(12));n,k=struct.unpack("<II",f.read(8))
    if magic!=b"glTF" or version!=2 or size!=temp.stat().st_size or k!=0x4e4f534a:raise RuntimeError("Invalid GLB")
    doc=json.loads(f.read(n))
nodes=[n["extras"] for n in doc["nodes"] if "pathway_part" in n.get("extras",{})]
if len(nodes)!=len(objects) or {n.get("route_id") for n in nodes if "route_id" in n}!=set(routes):raise RuntimeError("Missing route metadata")
temp.replace(OUT/"pathways.glb")
(OUT/"pathways-manifest.json").write_text(json.dumps({"scope":"Schematic, not anatomically registered","objects":len(objects),"routes":routes},indent=2))
marker.write_text("Validated "+str(len(objects))+" meshes and four routes.")
print(marker.read_text(),flush=True)
