"""Explicit atlas build, with a fresh success marker only after validation."""
import os
import runpy
import json
import struct
import traceback
from pathlib import Path
os.environ["BRAIN_ATLAS"] = "1"
root = Path(__file__).resolve().parent
out = root / "generated" / "atlas"
out.mkdir(parents=True, exist_ok=True)
marker = out / "BUILD-SUCCESS.txt"
marker.unlink(missing_ok=True)
print("ATLAS FIX V2: output directory =", out, flush=True)
try:
    runpy.run_path(str(root / "build_brain.py"), run_name="__main__")
    manifest = json.loads((out / "brain-manifest.json").read_text(encoding="utf-8"))
    if manifest.get("atlas") != "Desikan-Killiany":
        raise RuntimeError("Wrong atlas manifest")
    region_count = sum(x["id"].startswith("atlas_") for x in manifest["structures"])
    if region_count < 50:
        raise RuntimeError("Missing cortical atlas regions: " + str(region_count))
    for name in ("brain.blend", "brain.glb", "ATTRIBUTION.txt"):
        if not (out / name).is_file():
            raise RuntimeError("Missing required output: " + name)
    glb = out / "brain.glb"
    with glb.open("rb") as f:
        magic, version, size = struct.unpack("<4sII", f.read(12))
    if magic != b"glTF" or version != 2 or size != glb.stat().st_size:
        raise RuntimeError("Invalid exported GLB")
    report = f"Atlas regions: {region_count}\nGLB bytes: {size}\nOutput: {out}\n"
    marker.write_text(report, encoding="utf-8")
    print(report, flush=True)
except Exception:
    traceback.print_exc()
    raise
