# apps.plti.cloud

This is the monorepo for [apps.plti.cloud](https://apps.plti.cloud). Its first application is [Week](https://week.plti.cloud), an offline weekly planner.

- [apps-plti-cloud](apps-plti-cloud/) builds the app catalog.
- [week-plti-cloud](week-plti-cloud/) builds Week. See the [user guide](week-plti-cloud/USER_GUIDE.md) for planning, saving and printing a week.
- [roadmap-plti-cloud](roadmap-plti-cloud/) builds [Roadmap](https://roadmap.plti.cloud), an offline yearly planner. See the [user guide](roadmap-plti-cloud/USER_GUIDE.md) for goals, milestones and reports.
- [shared](shared/) contains the build helper, footer and app icons.

## Build

Run the commands from the repository root with Python 3. No package installation is needed to build.

```sh
python3 apps-plti-cloud/build.py
python3 week-plti-cloud/build.py
python3 roadmap-plti-cloud/build.py
```

Each project produces a self-contained `dist/index.html` in its own directory. Open it directly in a browser or serve it as a static page. Append `--check` to any command to verify that the output is current.

To add a catalog entry, edit [the catalog template](apps-plti-cloud/src/template.html) and rebuild the catalog. Rebuild all projects after changing shared files.
