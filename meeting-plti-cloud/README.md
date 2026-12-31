# Meeting

[Meeting](https://meeting.plti.cloud) is an offline agenda planner, timer and minutes editor. Open `dist/index.html` in a modern browser, or `index.html` if you have the distribution folder. No server, account or installation is required.

Try the editable example or choose **New meeting**. Enter a date and duration or time range. Press Enter to add a topic, Shift + Enter for a new line and Tab to indent. Check the planned total, then choose **Start meeting**. **Next item** marks a topic covered and advances the timer. Use **Report** for a printable summary.

Choose **File → Save as…** to save the active meeting as a `.jmeeting` file. **File → Open files…** opens meetings in separate tabs, including older version 1 `.json` exports. Each meeting reopens paused at its saved times. Copies are independent and contain readable notes. Keep personal backups outside public folders.

You can also open and edit `.jmeeting` files in VS Code with the [Productivity Apps extension](https://github.com/ivanignatiev/apps.plti.cloud/tree/main/vscode).

[User guide](USER_GUIDE.md) · [File format](FORMAT.md) · [JSON Schema](meeting.schema.json) · [MIT license](LICENSE)

## Build and check

Run these commands from the `meeting-plti-cloud/` directory in the monorepo with Python 3.9 or later.

```sh
python3 build.py
python3 build.py --check
```

The shared build helper embeds the styles, scripts, illustration, schema and license notices in the standalone page. It also copies the schema, guides and license to `dist/`. Publish the contents of that folder for static hosting.

## Browser tests

The tests use Node.js and Playwright as development tools. After building, run these commands from the same directory.

```sh
npm install --no-save --package-lock=false playwright@1.51.1
npx playwright install chromium firefox webkit
node tests/meeting.cjs chromium firefox webkit
```

The tests cover timers, rich formatting, saving and reopening meetings, printing styles, the shared footer and responsive layouts. The extension tests also check the documented example, schema and validator.

## License

[MIT](LICENSE). Meeting uses the shared workspace and footer, with icons and rich-text handling adapted from Roadmap and Week. The license retains the contributor notices. The distributed app has no third-party runtime dependencies.
