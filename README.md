# apps.plti.cloud

This is the monorepo for [apps.plti.cloud](https://apps.plti.cloud). It contains four offline apps and a VS Code extension.

- [apps-plti-cloud](apps-plti-cloud/) builds the app catalog.
- [week-plti-cloud](week-plti-cloud/) builds [Week](https://week.plti.cloud), an offline weekly planner. See the [user guide](week-plti-cloud/USER_GUIDE.md) for planning, saving and printing a week.
- [roadmap-plti-cloud](roadmap-plti-cloud/) builds [Roadmap](https://roadmap.plti.cloud), an offline yearly planner. See the [user guide](roadmap-plti-cloud/USER_GUIDE.md) for goals, milestones and reports.
- [mindmap-plti-cloud](mindmap-plti-cloud/) builds [Mindmap](https://mindmap.plti.cloud), an offline mind map editor. See the [user guide](mindmap-plti-cloud/USER_GUIDE.md) for brainstorming and exporting outlines.
- [meeting-plti-cloud](meeting-plti-cloud/) builds [Meeting](https://meeting.plti.cloud) for timed agendas and minutes. See the [user guide](meeting-plti-cloud/USER_GUIDE.md) and [file format](meeting-plti-cloud/FORMAT.md).
- [vscode](vscode/) builds the [Productivity Apps](vscode/README.md) extension, which opens `.jweek`, `.jroadmap`, `.jmindmap` and `.jmeeting` files in VS Code and includes an [agent skill](vscode/skills/productivity-apps/SKILL.md) that creates them. See the [development guide](vscode/DEVELOPMENT.md) to test and publish it.
- [shared](shared/) contains the app registry, build helper, web and VS Code hosts, footer and icons.

## Build

Run the commands from the repository root with Python 3. No package installation is needed to build.

```sh
python3 apps-plti-cloud/build.py
python3 week-plti-cloud/build.py
python3 roadmap-plti-cloud/build.py
python3 mindmap-plti-cloud/build.py
python3 meeting-plti-cloud/build.py
python3 vscode/build.py
```

Each web project produces a self-contained `dist/index.html` in its own directory. Each app also copies the JSON Schema of its files to `dist/`. Open the page directly in a browser or serve it as a static page. The extension is built in `vscode/dist/`. Append `--check` to any command to verify that the output is current.

## Release

Build all web apps and the packaged extension into one folder. This needs Node.js 22.12 or later. Install the packaging tools once with `npm ci --prefix vscode`.

```sh
python3 release.py
```

The output goes to `dist/vYYYY-MM-DD-BUILDNUMBER/`, for example `dist/v2026-12-31-1/`. It has one folder for each web project, ready for static hosting, and `vscode/` with the `.vsix` file. The build number starts at 1 each day and continues after existing release folders and Git tags. The script builds the current working files, including uncommitted changes. It does not run the tests, or change the [extension version](vscode/DEVELOPMENT.md#each-release).

## Add an app

To add an app to both the catalog and the extension, register it in [shared/apps.json](shared/apps.json) and follow [Add an app](vscode/DEVELOPMENT.md#add-an-app). Rebuild all projects after changing shared files.
