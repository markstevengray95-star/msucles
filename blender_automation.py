"""Local-only Blender build queue. No third-party Python packages required."""
from pathlib import Path
import json
import os
import queue
import shutil
import subprocess
import threading
import time
import uuid
from joint_atlas_generator import generate_joint

# Only repository-owned scripts and fixed filenames may be executed or written.
ATLAS = {
    "muscles": ("build_muscles_in_blender.py", "human_muscle_atlas"),
    "skeleton": ("build_skeleton_in_blender.py", "human_skeleton_atlas"),
    "respiratory": ("build_respiratory_in_blender.py", "human_respiratory_atlas"),
    "digestive": ("build_digestive_in_blender.py", "human_digestive_atlas"),
    "nervous": ("build_nervous_in_blender.py", "human_neural_atlas"),
    "kidneys": ("build_kidneys_in_blender.py", "human_renal_atlas"),
}
for _joint in ("elbow", "knee", "shoulder", "hip"):
    ATLAS["joint_" + _joint] = ("build_joints_in_blender.py", "human_joint_atlas")
BASE = {
    "avian": ("build_in_blender.py", ("generate_assets.py", "avian_anatomy_studio.template.html", "human_mesh_assets.json"), ("avian_anatomy_assets.blend", "avian_blender_assets.glb", "mesh_assets.json")),
    "human": ("build_human_in_blender.py", ("human_mesh_assets.json",), ("human_anatomy_assets.blend", "human_blender_assets.glb")),
    "heart": ("build_heart_in_blender.py", (), ("heart_lab_assets.blend", "heart_lab_assets.glb", "heart_lab_meshes.json")),
}
MAX_BYTES = 96 * 1024 * 1024

def find_blender():
    override = os.environ.get("ANATOMY_BLENDER_EXE")
    if override and Path(override).is_file():
        return str(Path(override).resolve())
    found = shutil.which("blender") or shutil.which("blender.exe")
    if found:
        return found
    for env in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
        base = Path(os.environ.get(env, "")) / "Blender Foundation"
        if os.environ.get(env) and base.is_dir():
            matches = sorted(base.glob("Blender*/blender.exe"), reverse=True)
            if matches:
                return str(matches[0])
    # Also works when OPEN_STUDIO falls back to Blender's bundled Python.
    try:
        import bpy
        found = bpy.app.binary_path
        if found and Path(found).is_file():
            return found
    except ImportError:
        pass
    return None

