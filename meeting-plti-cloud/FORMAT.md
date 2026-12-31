# Meeting file format, version 1

A `.jmeeting` file holds one meeting as UTF-8 JSON. Use two spaces for indentation. The [JSON Schema](meeting.schema.json) describes the structure. All fields in the example are required. Unknown fields are rejected. An empty file in VS Code starts a blank meeting.

```json
{
  "format": "plti-meeting",
  "version": 1,
  "title": "Launch review",
  "description": "Review the <b>release checklist</b>.",
  "date": "2027-01-15",
  "start": "10:00",
  "duration": 30,
  "agenda": [
    { "title": "Readiness", "target": 5, "depth": 0, "elapsed": 240000, "covered": true },
    { "title": "Test results", "target": 15, "depth": 1, "elapsed": 60000, "covered": false },
    { "title": "Next steps", "target": 10, "depth": 0, "elapsed": 0, "covered": false }
  ],
  "current": 1,
  "removedTime": 0,
  "minutes": {
    "information": "The release candidate is ready.",
    "decisions": "",
    "actions": "<ul><li>Send the test report</li></ul>",
    "next": "",
    "misc": ""
  }
}
```

## Schedule and agenda

- Keep `format` equal to `"plti-meeting"` and `version` equal to the number `1`.
- `date` is a local calendar date in `YYYY-MM-DD` form, with years 0001 through 9999. Use 24-hour local `HH:MM` for `start`, or `null` to specify only a duration. The end time can fall on the next day.
- `duration` and each `target` are whole minutes from 1 through 1440. Each row, including a parent, has its own budget. Totals can differ from the planned duration.
- List items in display order. Top-level items have `depth` 0. Put children immediately after their parent. A row can go at most one level deeper than the previous row and can return to any shallower level. The app computes the numbering.
- `covered` is a boolean. `current` is the zero-based index of an uncovered item. Use `-1` exactly when the agenda is empty or all items are covered. Update the index after moving or removing rows. The app and command-line validator check the index and depth relationships in addition to the schema.
- `elapsed` and `removedTime` are nonnegative whole **milliseconds** up to 9007199254740991. The meeting clock adds all rows’ elapsed times to the time already spent on deleted rows (`removedTime`). Overtime is valid. For a new meeting set all times spent to zero and all `covered` flags to false.

## Text and minutes

The title, description, item titles and all five minutes fields are HTML strings. Use `""` for an empty field. Escape literal ampersands and angle brackets as `&amp;`, `&lt;` and `&gt;`.

The meeting title is one line. Inline formatting supports `b`, `strong`, `i`, `em`, `u`, `s`, `strike` and `a` with an HTTP, HTTPS or mailto link. Other fields also allow `br`, `div`, `p`, `ul`, `ol`, `li` and `blockquote`. The editor cleans imported markup and rebuilds link attributes.

Keep all five sections of `minutes`. Use `information` for updates, `decisions` for agreements, `actions` for tasks and owners, `next` for follow-up steps and `misc` for other notes.

## Snapshots

Web exports add two optional fields. `savedAt` is the UTC export time in `YYYY-MM-DDTHH:mm:ss.sssZ` form. `running` records whether the timer was running at export. Both describe only that snapshot and are discarded on import. Reopening always starts paused at the saved elapsed times. Version 1 backups named `.json` can be opened in the web app or renamed to `.jmeeting` for VS Code.
