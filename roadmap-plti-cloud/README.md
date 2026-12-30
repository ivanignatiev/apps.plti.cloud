# Roadmap

Roadmap is an offline planner for yearly goals. Use the month-by-stream matrix to schedule goals, open **Year goals** to review annual objectives, or print **Report** for the full year's notes and progress.

Under **File → Print roadmap**, choose **A4 landscape** for paper or **16:9 presentation PDF** for slides. Choose **Save as PDF** in the print dialog to create a PDF. Each quarter starts on a new page with all streams, their year goals and three months of goals.

Open **dist/index.html** directly in a modern desktop browser. If you have the distribution folder only, open **index.html**. The app needs no account, server, network connection or installation. CSS, scripts and seasonal illustrations are embedded.

Streams have color-coded rows and support built-in icons or a single emoji. Click a stream title or year to edit it inline. Expand annual goals in the second fixed column to highlight linked monthly goals, comments and key dates. The Year goals table lists every objective in a single Goals column beside Streams. Both views share a collapsible year notes editor on the right. Each goal has an editable reference for your notebook. Use **Key date** to add milestones and deadlines. A speech bubble in each cell adds comments. Both comments and key dates support optional references, emoji and year-goal links. Drag an item to another cell or change its stream in the editor. Each cell lists comments, key dates and goals in that order, sorted by reference within each group. In any notes editor, select lines to make a list, then use Tab and Shift+Tab to organize items into an outline.

Choose **Warning**, **Critical** or a custom color for a comment to flag an issue on the roadmap and in quarterly prints. Choose **Default** to clear its color.

The first run includes sample goals. Use **File → New roadmap** for an empty year. **File → Open files…** opens one or more `.jroadmap` or `.json` backups in separate tabs. Drag a stream, goal, key date or comment to another tab or choose **Save & move…** in its editor.

## Keeping your plan

This development build accepts version 4 backups. It uses a separate storage key and leaves earlier browser data untouched.

Roadmap tries to save changes in the current browser's local storage. Availability and behavior for local HTML files vary. Moving the file, using another browser or clearing storage can make your saved plan unavailable. The browser saves the open tabs together. Use **File → Export…** to choose where to save each changed roadmap. Browsers without a save dialog for pages, such as Firefox and Safari, download it instead. Backups and local data are unencrypted. Keep private plans out of public repositories.

You can also edit `.jroadmap` files directly in VS Code with the [Productivity Apps extension](https://github.com/ivanignatiev/apps.plti.cloud/tree/main/vscode).

- [User guide](USER_GUIDE.md)
- [Backup format and versioning](FORMAT.md)
- [JSON Schema](roadmap.schema.json)

## Build from source

Run `python3 build.py` from the `roadmap-plti-cloud/` directory with Python 3.9 or later. This combines the source files in `src/`, embeds the schema and copies the documentation and license to `dist/`. Edit the source and rebuild to change the distribution.

For the optional DOM tests, use Node.js 22.12 or later and install the test dependency with `npm install --no-save --package-lock=false happy-dom@20.14.6`. Run `node tests/smoke.cjs` and `node tests/outline.cjs` after building. The tests run the distribution in memory and check list formatting, indentation, comments, both tables, side notes, emoji icons, inline edits, visibility, alignment, references, goal moves, dates, notes, reports, validation, reset, export and restore.

Before releasing, open the built file offline in a desktop browser. Check horizontal scrolling at narrow and wide widths, drag goals between rows, format notes, check tasks, reopen an exported backup and preview a printed report. Print the example roadmap in both formats and check that Q1–Q4 occupy four pages with the requested paper size or slide ratio.

## License

[MIT](LICENSE).
