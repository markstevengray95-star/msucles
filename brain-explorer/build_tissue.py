"""Phase 36: organic synthetic cortical tissue, not measured histology or connectomics."""
import bpy, math, random, json, struct, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
OUT=ROOT/"generated"/"tissue"
OUT.mkdir(parents=True,exist_ok=True)
(OUT/"BUILD-SUCCESS.txt").unlink(missing_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0,str(ROOT))
from tissue_finish import apply_finish
rng=random.Random(1701)
objects=[]
def xyz(p):return (p[0],p[2],-p[1])
def material(name,c):
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*c,1)
    m.diffuse_color=(*c,1);return m
M={k:material(k,c) for k,c in {"neuron":(.49,.26,.19),"astrocyte":(.35,.43,.37),"axon":(.64,.45,.25),"capillary":(.43,.085,.075)}.items()}
class Geo:
    def __init__(self):self.v=[];self.f=[]
    def tube(self,pts,radii,sides=7):
        pts=list(map(Vector,pts));start=len(self.v);last=None
        for i,p in enumerate(pts):
            tangent=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
            ref=Vector((0,0,1)) if abs(tangent.z)<.85 else Vector((0,1,0))
            u=tangent.cross(ref) if last is None else last-tangent*last.dot(tangent)
            if u.length<1e-6:u=tangent.cross(ref)
            u.normalize();last=u;v=tangent.cross(u).normalized()
            for j in range(sides):
                a=math.tau*j/sides;self.v.append(tuple(p+radii[i]*(u*math.cos(a)+v*math.sin(a))))
            if i:
                for j in range(sides):
                    a=start+(i-1)*sides+j;b=start+(i-1)*sides+(j+1)%sides;self.f.append((a,b,b+sides,a+sides))
        self.f.append(tuple(start+j for j in reversed(range(sides))))
        self.f.append(tuple(start+(len(pts)-1)*sides+j for j in range(sides)))
    def blob(self,c,r,sides=16,rings=10):
        c=Vector(c);a=len(self.v)
        for i in range(rings+1):
            t=math.pi*i/rings
            for j in range(sides):
                q=math.tau*j/sides;d=1+.075*math.sin(3*q+2*t)+.035*math.sin(5*q-3*t)
                self.v.append(tuple(c+Vector((r[0]*math.sin(t)*math.cos(q)*d,r[1]*math.sin(t)*math.sin(q)*d,r[2]*math.cos(t)))))
        for i in range(rings):
            for j in range(sides):
                k=a+i*sides+j;l=a+i*sides+(j+1)%sides;self.f.append((k,k+sides,l+sides,l))
    def make(self,name,kind,**extras):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update()
        o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
        mesh.materials.append(M[kind])
        for f in mesh.polygons:f.use_smooth=True
        o["tissue_kind"]=kind;o["structure_id"]=name
        for k,v in extras.items():o[k]=v
        objects.append(o);return o
def random_dir():return Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
def branch(g,p,d,length,r,depth,spiny=False):
    p=Vector(p);d=Vector(d).normalized();bend=random_dir()*length*rng.uniform(.13,.30)
    pts=[p+d*length*i/8+bend*math.sin(math.pi*i/8) for i in range(9)]
    g.tube(pts,[r*(1-.72*i/8)*(1+.08*math.sin(i*1.7)) for i in range(9)],8)
    # Enlarged illustrative dendritic spines, not confirmed synaptic contacts.
    if spiny and depth<=1:
        for i in (3,6):
            side=d.cross(random_dir())
            if side.length<1e-6:continue
            side.normalize();base=pts[i];neck=base+side*(r*.9+.023);tip=neck+side*.022
            g.tube([base,neck,tip],[.009,.007,.010],5)
            g.blob(tip,(.018,.015,.018),7,5)
    if depth:
        for j in range(2):branch(g,pts[-1],d+random_dir()*.95,length*rng.uniform(.49,.68),r*.46,depth-1,spiny)
# Deterministic rejection sampling creates irregular spaces instead of visible
# rows. Minimum separation is a teaching-scene constraint, not tissue density.
centers=[]
for attempt in range(100000):
    if len(centers)==120:break
    p=Vector((rng.uniform(-3.25,3.25),rng.uniform(-2.7,2.7),rng.uniform(-2.15,2.15)))
    if all((p-q).length>=.72 for q in centers):centers.append(p)
