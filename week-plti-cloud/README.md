# Week

An offline weekly planner. Build the app and open [dist/index.html](dist/index.html) directly in a modern desktop browser. The file contains the entire app, including its icons. It works without a server, network connection or account.

The first visit opens an editable example for the current week. Choose **File → New week → Start blank week** to open a separate blank week. Click or drag in the calendar to add a block. Only the name is required.

- Choose **File → Load files…** to open several `.jweek` or `.json` files. Drag a block to another tab or use **Save & move…** in the block editor.
- Click the all-day row for untimed plans. In the time grid, click for 15 minutes or drag for a longer interval.
- Drag blocks between days, move timed blocks in 15-minute steps, or resize either edge from 06:30 to midnight.
- Add or remove repeat days. Keep separate completion states and meeting notes.
- Format descriptions and weekly or daily notes with lists, links and checklists.
- Create categories directly from a block. Hover over the color bar for hours or expand **Categories** for the full list.
- Print a time-aligned week with adjustable focus hours, two A5 days per A4 sheet, a full-page day or the detailed weekly report.
- Clear all blocks while keeping the dates, notes and categories for the current week.

**Keep a file backup.** Week saves all open plans to browser storage where available. Local file storage depends on the browser, profile and file location. Use **File → Save…** to choose where to save the active week. Browsers without a save dialog for pages, such as Firefox and Safari, download it instead. Save each changed week separately. Files contain plain text, including your notes. This development build uses version 3 plans and leaves older browser data untouched.

You can also edit `.jweek` files directly in VS Code with the [Productivity Apps extension](../vscode/README.md).

[User guide](USER_GUIDE.md) · [File format](FILE_FORMAT.md) · [JSON Schema](week.schema.json) · [MIT license](LICENSE)

## Development

Edit the files in `src/`. Run `npm run build` from the `week-plti-cloud/` directory to generate `dist/index.html`. The build uses only Python's standard library. The generated `dist/` folder is ignored by Git.

| Source | Responsibility |
| --- | --- |
| `template.html`, `style.css`, `icons.js` | Page, print styles and inline SVG |
| `model.js` | Week calculations, example data, validation and categories |
| `editor.js` | Rich text, task lists, links and HTML sanitization |
| `planner.js` | Calendar layout, selection, notes and reports |
| `dialogs.js`, `app.js` | Editing, printing and navigation |
| `web.js` | Website header, file menu and saving |
| `vscode.js` | Commands for the [VS Code extension](../vscode/README.md) |

### Checks

```sh
npm run build
npm install
npm test
```

`npm test` builds the app and tests the generated `dist/index.html`. To check whether an existing build is current, run `python3 build.py --check`. Tests require Node.js 20 or newer and the development dependency Happy DOM. They exercise the generated HTML, all-day blocks, simulated drag selection, moves and resizing, repeat-day edits, category creation and removal, clearing a week, rich notes, report content, JSON round trips and local restore. There are no npm dependencies in the distributed HTML.

For a browser check, open a fresh copy of the HTML offline. Try a reverse drag, format text in each editor, click checklist items, save and reload a week, then inspect the day and week print previews. Check the last slot at 23:45 and a week crossing New Year's Day.

Keep [FILE_FORMAT.md](FILE_FORMAT.md), [week.schema.json](week.schema.json), the validator and the round-trip tests in sync with all persistence changes. Avoid committing exported plans or real notes.
