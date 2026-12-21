"""Inline the assets used by the catalog and apps into a single HTML file."""
from pathlib import Path
from sys import argv

shared = Path(__file__).resolve().parent


def read(path):
    return path.read_text(encoding="utf-8").rstrip()


def build(root, domain, script="", *, workspace=False):
    src = root / "src"
    page = read(src / "template.html")
    footer = read(shared / "footer.html").replace("{{domain}}", domain)
    styles = read(src / "style.css") + "\n" + read(shared / "footer.css")
    if workspace:
        styles += "\n" + read(shared / "workspace.css")
        script = read(shared / "workspace.js") + "\n" + script
    notices = [read(shared.parent / "LICENSE")]
    for name in ("week", "roadmap"):
        marker = f"<!-- {name.upper()} ICON -->"
        if marker in page:
            page = page.replace(marker, read(shared / f"{name}.svg"))
            license_text = read(shared.parent / f"{name}-plti-cloud" / "LICENSE")
            if license_text not in notices:
                notices.append(license_text)
    page = page.replace("<!-- FOOTER -->", footer)
    page = page.replace("/* STYLES */", styles)
    page = page.replace("/* SCRIPT */", script)
    notice = "\n\n".join(notices)
    page = page.replace("<!doctype html>", f"<!doctype html>\n<!--\n{notice}\n-->") + "\n"

    target = root / "dist" / "index.html"
    if "--check" in argv:
        if not target.is_file() or target.read_text(encoding="utf-8") != page:
            raise SystemExit(f"{target} is missing or stale. Run python3 {root / 'build.py'}")
    else:
        target.parent.mkdir(exist_ok=True)
        target.write_text(page, encoding="utf-8")
