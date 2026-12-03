"""Build and stage the four teaching joints using Blender's bundled Python."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from blender_automation import BuildQueue
from stage_blender_models import stage
kinds = ["joint_" + name for name in ("elbow", "knee", "shoulder", "hip")]
queue = BuildQueue(ROOT)
jobs = {}
for kind in kinds:
    print("Queued:", kind, flush=True)
    jobs[kind] = queue.submit(kind)
queue.pending.join()
results = {job["id"]: job for job in queue.snapshot()["jobs"]}
failed = []
for kind, key in jobs.items():
    job = results[key]
    print(kind, job["state"], job["message"], flush=True)
    if job["state"] != "complete":
        failed.append(kind)
        print("Log:", ROOT / job["folder"] / "build.log", flush=True)
    else:
        for name, message in stage(ROOT, [kind]):
            print(name, message, flush=True)
            if message.startswith("No completed"):
                failed.append(kind)
if failed:
    raise RuntimeError("Incomplete joints: " + ", ".join(failed))
print("SUCCESS: All four models staged. Commit and push in GitHub Desktop.", flush=True)
