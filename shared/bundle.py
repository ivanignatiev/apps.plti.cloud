"""Inline the assets used by both sites into a single HTML file."""
from pathlib import Path
from sys import argv

shared = Path(__file__).resolve().parent


def read(path):
    return path.read_text(encoding="utf-8").rstrip()


def build(root, domain, script=""):
    src = root / "src"
    page = read(src / "template.html")
    footer = read(shared / "footer.html").replace("{{domain}}", domain)
    styles = read(src / "style.css") + "\n" + read(shared / "footer.css")
    page = page.replace("<!-- WEEK ICON -->", read(shared / "week.svg"))
    page = page.replace("<!-- FOOTER -->", footer)
    page = page.replace("/* STYLES */", styles)
    page = page.replace("/* SCRIPT */", script)
    # Both pages include Week's icon and footer.
    notice = read(shared.parent / "week-plti-cloud" / "LICENSE")
    page = page.replace("<!doctype html>", f"<!doctype html>\n<!--\n{notice}\n-->") + "\n"

    target = root / "dist" / "index.html"
    if "--check" in argv:
        if not target.is_file() or target.read_text(encoding="utf-8") != page:
            raise SystemExit(f"{target} is missing or stale. Run python3 {root / 'build.py'}")
    else:
        target.parent.mkdir(exist_ok=True)
        target.write_text(page, encoding="utf-8")
