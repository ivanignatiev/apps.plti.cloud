"""Build every web app and the VS Code extension into dist/vYYYY-MM-DD-BUILDNUMBER."""
from datetime import date
import json
from pathlib import Path
import re
from runpy import run_path
from shutil import copyfile, which
import subprocess
import sys

from shared import bundle

root = Path(__file__).resolve().parent
vscode = root / "vscode"


def next_release():
    """Number the builds of a day from 1, after every existing release folder and Git tag."""
    prefix = f"v{date.today().isoformat()}-"
    tags = subprocess.run(["git", "tag", "--list"], cwd=root, check=True, capture_output=True, text=True)
    names = [*tags.stdout.split(), *(path.name for path in (root / "dist").glob("*"))]
    numbers = [int(match[1]) for name in names if (match := re.fullmatch(rf"{prefix}(\d+)", name))]
    return root / "dist" / f"{prefix}{max(numbers, default=0) + 1}"


if len(sys.argv) > 1:
    raise SystemExit("Usage: python3 release.py")
if not which("node") or not (vscode / "node_modules" / "@vscode" / "vsce").is_dir():
    raise SystemExit("Packaging the extension needs Node.js and its tools. Run: npm ci --prefix vscode")

# Build everything first, so a failed build leaves no incomplete release folder.
outputs = {}
for project in [root / "apps-plti-cloud", *map(bundle.app_root, bundle.apps)]:
    print(f"Building {project.name}", flush=True)
    bundle.written.clear()
    run_path(str(project / "build.py"))
    # Copy only the files of this build. Old files can remain in the dist folder of a project.
    for file in bundle.written:
        outputs[Path(project.name) / file.relative_to(project / "dist")] = file

print("Building vscode", flush=True)
run_path(str(vscode / "build.py"))
subprocess.run(["node", "package.cjs"], cwd=vscode, check=True)
manifest = json.loads(bundle.read(vscode / "package.json"))
package = f"{manifest['name']}-{manifest['version']}.vsix"
outputs[Path("vscode") / package] = vscode / "dist" / package

release = next_release()
for name, file in outputs.items():
    target = release / name
    target.parent.mkdir(parents=True, exist_ok=True)
    copyfile(file, target)
print(f"\nRelease: {release.relative_to(root)}")
for name in outputs:
    print(f"  {name}")
