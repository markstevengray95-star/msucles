"""Microscopic neuron teaching reconstructions. Geometry is illustrative, not microscopy."""
import bpy, math, json, struct, random
from pathlib import Path
from mathutils import Vector
from mathutils import noise
OUT=Path(__file__).resolve().parent/"generated"/"neurons"
OUT.mkdir(parents=True,exist_ok=True)
marker=OUT/"BUILD-SUCCESS.txt"
marker.unlink(missing_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(73)
objects=[]
def mat(name,rgb,rough=.48):
    m=bpy.data.materials.new(name)
    if m.node_tree is None:m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*rgb,1)
    p.inputs["Roughness"].default_value=rough
    m.diffuse_color=(*rgb,1)
    return m
M={"soma":mat("Cell membrane",(.46,.24,.20)),"nucleus":mat("Nucleus",(.31,.19,.29)),
   "dendrite":mat("Dendritic membrane",(.50,.27,.21)),"axon":mat("Axonal membrane",(.46,.24,.18)),
   "myelin":mat("Lipid-rich myelin",(.77,.68,.48),.38),"terminal":mat("Terminal membrane",(.51,.24,.19)),
   "glia":mat("Schwann cell nucleus",(.35,.25,.36))}
D={"soma":"Cell body contains organelles and integrates inputs.","nucleus":"Contains genetic material; shown beneath the membrane in this cutaway model.",
   "dendrite":"Receives many synaptic inputs; branches provide surface area.","axon":"Conducts action potentials away from the initiation region toward terminals.",
   "myelin":"Insulating myelin increases conduction speed. Gaps between segments are nodes of Ranvier.",
   "terminal":"Axon terminal: neurotransmitter release can transmit a signal to another cell.",
   "glia":"Schwann cell nucleus in a peripheral myelinating cell; not found on CNS myelin."}
def register(o,typ,part,name):
    o.name=typ+"_"+name
    o.data.materials.append(M[part])
    for f in o.data.polygons:f.use_smooth=True
    o["neuron_type"]=typ;o["part"]=part;o["structure_id"]=typ+"_"+part;o["description"]=D[part]
    objects.append(o);return o
def blob(typ,part,name,pos,scale,irregular=.10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=pos)
    o=bpy.context.object
    for v in o.data.vertices:
        p=v.co.copy()
        d=1+irregular*noise.noise_vector(p*3.5+Vector((3,8,1))).x
        v.co=Vector((p.x*scale[0]*d,p.y*scale[1]*d,p.z*scale[2]*d))
    return register(o,typ,part,name)
def tube(typ,part,name,points,radii,sides=12):
    p=[Vector(q) for q in points];verts=[];faces=[];prev=None
    for i,c in enumerate(p):
        t=(p[min(i+1,len(p)-1)]-p[max(i-1,0)]).normalized()
        ref=Vector((0,0,1)) if abs(t.z)<.9 else Vector((0,1,0))
        u=t.cross(ref) if prev is None else prev-t*prev.dot(t)
        if u.length<1e-6:u=t.cross(ref)
        u.normalize();prev=u.copy();v=t.cross(u).normalized()
        for j in range(sides):
            a=j*math.tau/sides;verts.append(tuple(c+radii[i]*(u*math.cos(a)+v*math.sin(a))))
        if i:
            for j in range(sides):
                a=(i-1)*sides+j;b=(i-1)*sides+(j+1)%sides;faces.append((a,b,b+sides,a+sides))
    faces.extend([tuple(reversed(range(sides))),tuple((len(p)-1)*sides+j for j in range(sides))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    return register(o,typ,part,name)
def branch(typ,start,direction,length,radius,depth,name):
    d=Vector(direction).normalized();start=Vector(start)
    # Curved, tapering branches with variable angles; deterministic seed.
    bend=Vector((rng.uniform(-.4,.4),rng.uniform(-.4,.4),rng.uniform(-.4,.4)))
    points=[start+d*length*(i/9)+bend*length*math.sin(math.pi*i/9)*.45 for i in range(10)]
    end=points[-1];tube(typ,"dendrite",name,points,[radius*(1-.68*i/9) for i in range(10)])
    if depth:
        for j in range(2):
            turn=Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1)))
            branch(typ,end,(d+turn*.9).normalized(),length*.63,radius*.43,depth-1,name+"_"+str(j))
    return end
