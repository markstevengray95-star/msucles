"""Blender cerebral circulation teaching reconstruction; NOT registered to MRI."""
import bpy
import json
import math
import struct
from pathlib import Path
from mathutils import Vector
OUT=Path(__file__).resolve().parent/"generated"/"circulation"
OUT.mkdir(parents=True,exist_ok=True)
marker=OUT/"BUILD-SUCCESS.txt"
marker.unlink(missing_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Coordinates: x lateral, y anterior, z superior. Arbitrary schematic units.
# Anterior and posterior arterial connections are shown, not patient anatomy.
N={"base":(0,-.47,-.48),"basilar":(0,-.32,-.18),"confluence":(0,-.56,.37),
   "sinusFront":(0,.47,.55),"sinusMid":(0,-.05,.62),"sinusBack":(0,-.53,.48)}
edges=[]
def add(name,kind,points,r0,r1,flow=True,description=""):
    edges.append(dict(name=name,kind=kind,points=points,r0=r0,r1=r1,flow=flow,description=description))
def node(k):return N[k]
for side,sign in (("Left",-1),("Right",1)):
    s=sign
    N[side+"VA"]=(s*.10,-.48,-.62)
    N[side+"ICA"]=(s*.19,.08,-.52)
    N[side+"carotid"]=(s*.18,.10,-.13)
    N[side+"ACA"]=(s*.055,.25,-.08)
    N[side+"PCA"]=(s*.18,-.30,-.12)
    N[side+"MCA"]=(s*.46,.04,.02)
    N[side+"MCAend"]=(s*.69,.01,.28)
    N[side+"vein"]=(s*.56,-.03,.48)
    N[side+"transverse"]=(s*.33,-.58,.30)
    N[side+"jugular"]=(s*.35,-.48,-.55)
    add(side+" vertebral artery","artery",[node(side+"VA"),(s*.08,-.45,-.54),node("base")],.028,.023,True,"Joins the other vertebral artery to form the basilar artery.")
    add(side+" internal carotid artery","artery",[node(side+"ICA"),(s*.21,.04,-.35),(s*.17,.15,-.23),node(side+"carotid")],.039,.034,True,"Supplies the anterior cerebral circulation.")
    add(side+" anterior cerebral artery A1","artery",[node(side+"carotid"),(s*.12,.17,-.10),node(side+"ACA")],.024,.022)
    add(side+" anterior cerebral artery A2","artery",[node(side+"ACA"),(s*.055,.39,.04),(s*.065,.45,.27),(s*.07,.24,.48),(s*.08,-.14,.50)],.022,.010,True,"Supplies mainly medial frontal and parietal cortex.")
    add(side+" posterior cerebral artery P1","artery",[node("basilar"),(s*.085,-.31,-.14),node(side+"PCA")],.025,.022)
    add(side+" posterior cerebral artery P2","artery",[node(side+"PCA"),(s*.31,-.43,-.04),(s*.40,-.51,.13),(s*.32,-.55,.28)],.022,.010,True,"Supplies much of the occipital cortex and inferior temporal regions.")
    add(side+" posterior communicating artery","connection",[node(side+"carotid"),(s*.205,-.08,-.15),node(side+"PCA")],.014,.014,False,"Potential collateral pathway; direction depends on pressure differences.")
    add(side+" middle cerebral artery","artery",[node(side+"carotid"),(s*.33,.10,-.08),node(side+"MCA"),node(side+"MCAend")],.032,.018,True,"Supplies much of the lateral cerebral hemisphere.")
    for j,(y,z) in enumerate(((.32,.41),(.36,.13),(-.25,.36),(-.35,.12))):
        add(side+" MCA cortical branch "+str(j+1),"artery",[node(side+"MCAend"),(s*.72,y*.45,.28+(z-.28)*.55),(s*.67,y,z)],.012,.005,True,"Illustrative cortical arterial branch.")
    add(side+" superficial cerebral vein","vein",[node(side+"vein"),(s*.40,-.03,.55),(s*.18,-.04,.60),node("sinusMid")],.018,.026,True,"Drains superficial cortical blood toward a dural venous sinus.")
    add(side+" transverse sinus","vein",[node("confluence"),(s*.18,-.58,.35),node(side+"transverse")],.038,.035)
    add(side+" sigmoid sinus and jugular outflow","vein",[node(side+"transverse"),(s*.42,-.56,.12),(s*.41,-.44,-.13),node(side+"jugular")],.035,.028,True,"Venous blood drains toward the internal jugular vein.")
add("Basilar artery","artery",[node("base"),(0,-.40,-.35),node("basilar")],.034,.031,True,"Formed by the two vertebral arteries; supplies posterior circulation.")
add("Anterior communicating artery","connection",[node("LeftACA"),(0,.26,-.08),node("RightACA")],.014,.014,False,"Connects the anterior cerebral arteries; collateral flow can vary.")
add("Superior sagittal sinus","vein",[node("sinusFront"),node("sinusMid"),node("sinusBack"),node("confluence")],.035,.045,True,"Collects venous blood toward the confluence of sinuses.")
# Separate magnified exchange network: deliberately not spatially registered to brain.
add("Exchange arteriole","micro_artery",[(1.10,.0,-.10),(1.22,0,-.10),(1.30,0,-.10)],.026,.017,True,"Magnified arteriole delivering oxygenated blood to a capillary bed.")
add("Exchange venule","micro_vein",[(1.68,0,-.10),(1.76,0,-.10),(1.89,0,-.10)],.019,.028,True,"Magnified venule collecting blood after exchange.")
for j in range(5):
    z=-.10+(j-2)*.06
    add("Exchange capillary "+str(j+1),"capillary",[(1.30,0,-.10),(1.39,0,z),(1.57,0,z+.015),(1.68,0,-.10)],.008,.008,True,"Oxygen and glucose move toward tissue; carbon dioxide moves toward blood. Geometry and sizes are illustrative.")
def material(name,color,rough):
    m=bpy.data.materials.new(name)
    if m.node_tree is None:m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Roughness"].default_value=rough
    m.diffuse_color=(*color,1)
    return m
mats={"artery":material("Arterial wall",(.39,.062,.045),.43),
      "connection":material("Communicating artery wall",(.39,.062,.045),.43),
      "vein":material("Venous wall",(.20,.060,.060),.49),
      "capillary":material("Capillary wall",(.37,.09,.09),.48)}
mats["micro_artery"]=mats["artery"];mats["micro_vein"]=mats["vein"]
def sample(points):
    p=[Vector(v) for v in points];out=[]
    for i in range(len(p)-1):
        a=p[max(i-1,0)];b=p[i];c=p[i+1];d=p[min(i+2,len(p)-1)]
        for k in range(14):
            t=k/14
            out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    return out+[p[-1]]
def tube(edge):
    path=sample(edge["points"]); verts=[];faces=[];rings=14
    for i,p in enumerate(path):
        t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        ref=Vector((0,0,1)) if abs(t.z)<.9 else Vector((0,1,0))
        # Transport previous normal to avoid abrupt ring rotation.
        if i:
            u=prev-t*prev.dot(t)
            if u.length<1e-6:u=t.cross(ref)
            u.normalize()
        else:u=t.cross(ref).normalized()
        prev=u.copy();v=t.cross(u).normalized()
        r=edge["r0"]+(edge["r1"]-edge["r0"])*i/(len(path)-1)
        for j in range(rings):
            a=2*math.pi*j/rings
            verts.append(tuple(p+r*(math.cos(a)*u+math.sin(a)*v)))
        if i:
            for j in range(rings):
                a=(i-1)*rings+j;b=(i-1)*rings+(j+1)%rings
                faces.append((a,b,b+rings,a+rings))
    # Open-ended tubes, not capped arteries, for the teaching flow overlay.
    mesh=bpy.data.meshes.new(edge["name"]);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(edge["name"],mesh);bpy.context.collection.objects.link(obj)
    mesh.materials.append(mats[edge["kind"]])
    for f in mesh.polygons:f.use_smooth=True
    obj["structure_id"]=edge["name"];obj["source_label"]=edge["name"];obj["anatomy_group"]="circulation"
    # glTF uses Y-up: Blender (x,y,z) becomes (x,z,-y).
    obj["flow_path_json"]=json.dumps([[p.x,p.z,-p.y] for p in path])
    obj["vessel_kind"]=edge["kind"];obj["flow_enabled"]=edge["flow"]
    obj["description"]=edge["description"] or "Simplified anatomical pathway."
    obj["rbc_radius"]=min(edge["r0"],edge["r1"])*.55
    return obj
objects=[tube(e) for e in edges]
bpy.context.scene["scope"]="Illustrative teaching reconstruction, not MRI-registered. No measured flow rates."
# Phase 13: add packed procedural surface detail, preserving anatomical geometry.
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tissue_finish import apply_finish
apply_finish(objects,lambda o:"vascular",10.0)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"circulation.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
temp=OUT/"circulation.tmp.glb"
bpy.ops.export_scene.gltf(filepath=str(temp),export_format="GLB",use_selection=True,export_extras=True)
with temp.open("rb") as f:
    magic,version,size=struct.unpack("<4sII",f.read(12))
    n,kind=struct.unpack("<II",f.read(8))
    if magic!=b"glTF" or version!=2 or size!=temp.stat().st_size or kind!=0x4E4F534A:raise RuntimeError("Bad GLB")
    doc=json.loads(f.read(n).decode("utf-8"))
nodes=[n for n in doc.get("nodes",[]) if "flow_path_json" in n.get("extras",{})]
if len(nodes)!=len(objects):raise RuntimeError("Flow paths missing from export")
temp.replace(OUT/"circulation.glb")
(OUT/"circulation-manifest.json").write_text(json.dumps({"scope":"schematic; not MRI registered; not a haemodynamic model","vessels":edges},indent=2),encoding="utf-8")
marker.write_text("Exported "+str(len(objects))+" named vessel meshes with flow paths.",encoding="utf-8")
print(marker.read_text(),flush=True)
