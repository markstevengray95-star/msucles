"""Prepare a browser-sized, orientation-checked public MRI template volume.
No patient uploads or clinical interpretation. This is a population average.
"""
import hashlib,json,urllib.request
from pathlib import Path
import nibabel as nib
import numpy as np
ROOT=Path(__file__).resolve().parent
OUT=ROOT/"web-assets"/"mri"
CACHE=ROOT/".cache"/"mri"
OUT.mkdir(parents=True,exist_ok=True)
CACHE.mkdir(parents=True,exist_ok=True)
BASE="https://templateflow.s3.amazonaws.com/tpl-MNI152NLin2009cAsym/"
FILENAME="tpl-MNI152NLin2009cAsym_res-02_T1w.nii.gz"
LICENSE_URL="https://raw.githubusercontent.com/templateflow/tpl-MNI152NLin2009cAsym/master/LICENSE"
def download(url,limit):
    with urllib.request.urlopen(url,timeout=90) as r:
        data=r.read(limit+1)
    if len(data)>limit or not data:raise RuntimeError("Invalid download size: "+url)
    return data
source=download(BASE+FILENAME,25*1024*1024)
license_text=download(LICENSE_URL,10000).decode("utf-8")
if "Louis Collins" not in license_text or "for any purpose" not in license_text or "copyright notice" not in license_text:
    raise RuntimeError("Unexpected dataset licence; review before redistribution")
path=CACHE/FILENAME
path.write_bytes(source)
img=nib.as_closest_canonical(nib.load(str(path)))
if len(img.shape)!=3 or any(n<50 or n>200 for n in img.shape):raise RuntimeError("Unexpected MRI shape")
if nib.aff2axcodes(img.affine)!=("R","A","S"):raise RuntimeError("Expected canonical RAS")
aff=np.asarray(img.affine)
spacing=np.diag(aff)[:3]
if not np.allclose(aff[:3,:3],np.diag(spacing),atol=1e-4) or not np.allclose(spacing,2,atol=.01):
    raise RuntimeError("Unexpected orientation or spacing; resampling required")
data=img.get_fdata(dtype=np.float32)
if not np.isfinite(data).all():raise RuntimeError("Nonfinite voxels")
positive=data[data>0]
if positive.size<10000:raise RuntimeError("Empty template")
p99=float(np.percentile(positive,99.5))
if p99<=0:raise RuntimeError("Invalid intensity range")
q=np.rint(np.clip(data/p99,0,1)*255).astype(np.uint8)
# x fastest, then y then z. No interpolation or spatial registration.
raw=q.tobytes(order="F")
if len(raw)!=int(np.prod(img.shape)) or len(set(raw))<100:raise RuntimeError("Bad quantisation")
(OUT/"volume.u8").write_bytes(raw)
(OUT/"LICENSE.txt").write_text(license_text,encoding="utf-8")
manifest={"schema":1,"dataset":"ICBM 152 Nonlinear Asymmetric 2009c, T1w 2 mm","templateflow_id":"MNI152NLin2009cAsym","source":BASE+FILENAME,"source_sha256":hashlib.sha256(source).hexdigest(),"volume_sha256":hashlib.sha256(raw).hexdigest(),"shape":list(img.shape),"spacing_mm":spacing.tolist(),"origin_ras_mm":aff[:3,3].tolist(),"orientation":"RAS","layout":"x-fastest","encoding":"uint8","display_scaling":"positive voxel 99.5th percentile mapped to 255; clipped and rounded","scope":"Population-average T1-weighted MRI, not an individual patient; independent of the Blender atlas registration.","license":"LICENSE.txt","references":["Fonov et al. 2011, doi:10.1016/j.neuroimage.2010.07.033","Fonov et al. 2009, doi:10.1016/S1053-8119(09)70884-5","TemplateFlow, doi:10.1038/s41592-022-01681-2"]}
(OUT/"mri-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
print(json.dumps(manifest,indent=2))
