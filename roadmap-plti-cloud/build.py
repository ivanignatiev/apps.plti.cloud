"""Bundle Roadmap with its backup schema and offline documentation."""
import json
from pathlib import Path
from shutil import copyfile
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
from shared.bundle import build, read

modules = ("art", "data", "outline", "editor", "print", "app")
script = "\n".join(read(root / "src" / f"{module}.js") for module in modules)
schema = json.loads(read(root / "roadmap.schema.json"))
script = script.replace("/* SCHEMA */", json.dumps(schema, separators=(",", ":")))
build(root, "roadmap.plti.cloud", script, workspace=True)

for name in ("README.md", "USER_GUIDE.md", "FORMAT.md", "roadmap.schema.json", "LICENSE"):
    source, target = root / name, root / "dist" / name
    if "--check" in sys.argv:
        if not target.is_file() or source.read_bytes() != target.read_bytes():
            raise SystemExit(f"{target} is missing or stale. Run python3 {root / 'build.py'}")
    else:
        copyfile(source, target)