if len(centers)!=120:raise RuntimeError("Could not place 120 separate somata")
for i,p in enumerate(centers):
    g=Geo();size=rng.uniform(.78,1.22)
    g.blob(p,(.18*size,.15*size,.25*size))
    apical=Vector((rng.uniform(-.40,.40),rng.uniform(-.40,.40),1))
    branch(g,p,apical,rng.uniform(.58,.93),.055*size,2,True)
    count=rng.choice((3,4,5))
    for j in range(count):
        a=j*math.tau/count+rng.uniform(-.5,.5)
        branch(g,p,Vector((math.cos(a),math.sin(a),rng.uniform(-.65,.12))),rng.uniform(.35,.64),.038*size,1,True)
    g.make("Neurone %03d"%(i+1),"neuron",cell_id=i,cell_center_json=json.dumps(xyz(p)),visual_detail="irregular soma and dendritic spines")
# Synthetic directed teaching connections. Endpoints approximate adjacent cells;
# geometry is not an observed synapse and does not encode actual connectivity.
edges=[]
for i,p in enumerate(centers):
    near=sorted((j for j in range(len(centers)) if j!=i),key=lambda j:(centers[j]-p).length)
    # Neighbour links are deliberately illustrative, not anatomical synapses.
    for j in near[:2]:
        target=centers[j];d=target-p
        bend=random_dir()*.25
        pts=[p+d*k/12+bend*math.sin(math.pi*k/12) for k in range(13)]
        g=Geo();g.tube(pts,[.014+.005*math.sin(k*.7+i)**2 for k in range(len(pts))],8)
        eid=len(edges);path=[xyz(q) for q in pts]
        g.make("Connection %03d"%eid,"axon",edge_id=eid,from_cell=i,to_cell=j,path_json=json.dumps(path))
        edges.append({"id":eid,"from":i,"to":j})
for i in range(20):
    p=Vector((rng.uniform(-3.3,3.3),rng.uniform(-2.5,2.5),rng.uniform(-1.9,1.9)))
    g=Geo();g.blob(p,(.14,.13,.15))
    for j in range(rng.randint(6,9)):branch(g,p,random_dir(),rng.uniform(.30,.54),.033,2)
    g.make("Astrocyte %02d"%(i+1),"astrocyte")
for i in range(5):
    g=Geo();phase=rng.uniform(0,math.tau);pts=[Vector((-3.9+7.8*k/48,(-2+i)*1.10+.26*math.sin(k*.31+phase)+.11*math.sin(k*.67+i),.65*math.sin(k*.23+phase))) for k in range(49)]
    g.tube(pts,[.064+.012*math.sin(k*.3+phase) for k in range(49)],12)
    for k,sign in ((12,1),(30,-1)):
        base=pts[k];branch(g,base,(.45,sign,.36*math.cos(phase)),.62,.039,1)
    g.make("Capillary %02d"%(i+1),"capillary")
apply_finish(objects,lambda o:{"neuron":"soft","astrocyte":"soft","axon":"lipid","capillary":"vascular"}[o["tissue_kind"]],2.5)
bpy.context.scene["scope"]="Synthetic tissue scene, arbitrary scale and connectivity; not histology or MRI-registered."
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"tissue.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
tmp=OUT/"tissue.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(tmp),export_format="GLB",use_selection=True,export_extras=True)
with tmp.open("rb") as f:
    magic,version,size=struct.unpack("<4sII",f.read(12));n,k=struct.unpack("<II",f.read(8))
    if magic!=b"glTF" or version!=2 or size!=tmp.stat().st_size or k!=0x4e4f534a:raise RuntimeError("Invalid GLB")
    doc=json.loads(f.read(n))
nodes=[n["extras"] for n in doc["nodes"] if "tissue_kind" in n.get("extras",{})]
if len(nodes)!=len(objects) or sum("path_json" in n for n in nodes)!=len(edges):raise RuntimeError("Tissue metadata missing")
if tmp.stat().st_size>48*1024*1024:raise RuntimeError("Tissue asset exceeds 48 MiB budget")
tmp.replace(OUT/"tissue.glb")
manifest={"scope":"Synthetic teaching environment; no measured connectivity or tissue density","neurones":len(centers),"connections":len(edges),"astrocytes":20,"capillaries":5,"objects":len(objects),"visual_revision":36,"minimum_soma_separation":.72,"layout":"seeded rejection sampling with variable soma size and dendritic spines","glb_bytes":(OUT/"tissue.glb").stat().st_size}
(OUT/"tissue-manifest.json").write_text(json.dumps(manifest,indent=2))
(OUT/"BUILD-SUCCESS.txt").write_text("Validated "+str(len(objects))+" tissue components")
print(manifest,flush=True)
