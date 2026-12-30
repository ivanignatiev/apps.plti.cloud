"""Bundle Roadmap with its offline documentation."""
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
from shared.bundle import build_app, write

build_app("roadmap")
for name in ("README.md", "USER_GUIDE.md", "FORMAT.md", "LICENSE"):
    write(root / "dist" / name, (root / name).read_bytes())
