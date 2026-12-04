"""SPL/PNL atlas conversion: pinned source VTK meshes in one independent RAS frame.
No invented anatomical geometry, no alignment to other atlases, no clinical use.
"""
import hashlib, json, re, struct, urllib.request, urllib.parse, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import xml.etree.ElementTree as ET
import numpy as np
import vtk
from vtk.util.numpy_support import vtk_to_numpy

ROOT=Path(__file__).resolve().parent
OUT=ROOT/"web-assets"/"deep-atlas"
CACHE=ROOT/"generated"/"spl-cache"
OUT.mkdir(parents=True,exist_ok=True); CACHE.mkdir(parents=True,exist_ok=True)
PIN="bec24db25aad5f7600e2df3becfb1f883e61ff56"
BASE="https://raw.githubusercontent.com/mhalle/spl-brain-atlas/"+PIN+"/"
LICENSE="https://www.openanatomy.org/atlas-pages/slicer-license.html"
CREDIT="SPL/PNL Brain Atlas, Surgical Planning Laboratory and Psychiatry Neuroimaging Laboratory, Brigham and Women's Hospital, collaborators and NIH/NAC support. Source: https://github.com/mhalle/spl-brain-atlas"
def download(url,cap):
    for i in range(3):
        try:
            with urllib.request.urlopen(url,timeout=60) as r: b=r.read(cap+1)
            if not 0<len(b)<=cap:raise RuntimeError("Source size outside limits")
            return b
        except Exception:
            if i==2:raise
            time.sleep(i+1)
mrml=download(BASE+"slicer/brain-atlas.mrml",32*1024*1024)
root=ET.fromstring(mrml)
storage={e.get("id"):e.get("fileName","") for e in root.findall("ModelStorage")}
items={}
for model in root.findall("Model"):
    file=storage.get(model.get("storageNodeRef"),"")
    m=re.fullmatch(r"models/Model_(\d+)_(.+)\.vtk",file)
    if not m:continue
    id=int(m[1])
    # Exclude all head/neck muscles; retain explicitly labelled brain anatomy.
    if id>=4000:continue
    if model.get("transformNodeRef") or re.search(r"(?:^|;)transform:",model.get("references","")):
        raise RuntimeError("Unresolved model transform: "+file)
    items[id]=(file,m[2])
required={35,40,61,72,3008,3011,3012,85,215,371,373,375,377,*range(380,390),*range(500,526)}
if not required.issubset(items):raise RuntimeError("Missing expected source IDs: "+str(sorted(required-set(items))))
def get(item):
    id,(file,label)=item
    p=CACHE/Path(file).name
    raw=download(BASE+"slicer/"+urllib.parse.quote(file,safe="/"),32*1024*1024)
    if not raw.startswith(b"# vtk DataFile"):raise RuntimeError("Unexpected VTK source: "+file)
    p.write_bytes(raw)
    return id,p,hashlib.sha256(raw).hexdigest()
with ThreadPoolExecutor(max_workers=5) as pool: downloads=dict((i,(p,h)) for i,p,h in pool.map(get,sorted(items.items())))
def classification(id,label):
    l=label.lower()
    if 300<=id<=367:return "cerebellar lobules"
    if id in (371,373,375,377):return "cerebellar nuclei"
    if 380<=id<=389 or "mammillary_body" in l:return "hypothalamus"
    if id in (3011,3012,3008,72):return "endocrine glands"
    if id in (35,40,61,66,71,79,84) or "colliculus" in l:return "brainstem"
    if 500<=id<=525 or "thalamic_nucleus" in l:return "thalamic nuclei"
    if "optic_nerve" in l or "optic_chiasm" in l or "optic_tract" in l:return "optic pathway"
    if "ventricle" in l or "aqueduct" in l:return "ventricles"
    if "white_matter" in l or "fornix" in l or "commissure" in l or "callosum" in l or "tract" in l:return "white matter"
    if 1000<=id<3000:return "cortex"
    return "deep"
