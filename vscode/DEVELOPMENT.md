# Develop, test and publish Productivity Apps

The extension wraps the web apps in this repository. Each file type opens in its own VS Code custom editor.

You need Python 3.9 or later, Node.js 22.12 or later and VS Code 1.90 or later. Run the commands in this guide from the `vscode/` directory, unless a step says otherwise. Run `npm install` once first.

## Build

```sh
npm run build      # dist/extension: the unpacked extension
npm run package    # dist/productivity-apps-<version>.vsix: the file to publish
```

`python3 build.py --check` reports whether `dist/extension` is current. Git ignores `dist/`.

## Test

```sh
npm test               # app pages, file edits, schemas, shipped files and the agent skill
npm run test:vscode    # the extension in a real, isolated VS Code
```

`npm run test:vscode` downloads VS Code the first time and opens a window for a few seconds. Set `VSCODE_VERSION=1.90.0` to test the oldest supported version. Set `VSCODE_PATH` to the VS Code executable to use an installed copy instead.

Run the [Week](../week-plti-cloud/README.md#checks), [Roadmap](../roadmap-plti-cloud/README.md#build-from-source), [Mindmap](../mindmap-plti-cloud/README.md#build-and-check) and [Meeting](../meeting-plti-cloud/README.md#browser-tests) tests too after you change an app or a shared file.

### Try it by hand

Open the repository root in VS Code and press **F5**. This builds the extension and opens a second window that has it loaded. After a change, press F5 again.

To try the packaged file, run **Extensions: Install from VSIX…** and choose the file in `dist/`, or run:

```sh
code --install-extension dist/productivity-apps-1.0.0.vsix
```

Before a release, check these in each app:

1. Create a file with **File → New File…**, edit it, save it and reopen it. Also open an empty file that you created in the Explorer.
2. Undo and redo an edit, and undo text while you type a note.
3. Open two files of the same type and switch between them.
4. Change a file in a text editor or with Git while it is open in the app.
5. Run **Print…** and check the preview in the browser for planners. In Meeting, time an item, save and reopen the file paused, then run **Print Report…**. In Mindmap, run **Export Markdown…** and check the outline.
6. Ask the VS Code chat agent to create a plan. Check that it uses the `productivity-apps` skill and that the file opens.

## Publish

The package contains only files from this repository, all under the MIT license. The build combines the copyright notices of all apps and stops if an app uses different license terms. The npm packages are development tools and are not included.

The package is self-contained. It has no dependencies and no external addresses, and `npm test` fails if one is added. For this reason [package.json](package.json) has no `homepage`, `repository` or `bugs` field, and the Marketplace page has no support links. Links that users type in their own notes still work.

### Before the first release

1. Create a publisher in the [Visual Studio Marketplace](https://marketplace.visualstudio.com/manage).
2. Set `publisher` in [package.json](package.json) to its ID. The current value, `ivanignatiev`, is a placeholder until you own that ID.

### Each release

1. Update `version` in [package.json](package.json) and add an entry to [CHANGELOG.md](CHANGELOG.md).
2. Run all the tests above, then `npm run package`. To release the web apps too, run `python3 release.py` from the repository root instead. It also copies the `.vsix` to `dist/vYYYY-MM-DD-BUILDNUMBER/vscode/`.
3. Upload the `.vsix` from `dist/` on the [publisher page](https://marketplace.visualstudio.com/manage). To publish from the command line instead, sign in once with `npx vsce login <publisher>`, then run:

   ```sh
   npx vsce publish --packagePath dist/productivity-apps-<version>.vsix
   ```

Cursor, VSCodium and similar editors use [Open VSX](https://open-vsx.org). Create an account, a namespace that matches the publisher and an access token there, then run:

```sh
npx ovsx publish dist/productivity-apps-<version>.vsix -p <token>
```

## Add an app

[shared/apps.json](../shared/apps.json) registers every app once. The catalog page, file types, editors, commands and menus are generated from it.

1. Create `<id>-plti-cloud/` with a `LICENSE` that uses the same MIT terms, a JSON Schema for its files, a `build.py` that calls `build_app("<id>")`, and `src/template.html` and `src/style.css`. Copy the structure of [Week](../week-plti-cloud/).
2. Add the icon as `shared/<id>.svg`.
3. In the template, put website-only elements between `<!-- WEB -->` and `<!-- /WEB -->` lines. This includes the header, file menu, file tabs, footer and About dialog.
4. Create the scripts in `src/`:
   - `web.js` runs the website header and backups.
   - `vscode.js` defines `newPlan()` for empty files and `host.commands`, with one function for each registered command.
   - The other modules are shared. They call `createWorkspace(...)` to load and save the plan, and `printPage()` to print.
5. Add the app to `shared/apps.json`:

   | Field | Meaning |
   | --- | --- |
   | `id`, `name`, `domain`, `description` | Folder prefix, display name, website and catalog text |
   | `modules` | Scripts in load order. `<host>` stands for `web.js` or `vscode.js` |
   | `file` | File `extension`, the `label` for new files and the JSON `schema` file in the app folder |
   | `skill` | For the agent skill: the `format` document, and the module in `src/` with the `validator` |
   | `commands` | VS Code commands. Those with an [icon](https://code.visualstudio.com/api/references/icons-in-labels) become toolbar buttons |
   | `statusCommand` | Optional command for a click on the status bar text that the app sets with `host.status(title, text)`. The title also appears in the editor tab |

6. Build the app, the catalog and the extension, then run the tests. The extension tests cover every registered app. Add an example change for the new app to `rename` in [tests/apps.test.cjs](tests/apps.test.cjs), and valid and invalid changes to `edits` in [tests/schema.test.cjs](tests/schema.test.cjs).
7. The skill takes the format and rules from the app. The format document needs one complete example in a `json` code block. The validator module must define `validate(plan)`, throw errors that name the wrong field and run without a page. Add the file type and its common mistakes to [SKILL.md](skills/productivity-apps/SKILL.md).
8. Update the other texts that are written by hand: the extension [README](README.md) and `description`, and the About text in the [catalog](../apps-plti-cloud/src/template.html).

## How it works

| File | Responsibility |
| --- | --- |
| [src/extension.js](src/extension.js) | Custom editors, commands, status bar, printing and new files |
| [src/lines.js](src/lines.js) | Reduces each change to the lines that differ |
| [../shared/vscode.js](../shared/vscode.js) | Connects an app to VS Code in place of the browser workspace |
| [skills/productivity-apps](skills/productivity-apps/SKILL.md) | Agent skill. The build adds the format references and the validation rules of each app |
| [build.py](build.py) | Generates the manifest, one self-contained page for each app and the skill |

VS Code owns the document. The page sends its full plan after each change, and the extension replaces only the lines that changed. This gives normal undo, dirty state and small Git diffs. A change from anywhere else goes back to the page. Opening a file never changes it, and a file that the app cannot read is never overwritten.