def axon(typ,origin,length,peripheral):
    o=Vector(origin)
    def pt(t):return o+Vector((length*t,.12*math.sin(t*math.tau),.09*math.sin(t*math.pi*3)))
    path=[pt(i/160) for i in range(161)]
    a=tube(typ,"axon","axon",path,[.075-.018*i/160 for i in range(161)],16)
    a["signal_path_json"]=json.dumps([[p.x,p.z,-p.y] for p in path])
    # Separate sheath segments with real exposed gaps; not a continuous tube.
    for i in range(7):
        t0=.13+i*.106;t1=t0+.085
        ps=[pt(t0+(t1-t0)*j/20) for j in range(21)]
        rs=[.078+.060*math.sin(math.pi*j/20)**.35 for j in range(21)]
        tube(typ,"myelin","sheath_"+str(i+1),ps,rs,24)
        if peripheral:
            p=pt((t0+t1)/2)+Vector((0,.115,0))
            blob(typ,"glia","schwann_nucleus_"+str(i+1),p,(.11,.045,.06),.03)
    end=path[-1]
    for i in range(5):
        angle=(i-2)*.48
        d=Vector((.64,.65*math.sin(angle),.65*math.cos(angle)-.45))
        p=[end,end+d*.32,end+d*.68+Vector((.10,0,.06))]
        tube(typ,"axon","terminal_branch_"+str(i),p,[.052,.032,.018])
        blob(typ,"terminal","bouton_"+str(i),p[-1],(.074,.055,.061),.12)
# Multipolar peripheral motor neuron: many dendrites and one long myelinated axon.
typ="motor"
blob(typ,"soma","cell_body",(0,0,0),(.66,.49,.55),.15)
blob(typ,"nucleus","nucleus",(0,0,0),(.28,.25,.29),.04)
for i in range(9):
    a=math.tau*i/9;d=Vector((-.48+ .22*math.cos(a),math.cos(a),math.sin(a))).normalized()
    branch(typ,d*.43,d,.75+rng.random()*.35,.095,3,"dendrite_"+str(i))
axon(typ,(.49,0,0),5.9,True)
# CNS pyramidal projection neuron: prominent apical dendrite and basal arbor.
typ="pyramidal";offset=Vector((0,0,5))
soma=blob(typ,"soma","cell_body",offset,(.57,.45,.62),.10)
for v in soma.data.vertices:
    v.co.x*=1-.42*max(0,v.co.z/.62);v.co.y*=1-.42*max(0,v.co.z/.62)
blob(typ,"nucleus","nucleus",offset,(.26,.23,.28),.04)
branch(typ,offset+Vector((0,0,.48)),(.02,0,1),1.4,.11,3,"apical")
for i in range(6):
    a=math.tau*i/6;d=Vector((math.cos(a),math.sin(a),-.38)).normalized()
    branch(typ,offset+d*.38,d,.9,.085,2,"basal_"+str(i))
axon(typ,offset+Vector((.4,0,-.20)),5.9,False)
# Display models at different origins; viewer isolates each type.
bpy.context.scene["scope"]="Illustrative neuron geometry, not reconstructed microscopy; lengths and diameters not to scale."
# Phase 13: add packed procedural surface detail, preserving anatomical geometry.
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tissue_finish import apply_finish
apply_finish(objects,lambda o:"lipid" if o["part"]=="myelin" else "protein" if o["part"] in ("nucleus","glia") else "soft",2.0)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"neurons.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
temp=OUT/"neurons.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(temp),export_format="GLB",use_selection=True,export_extras=True)
with temp.open("rb") as f:
    magic,version,size=struct.unpack("<4sII",f.read(12));n,kind=struct.unpack("<II",f.read(8))
    if magic!=b"glTF" or version!=2 or size!=temp.stat().st_size or kind!=0x4E4F534A:raise RuntimeError("Invalid GLB")
    doc=json.loads(f.read(n).decode("utf-8"))
nodes=[n["extras"] for n in doc.get("nodes",[]) if "neuron_type" in n.get("extras",{})]
if len(nodes)!=len(objects) or sum("signal_path_json" in n for n in nodes)!=2:raise RuntimeError("Missing exported anatomy metadata")
temp.replace(OUT/"neurons.glb")
(OUT/"neurons-manifest.json").write_text(json.dumps({"scope":"Illustrative, not to scale or microscopy derived","types":["motor","pyramidal"],"objects":len(objects),"parts":sorted(set(n["part"] for n in nodes))},indent=2),encoding="utf-8")
marker.write_text("Exported "+str(len(objects))+" named neuron meshes and two axonal paths.",encoding="utf-8")
print(marker.read_text(),flush=True)
