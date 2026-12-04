"""Illustrative chemical synapse cutaway, not a microscopy reconstruction."""
import bpy, math, random, json, struct
from pathlib import Path
OUT=Path(__file__).resolve().parent/"generated"/"synapse"
OUT.mkdir(parents=True,exist_ok=True)
marker=OUT/"BUILD-SUCCESS.txt";marker.unlink(missing_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(91)
objects=[]
def mat(name,rgb,roughness=.45):
    m=bpy.data.materials.new(name)
    if m.node_tree is None:m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*rgb,1)
    p.inputs["Roughness"].default_value=roughness
    m.diffuse_color=(*rgb,1)
    return m
M={k:mat(k,c) for k,c in {
    "presynaptic":(.53,.29,.24),"postsynaptic":(.47,.28,.22),
    "vesicle":(.72,.49,.26),"calcium_channel":(.19,.52,.52),
    "receptor":(.36,.33,.65),"transporter":(.29,.53,.28),
    "mitochondrion":(.48,.22,.20),"active_zone":(.66,.37,.23)}.items()}
def register(o,part,name):
    o.name=name;o.data.materials.append(M[part])
    for p in o.data.polygons:p.use_smooth=True
    o["synapse_part"]=part;o["structure_id"]=name
    objects.append(o);return o
def sphere(part,name,pos,scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=pos)
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=scale[0];v.co.y*=scale[1];v.co.z*=scale[2]
    return register(o,part,name)
def terminal(part,name,base,sign):
    # Oblate dome with a flattened facing membrane and closed rim.
    verts=[];faces=[];sides=64
    rings=[(0.98,0),(1.06,.10),(1.08,.27),(.98,.57),(.78,.82),(.49,1.04),(.26,1.16)]
    for r,h in rings:
        for j in range(sides):
            a=math.tau*j/sides;rr=r*(1+.025*math.sin(5*a+h))
            verts.append((rr*math.cos(a),rr*.72*math.sin(a),base+sign*h))
    for i in range(len(rings)-1):
        for j in range(sides):
            a=i*sides+j;b=i*sides+(j+1)%sides;faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(reversed(range(sides))));faces.append(tuple((len(rings)-1)*sides+j for j in range(sides)))
    if sign<0:faces=[tuple(reversed(f)) for f in faces]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    return register(o,part,name)
terminal("presynaptic","Presynaptic bouton",.22,1)
terminal("postsynaptic","Postsynaptic dendritic membrane",-.22,-1)
for i in range(17):
    a=i*2.39996;r=.32+.40*(i%4)/3
    pos=(r*math.cos(a),r*.65*math.sin(a),.45+.17*(i%3))
    sphere("vesicle","Synaptic vesicle %02d"%i,pos,(.084,.084,.084))
for i,x in enumerate((-.42,0,.42)):
    sphere("vesicle","Docked vesicle %d"%i,(x,0,.305),(.083,.083,.083))
sphere("mitochondrion","Mitochondrion",(.08,.08,1.00),(.32,.12,.10))
sphere("active_zone","Active zone scaffold",(0,.16,.247),(.67,.11,.025))
def ring(part,name,x,y,z,r):
    bpy.ops.mesh.primitive_torus_add(major_segments=28,minor_segments=12,location=(x,y,z),major_radius=r,minor_radius=r*.28)
    return register(bpy.context.object,part,name)
for i,x in enumerate((-.72,-.30,.30,.72)):
    ring("calcium_channel","Voltage-gated calcium channel %d"%i,x,.20,.22,.071)
for i,x in enumerate((-.72,-.48,-.24,0,.24,.48,.72)):
    ring("receptor","Postsynaptic receptor %d"%i,x,0,-.22,.073)
for i,x in enumerate((-.72,.72)):
    ring("transporter","Reuptake transporter %d"%i,x,-.25,.22,.066)
bpy.context.scene["scope"]="Educational chemical synapse cutaway. Cleft and molecular scale exaggerated; no quantitative kinetics."
# Phase 13: add packed procedural surface detail, preserving anatomical geometry.
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tissue_finish import apply_finish
apply_finish(objects,lambda o:"soft" if o["synapse_part"] in ("presynaptic","postsynaptic") else "lipid" if o["synapse_part"]=="vesicle" else "protein",4.0)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"synapse.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
temp=OUT/"synapse.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(temp),export_format="GLB",use_selection=True,export_extras=True)
with temp.open("rb") as f:
    magic,version,size=struct.unpack("<4sII",f.read(12));n,k=struct.unpack("<II",f.read(8))
    if magic!=b"glTF" or version!=2 or size!=temp.stat().st_size or k!=0x4e4f534a:raise RuntimeError("Invalid GLB")
    doc=json.loads(f.read(n))
nodes=[n["extras"] for n in doc["nodes"] if "synapse_part" in n.get("extras",{})]
if len(nodes)!=len(objects):raise RuntimeError("Missing anatomy metadata")
temp.replace(OUT/"synapse.glb")
(OUT/"synapse-manifest.json").write_text(json.dumps({"scope":"Illustrative, not microscopy or molecular scale","objects":len(objects),"parts":sorted(set(n["synapse_part"] for n in nodes))},indent=2))
marker.write_text("Validated "+str(len(objects))+" synapse meshes.")
print(marker.read_text(),flush=True)
