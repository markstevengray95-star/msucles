"""Phase 22: illustrative neurovascular unit; not measured microscopy."""
import bpy, math, json, struct, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
OUT=ROOT/"generated"/"neurovascular"
OUT.mkdir(parents=True,exist_ok=True)
(OUT/"BUILD-SUCCESS.txt").unlink(missing_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0,str(ROOT))
from tissue_finish import apply_finish
objects=[]
palette={"endothelium":(.49,.18,.14),"junction":(.77,.48,.25),"basement":(.64,.49,.35),"pericyte":(.45,.25,.33),"astrocyte":(.27,.43,.32),"endfoot":(.34,.55,.39),"oligodendrocyte":(.46,.38,.56),"axon":(.55,.28,.19),"myelin":(.77,.68,.48),"microglia":(.42,.37,.24),"transporter":(.24,.53,.62)}
M={}
for k,c in palette.items():
    m=bpy.data.materials.new(k);m.use_nodes=True
    m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*c,1)
    m.diffuse_color=(*c,1);M[k]=m
def register(o,k,name):
    o.name=name;o["vascular_part"]=k;o["structure_id"]=name;o.data.materials.append(M[k])
    for f in o.data.polygons:f.use_smooth=True
    objects.append(o);return o
def mesh(k,name,v,f):
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return register(o,k,name)
def blob(k,name,p,r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=p)
    o=bpy.context.object
    for v in o.data.vertices:
        for i in range(3):v.co[i]*=r[i]
    return register(o,k,name)
def tube(k,name,pts,r):
    c=bpy.data.curves.new(name,"CURVE");c.dimensions="3D";c.bevel_depth=r;c.bevel_resolution=3;c.resolution_u=8
    sp=c.splines.new("BEZIER");sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):bp.co=p;bp.handle_left_type=bp.handle_right_type="AUTO"
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target="MESH")
    return register(bpy.context.object,k,name)
def shell(k,name,x0,x1,ri,ro,angle0=-math.pi+.85,angle1=math.pi-.85,y0=0,z0=0):
    # Longitudinal open cutaway; inner and outer surfaces with closed edges.
    n=40;v=[]
    for x,r in [(x0,ri),(x1,ri),(x0,ro),(x1,ro)]:
        for i in range(n+1):
            a=angle0+(angle1-angle0)*i/n;v.append((x,y0+r*math.cos(a),z0+r*math.sin(a)))
    N=n+1;f=[]
    for i in range(n):
        j=i+1
        f.extend([(i,j,N+j,N+i),(2*N+i,3*N+i,3*N+j,2*N+j),(i,2*N+i,2*N+j,j),(N+i,N+j,3*N+j,3*N+i)])
    f.extend([(0,N,3*N,2*N),(n,2*N+n,3*N+n,N+n)])
    return mesh(k,name,v,[tuple(reversed(face)) for face in f])
# Capillary lumen radius .37. Endothelial wall and basement membrane.
for i in range(8):
    a=-3.2+i*.8;b=a+.8
    shell("endothelium","Endothelial cell %02d"%i,a,b,.37,.47)
    blob("endothelium","Endothelial nucleus %02d"%i,((a+b)/2,.43,0),(.20,.065,.09))
    if i: shell("junction","Tight junction %02d"%i,a-.018,a+.018,.365,.48)
shell("basement","Basement membrane",-3.2,3.2,.48,.525)
# Exterior pericyte processes run along the vessel, not inside lumen.
for i,x in enumerate((-1.9,1.9)):
    blob("pericyte","Pericyte soma %d"%i,(x,.57,.07),(.25,.14,.16))
    for j,d in enumerate((-1,1)):
        tube("pericyte","Pericyte process %d-%d"%(i,j),[(x,.58,.07),(x+.3*d,.47,.30),(x+.65*d,.13,.53)],.065)
