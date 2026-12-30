"""Bundle the offline planner using only the Python standard library."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from shared.bundle import build_app

build_app("week")
