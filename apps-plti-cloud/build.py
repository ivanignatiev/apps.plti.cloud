"""Build the standalone apps.plti.cloud catalog."""
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
from shared.bundle import render, write

write(root / "dist" / "index.html", render(root, "apps.plti.cloud", styles=("footer.css",)))
