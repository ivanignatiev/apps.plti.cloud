# Roadmap backup format, version 4

Roadmap stores one calendar year in a UTF-8 JSON object. The exported filename defaults to `Roadmap-YYYY.jroadmap`. Browser storage under `yearline.v4` accepts a single plan as before. For multiple plans or a named file it stores `{"workspace":1,"active":0,"files":[{"name":"…","plan":…}]}` with a zero-based active index. The app validates each plan on restore and writes both sides of a move together. Exports contain only the active plan. A filename carries no data.

[roadmap.schema.json](roadmap.schema.json) is the structural specification and is embedded in the application at build time. Fields are required unless marked optional. Additional fields are rejected. Object key order and indentation have no meaning.

## Root object

| Field | Type | Meaning |
| --- | --- | --- |
| version | integer | Exactly 4 |
| year | integer | Calendar year from 1000 to 9999 |
| notes | string | Year notes as an HTML fragment |
| hiddenMonths | array of integers | Up to 11 distinct months, January = 1 through December = 12 |
| streams | array of stream objects | Row order, top to bottom |
| nextYearRef | integer | Next candidate number for an annual goal reference |
| nextMonthRef | integer | Next candidate number for a monthly goal reference |

## Stream object

| Field | Type | Meaning |
| --- | --- | --- |
| id | string | Stable identifier |
| title | string | Nonblank plain text, also the label for the stream color |
| color | string | Six hexadecimal digits after a leading # |
| icon | string | One emoji or a built-in name from user, work, heart, book, home, star, plane, code, music, money, flag, target |
| notes | string | Stream notes as an HTML fragment |
| goals | array of goal objects | Annual and monthly goals, displayed by reference |
| hidden | boolean | Omit this stream from both matrices when true |
| expanded | boolean | Show this stream’s goals in the second fixed roadmap column when true |
| dates | array of key date objects | Milestones and deadlines in this stream |
| comments | array of comment objects | Informational items in entry order |

The custom schema format `single-emoji` represents one visible Unicode emoji stored directly as a string, such as 🌱 or 🧑🏽‍🚀. Roadmap accepts a pictograph, a joined sequence, a flag or a keycap and checks grapheme boundaries with Intl.Segmenter when available. The upper bound is 128 UTF-16 code units. External validators may treat this custom format as an annotation. Key dates and comments accept the same emoji format.

## Goal object

| Field | Type | Meaning |
| --- | --- | --- |
| id | string | Stable identifier |
| title | string | Nonblank plain text |
| notes | string | Goal details and subtasks as an HTML fragment |
| status | string | `planned` or `done` |
| month | integer or null | Month 1–12, or null for a full-year goal |
| yearGoalId | string or null | ID of a same-stream annual goal, otherwise null |
| ref | string | User-facing reference of 1–16 characters with no whitespace |

References must be unique across goals, key dates and comments, ignoring case. Year-goal links use internal IDs and survive reference edits. Automatic references start at Y01 and M01. Each positive integer counter advances when its suggestion is accepted, skipping codes already in use.

## Key date object

| Field | Type | Meaning |
| --- | --- | --- |
| id | string | Stable identifier |
| title | string | Nonblank plain text |
| kind | string | `milestone` or `deadline` |
| date | string | Valid Gregorian date in the plan year, written YYYY-MM-DD without a time zone |
| description | string | Plain text, possibly empty |
| icon | string | One emoji or one of flag, clock, calendar, star, target, plane, work, book, heart, home, music, code |
| ref | string | Optional reference following the same rules as goal references |
| yearGoalId | string or null | Optional ID of a same-stream annual goal |

The date determines the month column. Dragging to a shorter month clamps the day to that month’s last day when needed. When the year changes, the application updates all dates, mapping February 29 to February 28 if necessary. Key dates appear in the report and are excluded from goal counts.

## Comment object

| Field | Type | Meaning |
| --- | --- | --- |
| id | string | Stable identifier |
| month | integer | Calendar month from 1 through 12 |
| text | string | Nonblank plain text with optional line breaks |
| color | string | Optional highlight color in `#RRGGBB` format. Omit for the default appearance |
| icon | string | Optional single emoji. Omit to use the speech bubble |
| ref | string | Optional reference following the same rules as goal references |
| yearGoalId | string or null | Optional ID of a same-stream annual goal |

