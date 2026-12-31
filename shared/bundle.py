"""Inline the assets used by the catalog and apps into a single HTML file."""
import json
from html import escape
from pathlib import Path
import re
from sys import argv

shared = Path(__file__).resolve().parent
# Every file built in this run. release.py collects them.
written = []


def read(path):
    return path.read_text(encoding="utf-8").rstrip()


# Every app is registered once. The catalog and the VS Code extension read this list.
apps = json.loads(read(shared / "apps.json"))


def app_root(app):
    return shared.parent / f"{app['id']}-plti-cloud"


def schema_for(app, host):
    """Load the JSON Schema of an app. The extension must not contain external addresses."""
    schema = json.loads(read(app_root(app) / app["file"]["schema"]))
    if host == "vscode":
        schema.pop("$schema", None)
    return schema


def embed_schema(app, host, script):
    return script.replace("/* SCHEMA */", json.dumps(schema_for(app, host), separators=(",", ":")))


def script_for(app, host):
    """Join the app modules with the shell for one host: "web" or "vscode"."""
    src = app_root(app) / "src"
    parts = [read(shared / ("workspace.js" if host == "web" else "vscode.js")), read(shared / "paste.js")]
    for module in app["modules"]:
        parts.append(read(src / f"{host if module == '<host>' else module}.js"))
    return embed_schema(app, host, "\n".join(parts))


def catalog_links(template):
    """Repeat the catalog template for each registered app."""
    return "\n".join(
        template.replace("{{id}}", app["id"])
        .replace("{{url}}", f"https://{app['domain']}")
        .replace("{{name}}", escape(app["name"]))
        .replace("{{description}}", escape(app["description"]))
        .replace("<!-- ICON -->", f"<!-- {app['id'].upper()} ICON -->")
        for app in apps
    )


def render(root, domain, script="", styles=(), host="web"):
    page = read(root / "src" / "template.html")
    if host == "web":
        page = re.sub(r"[ \t]*<!-- /?WEB -->\n", "", page)
    else:
        page = re.sub(r"[ \t]*<!-- WEB -->\n.*?<!-- /WEB -->\n", "", page, flags=re.S)
    page = re.sub(
        r"[ \t]*<!-- APP -->\n(.*?)\n[ \t]*<!-- /APP -->",
        lambda match: catalog_links(match[1]),
        page,
        flags=re.S,
    )
    notices = [read(shared.parent / "LICENSE")]
    for app in apps:
        marker = f"<!-- {app['id'].upper()} ICON -->"
        # An app always carries its own notice, even where its icon is not shown.
        if marker in page or root == app_root(app):
            page = page.replace(marker, read(shared / f"{app['id']}.svg"))
            license_text = read(app_root(app) / "LICENSE")
            if license_text not in notices:
                notices.append(license_text)
    footer = read(shared / "footer.html").replace("{{domain}}", domain)
    css = "\n".join([read(root / "src" / "style.css"), *(read(shared / name) for name in styles)])
    page = page.replace("<!-- FOOTER -->", footer)
    page = page.replace("/* STYLES */", css)
    page = page.replace("/* SCRIPT */", script)
    notice = "\n\n".join(notices)
    return page.replace("<!doctype html>", f"<!doctype html>\n<!--\n{notice}\n-->", 1) + "\n"


def write(target, content):
    """Write an output file, or verify it with --check."""
    data = content if isinstance(content, bytes) else content.encode("utf-8")
    if "--check" in argv:
        if not target.is_file() or target.read_bytes() != data:
            raise SystemExit(f"{target} is missing or stale. Run python3 {Path(argv[0]).resolve()}")
    else:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        written.append(target)


def build_app(app_id):
    app = next(app for app in apps if app["id"] == app_id)
    root = app_root(app)
    page = render(root, app["domain"], script_for(app, "web"), ("footer.css", "workspace.css"))
    write(root / "dist" / "index.html", page)
    schema = app["file"]["schema"]
    write(root / "dist" / schema, (root / schema).read_bytes())


def vscode_page(app):
    """Render an app for a VS Code webview, without the web header, footer and file tabs."""
    page = render(app_root(app), app["domain"], script_for(app, "vscode"), ("vscode.css",), "vscode")
    # The extension fills in the nonce and the document for each editor it opens.
    page = page.replace("script-src 'unsafe-inline'", "script-src 'nonce-{{NONCE}}'", 1)
    return page.replace(
        "<script>",
        '<script type="application/json" id="document">{{DOCUMENT}}</script>\n<script nonce="{{NONCE}}">',
        1,
    )
