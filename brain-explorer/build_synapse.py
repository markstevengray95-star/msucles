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
    "mitochondrion":(.48,.22,.20),"active_zone":(.66,.37,.23),"lipid_head":(.73,.50,.32),"lipid_tail":(.48,.32,.19),"snare":(.22,.49,.39),"calcium_sensor":(.58,.35,.55),"fusion_pore":(.83,.55,.25),"ampa":(.31,.44,.68),"gabaa":(.47,.30,.60),"cristae":(.72,.36,.26)}.items()}
def register(o,part,name):
    o.name=name;o.data.materials.append(M[part])
    for p in o.data.polygons:p.use_smooth=True
    o["synapse_part"]=part;o["structure_id"]=name
    objects.append(o);return o
def sphere(part,name,pos,scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28,location=pos)
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=scale[0];v.co.y*=scale[1];v.co.z*=scale[2]
    return register(o,part,name)
def terminal(part,name,base,sign):
    # Oblate dome with a flattened facing membrane and closed rim.
    verts=[];faces=[];sides=96
    rings=[(.98,0),(1.02,.045),(1.055,.10),(1.075,.18),(1.08,.27),(1.05,.42),(.98,.57),(.89,.70),(.78,.82),(.65,.94),(.49,1.04),(.37,1.11),(.26,1.16)]
    for r,h in rings:
        for j in range(sides):
            a=math.tau*j/sides;rr=r*(1+.021*math.sin(5*a+h)+.012*math.sin(9*a-3*h))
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
def vesicle(name,pos,r=.084):
    # Closed thin shell: inward-facing inner surface and outward outer surface.
    # Shell thickness is exaggerated for teaching; interior contents are represented
    # independently in the animation, not counted molecules.
    verts=[];faces=[];sides=32;rows=20
    for radius in (r,r*.78):
        start=len(verts)
        for i in range(rows+1):
            t=math.pi*i/rows
            for j in range(sides):
                a=math.tau*j/sides
                verts.append((radius*math.sin(t)*math.cos(a),radius*math.sin(t)*math.sin(a),radius*math.cos(t)))
        for i in range(rows):
            for j in range(sides):
                a=start+i*sides+j;b=start+i*sides+(j+1)%sides
                face=(a,a+sides,b+sides,b)
                faces.append(face if radius==r else tuple(reversed(face)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location=pos
    o=register(o,"vesicle",name);o["hollow_vesicle"]=True
    return o
for i in range(17):
    a=i*2.39996;r=.32+.40*(i%4)/3
    pos=(r*math.cos(a),r*.65*math.sin(a),.45+.17*(i%3))
    vesicle("Synaptic vesicle %02d"%i,pos,.078+.014*rng.random())
for i,x in enumerate((-.42,0,.42)):
    vesicle("Docked vesicle %d"%i,(x,0,.305),.083)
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

# Phase 21: a magnified molecular strip on the near edge of each membrane.
# Geometry is a symbolic molecular cutaway; distances and counts are not measured.
class DetailMesh:
    def __init__(self):self.verts=[];self.faces=[]
    def ball(self,p,r,n=8,m=5):
        a=len(self.verts)
        for i in range(m+1):
            t=math.pi*i/m
            for j in range(n):
                q=math.tau*j/n
                self.verts.append((p[0]+r[0]*math.sin(t)*math.cos(q),p[1]+r[1]*math.sin(t)*math.sin(q),p[2]+r[2]*math.cos(t)))
        for i in range(m):
            for j in range(n):
                k=a+i*n+j;l=a+i*n+(j+1)%n
                self.faces.append((k,k+n,l+n,l))
    def rod(self,p,q,r):
        from mathutils import Vector
        p,q=Vector(p),Vector(q);d=(q-p).normalized()
        u=d.cross(Vector((1,0,0)) if abs(d.x)<.8 else Vector((0,1,0))).normalized();v=d.cross(u);a=len(self.verts);n=8
        for c in (p,q):
            for j in range(n):
                t=math.tau*j/n;self.verts.append(tuple(c+r*(u*math.cos(t)+v*math.sin(t))))
        for j in range(n):
            k=a+j;l=a+(j+1)%n;self.faces.append((k,l,l+n,k+n))
        self.faces.extend([tuple(reversed(range(a,a+n))),tuple(range(a+n,a+2*n))])
    def finish(self,part,name,**extra):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.verts,[],self.faces);mesh.update()
        o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);register(o,part,name)
        o["molecular_detail"]=True
        for k,v in extra.items():o[k]=v
        return o

