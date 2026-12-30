# Week plan format, version 3

A plan is a UTF-8 JSON object representing one seven-day period. **Save…** suggests the name `week-YYYY-MM-DD-week-N.jweek`. The filename is informational. Browser storage under `weekflow.plan.v3` accepts a single plan as before. For multiple plans or a named file it stores `{"workspace":1,"active":0,"files":[{"name":"…","plan":…}]}` with a zero-based active index. The app validates each plan on restore and writes both sides of a move together. Exports contain only the active plan.

[week.schema.json](week.schema.json) describes the structure as JSON Schema. The app also checks rules that a schema cannot express: `end` is after `start`, each `id` is unique, `category` exists and a series has at most one block on each day.

## Example

```json
{
  "version": 3,
  "start": "2026-12-14",
  "number": 51,
  "hour12": false,
  "categories": [
    { "name": "Meetings", "color": "#9271e9" }
  ],
  "weekly": "<b>Finalize plans</b>",
  "daily": ["", "", "Send the minutes", "", "", "", ""],
  "blocks": [
    {
      "id": "meeting-mon",
      "day": 0,
      "allDay": false,
      "start": 540,
      "end": 585,
      "title": "Project meeting",
      "category": 0,
      "description": "<ul class=\"tasks\"><li>Review milestones</li></ul>",
      "series": "meeting",
      "notes": "Bring the estimates",
      "done": true
    },
    {
      "id": "meeting-wed",
      "day": 2,
      "allDay": false,
      "start": 540,
      "end": 585,
      "title": "Project meeting",
      "category": 0,
      "description": "<ul class=\"tasks\"><li>Review milestones</li></ul>",
      "series": "meeting",
      "notes": "Decide on dates",
      "done": false
    },
    {
      "id": "offsite",
      "day": 3,
      "allDay": true,
      "start": null,
      "end": null,
      "title": "Team offsite",
      "category": 0,
      "description": "",
      "series": null,
      "notes": "",
      "done": false
    }
  ]
}
```

## Plan fields

All listed fields are required. Optional writing areas use an empty string when blank.

| Field | Type and meaning |
| --- | --- |
| `version` | Integer 3. Earlier formats are unsupported. |
| `start` | Gregorian calendar date in `YYYY-MM-DD` form, from 1000-01-01 through 9999-12-25. Defines day 0 and the first weekday. Days 1 through 6 are successive calendar dates. |
| `number` | Integer from 1 to 53. An independent display label. The editor suggests the ISO week number of the first date. |
| `hour12` | Boolean. True selects the 12-hour clock. False selects 24-hour time. |
| `categories` | Ordered array of 0–24 objects. Each has a nonblank string `name` of at most 48 UTF-16 code units and a `color` string containing `#` followed by six hexadecimal RGB digits. |
| `weekly` | Rich text for the week. |
| `daily` | Array of exactly seven rich-text strings indexed from day 0 to day 6. |
| `blocks` | Array of block objects. May be empty. Order has no effect on the scheduled times. |

## Block fields

| Field | Type and meaning |
| --- | --- |
| `id` | Unique string within the plan. Identifiers contain 1–80 ASCII letters, digits, underscores or hyphens. |
| `day` | Integer index 0–6 relative to the plan's first date. |
| `allDay` | Boolean. True places this block in the all-day row. Both time fields must be null. |
| `start` | Null for all-day blocks. Otherwise integer minutes after local midnight, from 390 through 1425 inclusive, divisible by 15. |
| `end` | Null for all-day blocks. Otherwise integer minutes after local midnight, greater than start, at most 1440, divisible by 15. The end is exclusive. 1440 represents midnight at the end of the selected day. |
| `title` | Nonblank plain text of at most 200 UTF-16 code units. |
| `category` | Zero-based integer index into `categories` or null for Uncategorized. Removing a category sets affected blocks to null and remaps the remaining indices. |
| `description` | Rich text for this block. |
| `series` | Null for a single block or an identifier with the same syntax as `id`. Equal series identifiers link occurrences for group updates. At most one occurrence per day is allowed in a series. |
| `notes` | Rich text dedicated to this occurrence. |
| `done` | Boolean. True means Done. False means Planned. |

Times are wall-clock values. No time zone conversion is applied. Overlaps are allowed. Each repeat is fully materialized as a block in this file. There is no recurrence rule that can generate dates outside the week. The description is copied when creating repeats. Status and occurrence notes stay separate.

## Rich text and import behavior

Rich text is a JSON string containing an HTML fragment. Escape literal markup as HTML entities and apply JSON string escaping. The importer rebuilds permitted elements and strips unsupported attributes.

- Text elements include `b`, `strong`, `i`, `em`, `u`, `s`, `strike`, `br`, `div`, `p`, `h2`, `h3`, `blockquote`, `pre` and `code`.
- Lists use `ul`, `ol` and `li`. A checklist is `<ul class="tasks">`. A checked item is `<li class="complete">`.
- Links use `a` with an HTTP, HTTPS or mailto `href`. Web addresses beginning with `www.` get an HTTPS prefix. The importer sets `target="_blank"` and `rel="noopener noreferrer"`.
- Some browser-generated spans are normalized to bold, italic or underlined text. Scripts, styles, embedded resources and event attributes are excluded. Rich text may change representation during normalization.

Unknown object properties are discarded on import. Invalid required data or unsupported versions are rejected before opening a tab. The file contains no credentials, encryption or external attachments supplied by the app. Treat its contents as private.

## Version 3 behavior

The app reads only `weekflow.plan.v3` and leaves older storage keys untouched. All-day blocks count toward completion and appear before timed blocks in reports. Only timed blocks contribute to scheduled hours. Dragging within a week changes one occurrence and preserves its ID, category, notes and completion state. Across weeks, conflicting IDs are regenerated and category indices are mapped by name and color. A moved series gets a new series ID. Editing repeat days preserves the IDs and notes of retained occurrences. New days get new IDs, empty occurrence notes and Planned status. The last occurrence in a group becomes a single block with a null series.

## Maintenance

Update this document, the example, `week.schema.json`, `src/model.js` validation, editor normalization and the round-trip tests together whenever persisted data changes. For an incompatible change, increment `version` and document migration or explicit rejection of older plans. Regenerate `dist/index.html` with `npm run build`.

| Version | Changes |
| --- | --- |
| 3 | Added the required allDay flag and nullable start and end times. |
| 2 | Empty category lists and null category references are supported. Each series has unique day indices. |
| 1 | Initial single-week format with categories, materialized repeats, notes, statuses and time display preference. |