The containing stream and the month locate a comment. A cell may contain any number of comments. Moving a comment retains its ID and color. The Warning and Critical presets use `#ed9500` and `#df3434` respectively. The quarterly print layout includes colored comments. The report includes all comments. Comments have no completion status.

## Invariants and derived data

Cells display comments, key dates and goals in that order. Each group sorts by its own reference, ignoring case and comparing digit sequences numerically. Unreferenced entries follow referenced entries. Unreferenced comments retain array order and unreferenced key dates sort chronologically. An omitted or null yearGoalId means no link.

Stream, goal, key date and comment IDs share a single namespace. Each ID must be unique in the file and contain 1–80 ASCII letters, digits, hyphens or underscores. Annual goals must have a null yearGoalId. A monthly goal, key date or comment can only link to an annual goal in the same stream. The importer checks uniqueness and references before opening a tab. Across files, conflicting IDs are regenerated and links within the moved group follow the new IDs. Conflicting references receive the next available annual or monthly code.

The containing stream defines ownership. A move across streams removes old links, including incoming links to an annual goal. Deleting a stream removes its goals, dates and comments. Deleting a year goal clears incoming links and retains the linked items and their references. A change to a monthly goal or subtask never changes its parent's status.

Goals use month or year precision. Key dates use day precision. The app has no separate weekly or hourly time blocks. Quarter groups, month illustrations, progress counts and report text are derived from the plan. The highlighted goal, notes panel visibility, active view, scroll position and unsubmitted form edits are temporary.

## Note markup

An empty string means no notes. The reader rebuilds supported formatting from text and the following elements, dropping scripts, embedded media, unsupported styling and event attributes.

- Blocks include p, div, br, h1, h2, h3 and blockquote.
- Inline emphasis includes b, strong, i, em, u, s and strike.
- Lists use ul, ol and li. A checklist uses `<ul class="tasks">`. A checked item has `data-checked="true"` on its li. Absence means unchecked. A nested list is a child of its parent li. Each nested checklist uses its own tasks class. Checked states are independent at every level.
- Links use an a element with an HTTP, HTTPS or mailto href. A www address is normalized to HTTPS. The app may link plain web addresses and regenerate safe link attributes.

Equivalent HTML may be normalized during editing or import. For interoperable backups, use the supported markup only.

## Example

```json
{
  "version": 4,
  "nextYearRef": 2,
  "nextMonthRef": 2,
  "year": 2027,
  "notes": "<p>Review progress each month.</p>",
  "hiddenMonths": [1],
  "streams": [
    {
      "id": "learning",
      "hidden": false,
      "expanded": true,
      "comments": [{"id":"club-note","month":3,"text":"The library is closed on Sundays.","color":"#ed9500","icon":"📌","ref":"I2","yearGoalId":"annual-1"}],
      "dates": [{"id":"start","title":"Book club","kind":"milestone","date":"2027-03-15","description":"Meet at the library","icon":"📚","ref":"D1","yearGoalId":"annual-1"}],
      "title": "Learning",
      "color": "#df8b16",
      "icon": "📚",
      "notes": "",
      "goals": [
        {
          "id": "annual-1",
          "ref": "Y01",
          "title": "Read 12 books",
          "notes": "",
          "status": "planned",
          "month": null,
          "yearGoalId": null
        },
        {
          "id": "march-1",
          "ref": "READ-3",
          "title": "Finish the novel",
          "notes": "<ul class=\"tasks\"><li data-checked=\"true\">Borrow a copy</li></ul>",
          "status": "done",
          "month": 3,
          "yearGoalId": "annual-1"
        }
      ]
    }
  ]
}
```

## Maintenance

Version 4 adds the required comments array to each stream and documents nested lists. Older version 4 files without optional item fields remain valid. Earlier builds may reject files with new fields or emoji key dates. This build rejects earlier backup versions and leaves their storage keys untouched. When changing stored fields or semantics, update the schema, this document, the reader and writer, and the round-trip tests together. Increment the version for incompatible changes. Provide an explicit migration or reject unsupported versions without replacing the active plan. Rebuild the distribution with `python3 build.py`.
