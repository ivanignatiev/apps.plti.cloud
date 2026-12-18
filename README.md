# apps.plti.cloud

This is the monorepo for [apps.plti.cloud](https://apps.plti.cloud). Its first application is [Week](https://week.plti.cloud), an offline weekly planner.

- [apps-plti-cloud](apps-plti-cloud/) builds the app catalog.
- [week-plti-cloud](week-plti-cloud/) builds Week. See the [user guide](week-plti-cloud/USER_GUIDE.md) for planning, saving and printing a week.
- [shared](shared/) contains the footer and Week icon used by both pages.

## Build

Run either command from the repository root with Python 3. No package installation is needed to build.

```sh
python3 apps-plti-cloud/build.py
python3 week-plti-cloud/build.py
```

Each project produces a self-contained `dist/index.html` in its own directory. Open it directly in a browser or serve it as a static page. Append `--check` to either command to verify that the output is current.

To add a catalog entry, edit [the catalog template](apps-plti-cloud/src/template.html) and rebuild the catalog. Rebuild both projects after changing shared files.