for side,z in (("Presynaptic",.22),("Postsynaptic",-.22)):
    heads=DetailMesh();tails=DetailMesh()
    for i in range(25):
        x=-.81+i*.0675
        for y in (-.49,-.42,-.35,-.28,-.21):
            for direction in (-1,1):
                hz=z+direction*.037
                heads.ball((x,y,hz),(.027,.027,.022))
                for dx in (-.008,.008):
                    tails.rod((x+dx,y,hz-direction*.012),(x+dx*.65,y+.008,z-direction*.004),.006)
    heads.finish("lipid_head",side+" phospholipid heads")
    tails.finish("lipid_tail",side+" phospholipid tails")

# Three docked sites: four symbolic helices and a paired calcium-sensing domain.
for i,x in enumerate((-.42,0,.42)):
    g=DetailMesh()
    for j in range(4):
        a=j*math.tau/4
        p=(x+.025*math.cos(a),-.048+.025*math.sin(a),.24)
        q=(x+.018*math.cos(a+.4),-.048+.018*math.sin(a+.4),.29)
        pts=[(p[0]+(q[0]-p[0])*k/12+.005*math.sin(math.tau*k/6+a),p[1]+(q[1]-p[1])*k/12+.005*math.cos(math.tau*k/6+a),p[2]+(q[2]-p[2])*k/12) for k in range(13)]
        for u,v in zip(pts,pts[1:]):g.rod(u,v,.0065)
    g.finish("snare","SNARE bundle %d"%i,site=i)
    g=DetailMesh();g.ball((x+.071,-.015,.269),(.023,.018,.022));g.ball((x+.093,-.015,.289),(.022,.018,.022))
    g.finish("calcium_sensor","Synaptotagmin domains %d"%i,site=i)
    o=ring("fusion_pore","Fusion pore %d"%i,x,0,.218,.046)
    o["molecular_detail"]=True;o["site"]=i

# Distinct symbolic oligomeric channel geometry: 4 AMPA subunits, 5 GABA-A.
# Each model replaces the generic receptor display only in molecular mode.
for i,x in enumerate((-.72,-.48,-.24,0,.24,.48,.72)):
    for kind,n in (("ampa",4),("gabaa",5)):
        g=DetailMesh()
        for j in range(n):
            a=j*math.tau/n
            g.ball((x+.052*math.cos(a),.052*math.sin(a),-.195),(.038,.038,.066),12,8)
            g.ball((x+.061*math.cos(a),.061*math.sin(a),-.145),(.033,.030,.028),12,8)
            g.rod((x+.044*math.cos(a),.044*math.sin(a),-.23),(x+.044*math.cos(a),.044*math.sin(a),-.30),.022)
        g.finish(kind,kind.upper()+" channel %d"%i,site=i)
g=DetailMesh()
for i in range(7):
    x=-.15+i*.064
    pts=[(x+.014*math.sin(j*math.pi/5),.08+.075*math.cos(j*math.pi/5),1+.061*math.sin(j*math.pi/5)) for j in range(6)]
    for a,b in zip(pts,pts[1:]):g.rod(a,b,.009)
g.finish("cristae","Mitochondrial cristae")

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
required={"lipid_head","lipid_tail","snare","calcium_sensor","fusion_pore","ampa","gabaa","cristae"}
if not required.issubset({n["synapse_part"] for n in nodes}) or sum(bool(n.get("molecular_detail")) for n in nodes)!=28:raise RuntimeError("Incomplete molecular geometry")
if sum(bool(n.get("hollow_vesicle")) for n in nodes)!=20:raise RuntimeError("Missing hollow synaptic vesicles")
if temp.stat().st_size>48*1024*1024:raise RuntimeError("Synapse model exceeds budget")
temp.replace(OUT/"synapse.glb")
(OUT/"synapse-manifest.json").write_text(json.dumps({"scope":"Illustrative, not microscopy or molecular scale","objects":len(objects),"molecular_detail":True,"visual_revision":38,"hollow_vesicles":20,"parts":sorted(set(n["synapse_part"] for n in nodes))},indent=2))
marker.write_text("Validated "+str(len(objects))+" synapse meshes.")
print(marker.read_text(),flush=True)