# Astrocytes have illustrative perivascular end-feet.
for i,(x,z) in enumerate(((-1.35,1.5),(1.35,1.5))):
    p=(x,.1,z);blob("astrocyte","Astrocyte soma %d"%i,p,(.26,.24,.24))
    for j in range(6):
        a=j*math.tau/6;q=(x+.55*math.cos(a),.1+.45*math.sin(a),z+.2*math.sin(2*a))
        tube("astrocyte","Astrocyte branch %d-%d"%(i,j),[p,((p[0]+q[0])/2,(p[1]+q[1])/2,z+.08),q],.05)
    for j,dx in enumerate((-.32,.32)):
        q=(x+dx,.11,.53);tube("astrocyte","Perivascular process %d-%d"%(i,j),[p,(x+dx*.7,.16,1.0),q],.075)
        blob("endfoot","Astrocyte end-foot %d-%d"%(i,j),q,(.24,.18,.075))
# One oligodendrocyte supplies myelin to separate axons.
p=(0,.15,-1.50);blob("oligodendrocyte","Oligodendrocyte soma",p,(.23,.20,.22))
for i,y in enumerate((-.40,.48)):
    z=-2.15
    tube("axon","Axon %d"%i,[(-2.5,y,z),(0,y,z),(2.5,y,z)],.06)
    for j,x in enumerate((-1.5,0,1.5)):
        shell("myelin","Myelin internode %d-%d"%(i,j),x-.62,x+.62,.061,.14,0,math.tau,y,z)
    tube("oligodendrocyte","Myelinating process %d"%i,[p,(.16,y*.65,-1.8),(0,y,z+.13)],.05)
# Ramified microglia, with no invented immune-response rates.
p=(2.65,.25,1.35);blob("microglia","Microglial soma",p,(.17,.13,.12))
for j in range(7):
    a=j*math.tau/7;q=(p[0]+.38*math.cos(a),p[1]+.32*math.sin(a),p[2]+.17*math.cos(2*a))
    tube("microglia","Microglial branch %d"%j,[p,q],.026)
    for d in (-1,1):
        r=(q[0]+.22*math.cos(a+d*.7),q[1]+.20*math.sin(a+d*.7),q[2]+.09*d)
        tube("microglia","Microglial tip %d-%d"%(j,d),[q,r],.014)
# Symbolic GLUT1 sites near the cutaway edge (not literal protein structures).
for i,x in enumerate((-.55,.25,.95)):
    blob("transporter","Glucose transporter %d"%i,(x,-.32,.28),(.065,.08,.07))
apply_finish(objects,lambda o:"vascular" if o["vascular_part"]=="endothelium" else "lipid" if o["vascular_part"]=="myelin" else "protein" if o["vascular_part"] in ("junction","transporter") else "soft",3.0)
bpy.context.scene["scope"]="Illustrative neurovascular unit, arbitrary geometry and scale"
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"neurovascular.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
tmp=OUT/"neurovascular.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(tmp),export_format="GLB",use_selection=True,export_extras=True)
with tmp.open("rb") as f:
    magic,version,size=struct.unpack("<4sII",f.read(12));n,k=struct.unpack("<II",f.read(8))
    if magic!=b"glTF" or version!=2 or size!=tmp.stat().st_size or k!=0x4e4f534a:raise RuntimeError("Bad GLB")
    doc=json.loads(f.read(n))
nodes=[n["extras"] for n in doc["nodes"] if "vascular_part" in n.get("extras",{})]
if len(nodes)!=len(objects) or {n["vascular_part"] for n in nodes}!=set(palette):raise RuntimeError("Missing neurovascular structures")
if tmp.stat().st_size>24*1024*1024:raise RuntimeError("Asset exceeds budget")
tmp.replace(OUT/"neurovascular.glb")
manifest={"scope":"Synthetic teaching cutaway, not measured histology or permeability","objects":len(objects),"parts":sorted(palette),"glb_bytes":(OUT/"neurovascular.glb").stat().st_size}
(OUT/"neurovascular-manifest.json").write_text(json.dumps(manifest,indent=2))
(OUT/"BUILD-SUCCESS.txt").write_text("Validated "+str(len(objects))+" structures")
print(manifest,flush=True)
