#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ci-logs web-assets
blender --version
build() {
  local module="$1" source_dir="$2"; shift 2
  local dest="web-assets/$module"
  local digest
  digest="$(sha256sum "$@" | sha256sum | cut -d' ' -f1)"
  if [[ -f "$dest/.source-sha" && "$(cat "$dest/.source-sha")" == "$digest" ]]; then
    if [[ "$module" == atlas && -s "$dest/brain.glb" && -s "$dest/brain-realistic.glb" ]] || [[ "$module" != atlas && -s "$dest/$module.glb" ]]; then
      echo "$module is up to date"; return
    fi
  fi
  if [[ "$module" == atlas ]]; then
    blender --background --factory-startup --python-exit-code 1 --python build_atlas.py 2>&1 | tee ci-logs/atlas.log
    BRAIN_ATLAS=1 blender --background --factory-startup --python-exit-code 1 --python upgrade_brain_materials.py 2>&1 | tee ci-logs/atlas-materials.log
  else
    blender --background --factory-startup --python-exit-code 1 --python "$1" 2>&1 | tee "ci-logs/$module.log"
  fi
  python3 - "$source_dir" "$dest" "$module" <<'PY'
import pathlib,sys,struct,json,shutil
src,dest=map(pathlib.Path,sys.argv[1:3]);module=sys.argv[3]
names=["brain.glb","brain-realistic.glb"] if module=="atlas" else [module+".glb"]
for name in names:
    p=src/name
    with p.open("rb") as f:
        magic,version,size=struct.unpack("<4sII",f.read(12))
        n,kind=struct.unpack("<II",f.read(8))
        assert magic==b"glTF" and version==2 and size==p.stat().st_size and size<90*1024*1024 and kind==0x4e4f534a, name
        doc=json.loads(f.read(n))
        assert doc.get("meshes"),name
        if module!="detailed-atlas" and (module!="atlas" or name=="brain-realistic.glb"):
            materials=doc.get("materials",[])
            normals=[m["normalTexture"] for m in materials if "normalTexture" in m]
            assert normals and (module=="atlas" or len(normals)==len(materials)), "Phase 13 normal textures missing: "+name
            assert all("bufferView" in im and "uri" not in im for im in doc.get("images",[])), "Unpacked image: "+name
            assert all("TEXCOORD_0" in p["attributes"] for mesh in doc["meshes"] for p in mesh["primitives"] if "normalTexture" in materials[p.get("material",0)]), "Missing texture coordinates: "+name
            print("Phase 13:",len(normals),"normal-mapped materials")
    print(name,size,"validated")
dest.mkdir(parents=True,exist_ok=True)
for name in names:shutil.copy2(src/name,dest/name)
for p in src.glob("*.json"):shutil.copy2(p,dest/p.name)
if (src/"ATTRIBUTION.txt").exists():shutil.copy2(src/"ATTRIBUTION.txt",dest/"ATTRIBUTION.txt")
PY
  printf '%s\n' "$digest" > "$dest/.source-sha"
}
build neurons generated/neurons build_neurons.py tissue_finish.py
build circulation generated/circulation build_circulation.py tissue_finish.py
build atlas generated/atlas build_atlas.py build_brain.py upgrade_brain_materials.py tissue_finish.py

build synapse generated/synapse build_synapse.py tissue_finish.py

build pathways generated/pathways build_pathways.py tissue_finish.py

build tissue generated/tissue build_tissue.py tissue_finish.py

build neurovascular generated/neurovascular build_neurovascular.py tissue_finish.py

build detailed-atlas generated/detailed-atlas build_detailed_atlas.py
