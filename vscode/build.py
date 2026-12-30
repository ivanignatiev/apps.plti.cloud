"""Build the unpacked VS Code extension in dist/extension from the registered apps."""
import json
from pathlib import Path
import re
from shutil import rmtree
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
from shared.bundle import app_root, apps, embed_schema, read, schema_for, shared, vscode_page, write

output = root / "dist" / "extension"
skill = "skills/productivity-apps"


def contributions():
    """Describe every app to VS Code: file type, editor, toolbar and palette commands."""
    editors, commands, new_files, toolbar, palette, schemas = [], [], [], [], [], []
    for app in apps:
        view = f"productivityApps.{app['id']}"
        file = app["file"]
        active = f"activeCustomEditorId == '{view}'"
        editors.append({
            "viewType": view,
            "displayName": app["name"],
            "selector": [{"filenamePattern": f"*.{file['extension']}"}],
            "priority": "default",
        })
        commands.append({
            "command": f"{view}.new",
            "title": f"New {file['label']}",
            "category": "Productivity Apps",
        })
        new_files.append({"command": f"{view}.new", "group": "file"})
        for order, command in enumerate(app["commands"], 1):
            entry = {
                "command": f"{view}.{command['id']}",
                "title": command["title"],
                "category": app["name"],
            }
            if "icon" in command:
                entry["icon"] = f"$({command['icon']})"
            commands.append(entry)
            # Commands with an icon are toolbar buttons. The others go to the "…" menu.
            group = "navigation" if "icon" in command else "1_app"
            toolbar.append({"command": entry["command"], "when": active, "group": f"{group}@{order}"})
            palette.append({"command": entry["command"], "when": active})
        schemas.append({
            "fileMatch": f"*.{file['extension']}",
            "url": f"./apps/{app['id']}.schema.json",
        })
    return {
        "customEditors": editors,
        # Highlight the JSON when someone reopens a plan as text.
        "languages": [{"id": "json", "extensions": [f".{app['file']['extension']}" for app in apps]}],
        "jsonValidation": schemas,
        # Agents in VS Code find the skill here. Older versions ignore this entry.
        "chatSkills": [{"path": f"./{skill}/SKILL.md"}],
        "commands": commands,
        "menus": {"file/newFile": new_files, "editor/title": toolbar, "commandPalette": palette},
    }


def license_text():
    """Combine the copyright holders of all apps under the shared MIT terms."""
    texts = [read(root.parent / "LICENSE"), *(read(app_root(app) / "LICENSE") for app in apps)]
    terms = {"\n".join(line for line in text.splitlines() if not line.startswith("Copyright")) for text in texts}
    if len(terms) != 1:
        raise SystemExit("Every app must use the same MIT license text to ship in the extension.")
    holders = dict.fromkeys(line for text in texts for line in text.splitlines() if line.startswith("Copyright"))
    first = texts[0].splitlines()
    index = next(i for i, line in enumerate(first) if line.startswith("Copyright"))
    return "\n".join([*first[:index], *holders, *first[index + 1:]]) + "\n"


def skill_validators():
    """Wrap the validation code of each app, so the skill and the editors share the same rules."""
    entries = []
    for app in apps:
        source = read(app_root(app) / "src" / f"{app['skill']['validator']}.js")
        # Rich text is cleaned in the editor, which has a DOM. The skill only checks that it is text.
        entries.append(
            f"'.{app['file']['extension']}': (() => {{\nconst sanitize = (html) => html;\n"
            f"{embed_schema(app, 'vscode', source)}\nreturn validate;\n}})(),"
        )
    return "\n".join(entries)


def skill_format(app):
    """Copy the format of an app without the notes for its maintainers."""
    text = read(app_root(app) / app["skill"]["format"])
    return re.sub(r"\n## Maintenance\n.*?(?=\n## |\Z)", "", text, flags=re.S).rstrip() + "\n"


manifest = json.loads(read(root / "package.json"))
for key in ("scripts", "devDependencies"):
    del manifest[key]
manifest["contributes"] = contributions()

files = {
    "package.json": json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
    # The website address and source files of an app have no use in the extension.
    "apps.json": json.dumps(
        [{key: value for key, value in app.items() if key not in ("domain", "modules", "skill")} for app in apps],
        indent=2,
        ensure_ascii=False,
    ) + "\n",
    "LICENSE": license_text(),
    # Every file here is generated for the package. The empty list tells vsce so.
    ".vscodeignore": "",
}
for name in ("README.md", "CHANGELOG.md"):
    files[name] = (root / name).read_bytes()
for name in ("extension.js", "lines.js", "icon.png"):
    files[name] = (root / "src" / name).read_bytes()
files[f"{skill}/SKILL.md"] = (root / skill / "SKILL.md").read_bytes()
files[f"{skill}/scripts/validate.cjs"] = (
    read(root / skill / "scripts" / "validate.cjs").replace("/* VALIDATORS */", skill_validators()) + "\n"
)
for app in apps:
    files[f"{skill}/references/{app['id']}.md"] = skill_format(app)
    files[f"apps/{app['id']}.html"] = vscode_page(app)
    files[f"apps/{app['id']}.svg"] = read(shared / f"{app['id']}.svg") + "\n"
    schema = json.dumps(schema_for(app, "vscode"), indent=2, ensure_ascii=False) + "\n"
    files[f"apps/{app['id']}.schema.json"] = files[f"{skill}/references/{app['id']}.schema.json"] = schema

if "--check" not in sys.argv and output.exists():
    # A renamed or removed app must not stay in the package.
    rmtree(output)
for name, content in files.items():
    write(output / name, content)