colors={"cortex":[.61,.37,.31],"cerebellar lobules":[.66,.32,.24],"cerebellar nuclei":[.78,.53,.31],"hypothalamus":[.55,.39,.72],"endocrine glands":[.79,.41,.52],"brainstem":[.68,.5,.31],"thalamic nuclei":[.5,.43,.74],"optic pathway":[.86,.76,.42],"ventricles":[.15,.48,.68],"white matter":[.82,.74,.55],"deep":[.65,.43,.4]}
doc={"asset":{"version":"2.0","generator":"Anatomy Lab SPL VTK surface conversion","copyright":CREDIT+"; 3D Slicer License Part B; adapted for web; see accompanying licence"},"scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"materials":[],"accessors":[],"bufferViews":[],"buffers":[]}
blob=bytearray(); report=[]
def accessor(a,target,component,kind):
    a=np.ascontiguousarray(a);start=len(blob);blob.extend(a.tobytes());blob.extend(b"\0"*((-len(blob))%4))
    doc["bufferViews"].append({"buffer":0,"byteOffset":start,"byteLength":a.nbytes,"target":target})
    ac={"bufferView":len(doc["bufferViews"])-1,"componentType":component,"count":len(a),"type":kind}
    if kind=="VEC3":ac.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    doc["accessors"].append(ac);return len(doc["accessors"])-1
for id,(file,label) in sorted(items.items()):
    p,sha=downloads[id];reader=vtk.vtkPolyDataReader();reader.SetFileName(str(p));reader.Update()
    tri=vtk.vtkTriangleFilter();tri.SetInputConnection(reader.GetOutputPort());tri.PassLinesOff();tri.PassVertsOff();tri.Update()
    source=tri.GetOutput();n=source.GetNumberOfPolys()
    if n<4:raise RuntimeError("No valid source triangles: "+file)
    # Keep small structures intact, reduce larger surfaces consistently.
    budget=7000 if 1000<=id<3000 or id in (2,41) else 4500
    dec=vtk.vtkDecimatePro();dec.SetInputData(source);dec.SetTargetReduction(max(0,1-budget/n));dec.PreserveTopologyOn();dec.SplittingOff();dec.BoundaryVertexDeletionOff();dec.Update()
    mesh=dec.GetOutput() if n>budget else source
    if mesh.GetNumberOfPolys()>budget*2:raise RuntimeError("Topology-preserving budget exceeded: "+file)
    normals=vtk.vtkPolyDataNormals();normals.SetInputData(mesh);normals.ComputePointNormalsOn();normals.ComputeCellNormalsOff();normals.SplittingOff();normals.ConsistencyOn();normals.Update()
    mesh=normals.GetOutput();ras=vtk_to_numpy(mesh.GetPoints().GetData()).astype(np.float64)
    if not np.isfinite(ras).all() or np.abs(ras).max()>500:raise RuntimeError("Invalid source coordinates: "+file)
    cells=vtk_to_numpy(mesh.GetPolys().GetData()).reshape(-1,4)
    if not (cells[:,0]==3).all():raise RuntimeError("Non-triangular surface")
    faces=np.asarray(cells[:,1:],dtype="<u4")
    if len(faces)<4 or faces.max()>=len(ras):raise RuntimeError("Invalid indices")
    pos=np.asarray(ras[:,[0,2,1]]*[1,1,-1],dtype="<f4")
    ns=vtk_to_numpy(mesh.GetPointData().GetNormals());ns=np.asarray(ns[:,[0,2,1]]*[1,1,-1],dtype="<f4")
    group=classification(id,label);material=len(doc["materials"])
    doc["materials"].append({"name":group,"pbrMetallicRoughness":{"baseColorFactor":colors[group]+[1],"metallicFactor":0,"roughnessFactor":.43},"doubleSided":True})
    a=accessor(pos,34962,5126,"VEC3");b=accessor(ns,34962,5126,"VEC3");c=accessor(faces.reshape(-1),34963,5125,"SCALAR")
    doc["meshes"].append({"name":label,"primitives":[{"attributes":{"POSITION":a,"NORMAL":b},"indices":c,"material":material}]})
    node=len(doc["nodes"]);doc["nodes"].append({"name":label,"mesh":node,"extras":{"structure_id":"spl-"+str(id),"source_label":label,"anatomy_group":group,"source_id":id,"source_frame":"SPL-PNL-native-RAS-mm"}});doc["scenes"][0]["nodes"].append(node)
    report.append({"source_id":id,"source":file,"source_label":label,"group":group,"source_sha256":sha,"source_triangles":n,"triangles":len(faces),"center_ras_mm":ras.mean(axis=0).tolist()})
    print(id,label,len(faces),flush=True)
centers={r["source_id"]:r["center_ras_mm"] for r in report}
if not centers[17][0]<centers[53][0]:raise RuntimeError("Left/right RAS check failed")
if len(report)<150 or len(blob)>80*1024*1024:raise RuntimeError("Atlas coverage or size budget failure")
doc["buffers"]=[{"byteLength":len(blob)}];j=json.dumps(doc,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
binary=struct.pack("<4sII",b"glTF",2,12+8+len(j)+8+len(blob))+struct.pack("<II",len(j),0x4e4f534a)+j+struct.pack("<II",len(blob),0x004e4942)+blob
(OUT/"deep-atlas.glb").write_bytes(binary)
(OUT/"deep-atlas-manifest.json").write_text(json.dumps({"source":BASE,"source_commit":PIN,"mrml_sha256":hashlib.sha256(mrml).hexdigest(),"license":"3D Slicer License Part B","license_url":LICENSE,"frame":"Independent SPL/PNL native RAS mm; GLB (R,S,-A)","registration":"Not registered to any other atlas","scope":"Source VTK surfaces, triangulated and topology-preserving web simplification. Partial midbrain, hypothalamic subdivisions not individual nuclei, optic pathway only among cranial nerves.","structures":report,"glb_bytes":len(binary)},indent=2))
lic=download(LICENSE,1024*1024)
if b"DOWNLOADING AGREEMENT" not in lic.upper() and b"Downloading Agreement" not in lic:raise RuntimeError("Slicer licence content missing")
(OUT/"SLICER-LICENSE.html").write_bytes(lic)
(OUT/"ATTRIBUTION.txt").write_text('All or portions of this licensed product (such portions are the "Software") have been obtained under license from The Brigham and Women’s Hospital, Inc. and are subject to the following terms and conditions:\nSee the full accompanying SLICER-LICENSE.html (Part B applies).\n'+CREDIT+'\nSource commit '+PIN+'\nModified version: triangulation, topology-preserving decimation, RAS-to-glTF rotation, display materials. No diagnostic or clinical use.\n')
print("Exported",len(report),"source-labelled structures",len(binary),"bytes")
