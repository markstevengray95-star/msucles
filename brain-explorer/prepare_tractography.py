"""Phase 34: data-derived tract-volume surfaces in native ICBM 2009a RAS mm.
No streamline reconstruction, no mapping to the separate brain atlas.
"""
import io, json, hashlib, struct, zipfile, urllib.request, gzip, re
from pathlib import Path
import numpy as np
import nibabel as nib
from skimage.measure import marching_cubes
ROOT=Path(__file__).resolve().parent
OUT=ROOT/"web-assets"/"tractography"
OUT.mkdir(parents=True,exist_ok=True)
URL="https://github.com/data-others/atlas/releases/download/hcp1065/hcp1065_avg_tracts_nifti.zip"
CREDIT="Yeh FC. Population-based tract-to-region connectome of the human brain and its hierarchical topology. Nature Communications 13, 4933 (2022). https://doi.org/10.1038/s41467-022-32595-4"
ACK="Data were provided in part by the Human Connectome Project, WU-Minn Consortium (Principal Investigators: David Van Essen and Kamil Ugurbil; 1U54MH091657) funded by the 16 NIH Institutes and Centers that support the NIH Blueprint for Neuroscience Research; and by the McDonnell Center for Systems Neuroscience at Washington University."
TERMS="https://www.humanconnectome.org/study/hcp-young-adult/document/wu-minn-hcp-consortium-open-access-data-use-terms"
with urllib.request.urlopen(URL,timeout=90) as r: raw=r.read(32*1024*1024+1)
if not 0<len(raw)<=32*1024*1024:raise RuntimeError("Unexpected archive size")
doc={"asset":{"version":"2.0","generator":"Anatomy Lab HCP volume surface exporter","copyright":CREDIT+"; CC BY-SA 4.0; "+ACK},"scenes":[{"nodes":[]}],"scene":0,"nodes":[],"meshes":[],"materials":[],"accessors":[],"bufferViews":[],"buffers":[]}
blob=bytearray(); report=[]
def accessor(a,target,component,kind):
    a=np.ascontiguousarray(a);idx=len(doc["bufferViews"]);start=len(blob);blob.extend(a.tobytes());blob.extend(b"\0"*((-len(blob))%4))
    doc["bufferViews"].append({"buffer":0,"byteOffset":start,"byteLength":a.nbytes,"target":target})
    ac={"bufferView":idx,"componentType":component,"count":len(a),"type":kind}
    if target==34962 and kind=="VEC3":ac.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    doc["accessors"].append(ac);return len(doc["accessors"])-1
def name_group(name):
    key=re.sub("[^a-z]","",name.lower())
    if any(x in key for x in ("corpuscallosum","callos","forceps","commissur")):return "commissural"
    if any(x in key for x in ("corticospinal","corticopont","corticobulbar","thalamic","corticostriat","radiation","lemniscus","reticulospinal")):return "projection"
    if any(x in key for x in ("arcuate","fasciculus","cingulum","uncinate","aslant")):return "association"
    if "cerebell" in key or "peduncle" in key:return "cerebellar"
    return "other source bundles"
