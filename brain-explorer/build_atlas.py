"""Explicit atlas entry point, independent of launcher environment."""
import os
import runpy
from pathlib import Path
os.environ["BRAIN_ATLAS"] = "1"
path = Path(__file__).resolve().with_name("build_brain.py")
print("ATLAS MODE: building into", path.parent / "generated" / "atlas", flush=True)
runpy.run_path(str(path), run_name="__main__")
