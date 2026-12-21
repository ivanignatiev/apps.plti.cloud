"""Bundle the offline planner using only the Python standard library."""
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
from shared.bundle import build, read

modules = ("icons", "model", "editor", "planner", "dialogs", "app")
script = "\n".join(read(root / "src" / f"{module}.js") for module in modules)
build(root, "week.plti.cloud", script, workspace=True)