colors={"commissural":[.85,.68,.27],"projection":[.32,.67,.88],"association":[.60,.40,.82],"cerebellar":[.35,.75,.50],"other source bundles":[.72,.57,.43]}
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    members=[x for x in z.infolist() if not x.is_dir() and not x.filename.startswith("__MACOSX") and x.filename.endswith((".nii",".nii.gz"))]
    if not 4<=len(members)<=150:raise RuntimeError("Unexpected number of source masks")
    for item in sorted(members,key=lambda x:x.filename):
        if item.file_size>32*1024*1024:raise RuntimeError("Unexpected mask size")
        data=z.read(item)
        if item.filename.endswith(".gz"):
            with gzip.GzipFile(fileobj=io.BytesIO(data)) as f:data=f.read(96*1024*1024+1)
        if len(data)>96*1024*1024:raise RuntimeError("Unpacked mask exceeds budget")
        im=nib.Nifti1Image.from_bytes(data);vol=np.asanyarray(im.dataobj)
        if vol.ndim!=3 or not np.isfinite(im.affine).all() or not np.isfinite(vol).all():raise RuntimeError("Invalid 3D mask: "+item.filename)
        mask=vol>0
        if np.count_nonzero(mask)<8:continue
        coords=np.where(mask);lo=np.array([int(x.min()) for x in coords]);hi=np.array([int(x.max())+1 for x in coords])
        crop=np.pad(mask[tuple(slice(a,b) for a,b in zip(lo,hi))],1)
        v=f=None
        for step in (1,2,3,4,5,6,8,10,12,16,20,24,32):
            try:v,f,_,_=marching_cubes(crop.astype(np.float32),level=.5,step_size=step,allow_degenerate=False)
            except ValueError:continue
            if len(f)<=18000:break
        if f is None or len(f)>18000:raise RuntimeError("Mesh budget exceeded: "+item.filename)
        # Retain exact source affine and a single RAS -> glTF rotation.
        ras=nib.affines.apply_affine(im.affine,v+lo-1)
        if np.abs(ras).max()>250:raise RuntimeError("Unexpected RAS bounds")
        p=np.asarray(ras[:,[0,2,1]]*[1,1,-1],dtype="<f4")
        faces=np.asarray(f,dtype="<u4")
        q=p[faces];signed=np.sum(np.einsum("ij,ij->i",q[:,0],np.cross(q[:,1],q[:,2])))
        if signed<0:faces=faces[:,[0,2,1]].copy()
        q=p[faces];fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);norm=np.zeros_like(p)
        for j in range(3):np.add.at(norm,faces[:,j],fn)
        norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-8)
        label=Path(item.filename).name.removesuffix(".gz").removesuffix(".nii")
        group=next((g for g in ('commissural','projection','association','cerebellar') if g in Path(item.filename).parts),name_group(label));material=len(doc["materials"]);doc["materials"].append({"name":group,"pbrMetallicRoughness":{"baseColorFactor":colors[group]+[1],"metallicFactor":0,"roughnessFactor":.48},"doubleSided":True})
        pos=accessor(p,34962,5126,"VEC3");normal=accessor(norm.astype("<f4"),34962,5126,"VEC3");idx=accessor(faces.reshape(-1),34963,5125,"SCALAR")
        mi=len(doc["meshes"]);doc["meshes"].append({"name":label,"primitives":[{"attributes":{"POSITION":pos,"NORMAL":normal},"indices":idx,"material":material}]})
        ni=len(doc["nodes"]);doc["nodes"].append({"name":label,"mesh":mi,"extras":{"structure_id":"hcp1065-"+str(ni),"source_label":label,"tract_group":group,"source_frame":"ICBM152-2009a-RAS-mm"}});doc["scenes"][0]["nodes"].append(ni)
        print(label, len(f), 'triangles; sample stride',step,flush=True)
        report.append({"source":item.filename,"label":label,"group":group,"shape":list(im.shape),"affine_ras_mm":im.affine.tolist(),"triangles":len(f),"step":step})
if len(report)<4 or len(blob)>70*1024*1024:raise RuntimeError("Invalid derived tract catalogue")
doc["buffers"]=[{"byteLength":len(blob)}]
j=json.dumps(doc,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
binary=struct.pack("<4sII",b"glTF",2,12+8+len(j)+8+len(blob))+struct.pack("<II",len(j),0x4e4f534a)+j+struct.pack("<II",len(blob),0x004e4942)+blob
(OUT/"tractography.glb").write_bytes(binary)
(OUT/"tractography-manifest.json").write_text(json.dumps({"dataset":"HCP1065 average tract volumes","source":URL,"source_sha256":hashlib.sha256(raw).hexdigest(),"frame":"ICBM152 2009a RAS mm; glTF (R,S,-A)","registration":"independent; not registered to current cortical atlas or MNI2009c MRI","scope":"Derived positive-mask isosurfaces, not individual fibres or probability quantification","license":"CC BY-SA 4.0","credit":CREDIT,"hcp_acknowledgment":ACK,"hcp_terms":TERMS,"bundles":report,"glb_bytes":len(binary)},indent=2))
(OUT/"ATTRIBUTION.txt").write_text(CREDIT+"\nCC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/\n"+ACK+"\nHCP data use terms apply: "+TERMS+"\nSource "+URL+"\nChanges: positive-mask isosurfaces, sampling for web, RAS to glTF rotation and illustrative colours.\n")
print("Exported",len(report),"source tract-volume meshes",len(binary),"bytes")