class BuildQueue:
    def __init__(self, root, executable=None):
        self.root = Path(root).resolve()
        self.output = self.root / "blender_builds"
        self.output.mkdir(exist_ok=True)
        self.executable = executable or find_blender()
        self.pending = queue.Queue()
        self.lock = threading.Lock()
        self.jobs = {}
        self._restore_completed()
        self.worker = threading.Thread(target=self._worker, daemon=True)
        self.worker.start()

    def _restore_completed(self):
        # Existing builds from previous sessions are retained and shown again.
        for kind in (*BASE, *ATLAS):
            parent = self.output / kind
            if not parent.is_dir():
                continue
            expected = BASE[kind][2] if kind in BASE else (ATLAS[kind][1] + ".blend", ATLAS[kind][1] + ".glb")
            for folder in sorted(parent.iterdir()):
                if not folder.is_dir() or not all((folder / f).is_file() and (folder / f).stat().st_size > 0 for f in expected):
                    continue
                key = folder.name
                if key in self.jobs:
                    continue
                self.jobs[key] = {"id": key, "kind": kind, "state": "complete", "folder": folder.relative_to(self.root).as_posix(), "message": "Existing output files found (not rebuilt)", "files": [(folder / f).relative_to(self.root).as_posix() for f in expected]}

    def latest_assets(self):
        # Only base geometry libraries are compatible with the studio's live rigs.
        # Atlas snapshots use world-space poses and must not replace live meshes.
        result = {}
        allowed = {
            "avian": ("avian_blender_assets.glb", "mesh_assets.json"),
            "human": ("human_blender_assets.glb",),
            "heart": ("heart_lab_meshes.json",),
        }
        with self.lock:
            completed = [dict(j) for j in self.jobs.values() if j["state"] == "complete"]
        for kind, names in allowed.items():
            candidates = sorted((j for j in completed if j["kind"] == kind), key=lambda j: j["id"], reverse=True)
            if not candidates:
                continue
            folder = self.root / candidates[0]["folder"]
            result[kind] = {name: (folder / name).relative_to(self.root).as_posix() for name in names if (folder / name).is_file()}
        return result

    def gallery(self):
        """Only fixed-name completed GLB outputs may be shown by the local gallery."""
        from stage_blender_models import MODELS, validate_glb
        with self.lock:
            completed = [dict(j) for j in self.jobs.values() if j["state"] == "complete"]
        models = {}
        for job in sorted(completed, key=lambda j: j["id"], reverse=True):
            kind = job["kind"]
            if kind not in MODELS or kind in models:
                continue
            path = self.root / job["folder"] / MODELS[kind]
            try:
                if path.is_symlink() or not path.resolve().is_relative_to(self.output.resolve()):
                    continue
                validate_glb(path)
            except (OSError, ValueError):
                continue
            models[kind] = {"file": path.relative_to(self.root).as_posix(), "source": "Latest completed local Blender build"}
        return {"models": models}

    def snapshot(self):
        with self.lock:
            return {"available": bool(self.executable), "jobs": [dict(j) for j in self.jobs.values()], "models": [{"kind": k, "saved": k in BASE or k.startswith("joint_") or (self.root / (ATLAS[k][1] + ".json")).is_file()} for k in (*BASE, *ATLAS)]}

    def submit(self, kind, atlas=None):
        if not self.executable:
            raise ValueError("Blender not found. Install Blender or set ANATOMY_BLENDER_EXE.")
        if kind not in ATLAS and kind not in BASE:
            raise ValueError("Unknown build type.")
        if kind in ATLAS:
            if atlas is None and kind.startswith("joint_"):
                atlas = generate_joint(kind[6:])
            if atlas is None:
                source = self.root / (ATLAS[kind][1] + ".json")
                if not source.is_file():
                    raise ValueError("No saved atlas. Export a fresh model from the studio.")
                if source.stat().st_size > MAX_BYTES:
                    raise ValueError("Saved atlas exceeds size limit.")
                atlas = json.loads(source.read_text(encoding="utf-8"))
            if not isinstance(atlas, dict) or atlas.get("schema") != 1 or not isinstance(atlas.get("muscles"), list) or not atlas["muscles"]:
                raise ValueError("Missing or invalid atlas export.")
            if kind.startswith("joint_") and (len(atlas["muscles"]) != 1 or not isinstance(atlas["muscles"][0], dict) or atlas["muscles"][0].get("id") != kind[6:]):
                raise ValueError("Joint export does not match selected model.")
        elif atlas is not None:
            raise ValueError("Base builds do not accept atlas data.")
        with self.lock:
            if sum(j["state"] in ("queued", "running") for j in self.jobs.values()) >= 20:
                raise ValueError("Build queue is full.")
            key = time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:8]
            folder = self.output / kind / key
            folder.mkdir(parents=True)
            if kind in ATLAS:
                script, stem = ATLAS[kind]
                (folder / (stem + ".json")).write_text(json.dumps(atlas, separators=(",", ":"), allow_nan=False), encoding="utf-8")
            else:
                script, inputs, _ = BASE[kind]
                for name in inputs:
                    shutil.copy2(self.root / name, folder / name)
            shutil.copy2(self.root / script, folder / script)
            self.jobs[key] = {"id": key, "kind": kind, "state": "queued", "folder": folder.relative_to(self.root).as_posix(), "message": "Waiting for Blender", "files": []}
            self.pending.put((key, kind, folder, script))
        return key

    def _set(self, key, **fields):
        with self.lock:
            self.jobs[key].update(fields)

    def _worker(self):
        while True:
            key, kind, folder, script = self.pending.get()
            self._set(key, state="running", message="Blender is building")
            try:
                with (folder / "build.log").open("w", encoding="utf-8") as log:
                    proc = subprocess.run([self.executable, "--background", "--factory-startup", "--python-exit-code", "1", "--python", str(folder / script)], cwd=folder, stdout=log, stderr=subprocess.STDOUT, timeout=1800, check=False)
                if kind in ATLAS:
                    stem = ATLAS[kind][1]
                    expected = (stem + ".blend", stem + ".glb")
                else:
                    expected = BASE[kind][2]
                if proc.returncode or not all((folder / f).is_file() and (folder / f).stat().st_size > 0 for f in expected):
                    raise RuntimeError("Blender failed or expected output is missing. See build.log.")
                self._set(key, state="complete", message="Built successfully", files=[(folder / f).relative_to(self.root).as_posix() for f in expected])
            except Exception as exc:
                self._set(key, state="failed", message=str(exc))
            finally:
                self.pending.task_done()
