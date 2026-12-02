"""Stage selected completed Blender GLBs for GitHub Desktop and Vercel.

This does not run Blender, push commits, publish source .blend files, or alter
the live animation rigs. Only self-contained GLB files from known build kinds
are accepted. Existing published models are retained unless a new valid build
of that kind is selected.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import struct
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
MODELS = {
    "avian": "avian_blender_assets.glb",
    "human": "human_blender_assets.glb",
    "heart": "heart_lab_assets.glb",
    "muscles": "human_muscle_atlas.glb",
    "skeleton": "human_skeleton_atlas.glb",
    "respiratory": "human_respiratory_atlas.glb",
    "digestive": "human_digestive_atlas.glb",
    "nervous": "human_neural_atlas.glb",
    "kidneys": "human_renal_atlas.glb",
    **{"joint_" + k: "human_joint_atlas.glb" for k in ("elbow", "knee", "shoulder", "hip")},
}
MAX_BYTES = 25 * 1024 * 1024

def validate_glb(path):
    """Require a complete GLB 2.0 with internal buffers and images."""
    path = Path(path)
    size = path.stat().st_size
    if not 24 <= size <= MAX_BYTES:
        raise ValueError("GLB size outside 24 bytes–25 MiB")
    with path.open("rb") as f:
        magic, version, length = struct.unpack("<4sII", f.read(12))
        if (magic, version, length) != (b"glTF", 2, size):
            raise ValueError("Invalid GLB header")
        chunks = []
        while f.tell() < size:
            header = f.read(8)
            if len(header) != 8:
                raise ValueError("Truncated GLB chunk")
            n, kind = struct.unpack("<II", header)
            if n % 4 or f.tell() + n > size:
                raise ValueError("Invalid GLB chunk size")
            chunks.append((kind, f.read(n)))
    if len(chunks) != 2 or chunks[0][0] != 0x4E4F534A or chunks[1][0] != 0x004E4942:
        raise ValueError("Expected JSON and embedded binary chunks")
    doc = json.loads(chunks[0][1].decode("utf-8"))
    if doc.get("asset", {}).get("version") != "2.0" or not doc.get("meshes"):
        raise ValueError("No valid meshes")
    if doc.get("extensionsRequired"):
        raise ValueError("Required extensions are not supported by the gallery")
    buffers = doc.get("buffers", [])
    if len(buffers) != 1 or "uri" in buffers[0] or not 0 < buffers[0].get("byteLength", 0) <= len(chunks[1][1]):
        raise ValueError("External or invalid buffer")
    if any("uri" in image or "bufferView" not in image for image in doc.get("images", [])):
        raise ValueError("Only embedded images are accepted")
    return size

def find_latest(root, kind):
    parent = root / "blender_builds" / kind
    if not parent.is_dir():
        return None
    stem = Path(MODELS[kind]).stem
    blend = {"avian": "avian_anatomy_assets.blend", "human": "human_anatomy_assets.blend", "heart": "heart_lab_assets.blend"}.get(kind, stem + ".blend")
    for folder in sorted(parent.iterdir(), key=lambda p: p.name, reverse=True):
        if not folder.is_dir() or folder.is_symlink():
            continue
        path = folder / MODELS[kind]
        native = folder / blend
        if path.is_file() and not path.is_symlink() and native.is_file() and native.stat().st_size:
            try:
                validate_glb(path)
                return path
            except (ValueError, OSError):
                continue
    return None

def stage(root, kinds):
    root = Path(root).resolve()
    out = root / "published_models"
    if out.is_symlink():
        raise ValueError("Published directory cannot be a symlink")
    out.mkdir(exist_ok=True)
    report = []
    for kind in kinds:
        source = find_latest(root, kind)
        if source is None:
            report.append((kind, "No completed valid local build; existing public model unchanged"))
            continue
        target = out / (kind + ".glb")
        if target.is_symlink():
            raise ValueError("Refusing symlink target")
        if target.exists() and hashlib.sha256(target.read_bytes()).digest() == hashlib.sha256(source.read_bytes()).digest():
            report.append((kind, "Already staged"))
            continue
        with tempfile.NamedTemporaryFile(dir=out, suffix=".tmp", delete=False) as f:
            tmp = Path(f.name)
        try:
            shutil.copyfile(source, tmp)
            validate_glb(tmp)
            os.replace(tmp, target)
        finally:
            tmp.unlink(missing_ok=True)
        report.append((kind, "Staged " + target.relative_to(root).as_posix()))
    return report

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--kind", choices=list(MODELS), action="append")
    parser.add_argument("--yes", action="store_true", help="Stage without interactive confirmation")
    # Blender supplies its own command-line flags before the -- separator.
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    kinds = args.kind or list(MODELS)
    print("Only completed GLB model exports will be staged, NOT Blender source, logs or JSON atlases.")
    if not args.yes and input("Stage selected models for public hosting? [y/N] ").strip().lower() != "y":
        raise SystemExit("Nothing changed.")
    for kind, message in stage(ROOT, kinds):
        print(kind + ": " + message)
    print("Review published_models in GitHub Desktop, commit and push. Vercel must deploy that commit.")
