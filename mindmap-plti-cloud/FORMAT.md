# Mindmap file format

A `.jmindmap` file contains a single UTF-8 JSON object. The current version is 1. This is a complete example.

```json
{
  "version": 1,
  "layout": "radiant",
  "shape": "rounded",
  "palette": ["#9362ee", "#438bf2", "#12b59a"],
  "schemes": [
    { "name": "Lagoon", "colors": ["#9362ee", "#438bf2", "#12b59a"] }
  ],
  "newTopic": { "shape": "pill", "border": "dashed" },
  "nodes": [
    { "id": "root", "parent": null, "title": "Field trip", "emoji": "🏔️" },
    { "id": "prep", "parent": "root", "title": "Preparation", "todo": false, "layout": "tree", "border": "dashed", "shape": "pill" },
    { "id": "pack", "parent": "prep", "title": "Pack water", "todo": true, "color": "inherit" },
    { "id": "tickets", "parent": "prep", "title": "Buy tickets", "todo": false },
    { "id": "route", "parent": "root", "title": "Route", "notes": "<b>Start early</b>" },
    { "id": "idea", "parent": null, "title": "Backup plan", "x": 0, "y": 240 }
  ],
  "relationships": [
    { "from": "tickets", "to": "route", "label": "Depends on", "labelX": 40, "labelY": -20 }
  ],
  "summaries": [
    { "ids": ["pack", "tickets"], "label": "Before departure" }
  ]
}
```

The five required fields are `version`, `palette`, `nodes`, `relationships` and `summaries`. The optional top-level `layout`, `shape` and `border` fields use the same values as their topic equivalents. They set defaults for the entire map. Omitting them gives a radiant map with automatic topic shapes and borders. The included JSON Schema defines the allowed fields, types and bounds. Unknown fields and other versions are rejected.

- `palette` contains 1–12 six-digit hexadecimal CSS colors. Central branches cycle through the palette in sibling order unless the central topic has a custom color.
- Optional `schemes` stores an array of custom color schemes. Each has a nonblank `name` and a `colors` array with the same constraints as `palette`. The current colors are always in `palette`, even when no named scheme matches.
- Optional `newTopic` contains the last explicit `shape` and/or `border` selected for new topics. Each omitted property follows the map default. The editor copies these fields when creating a topic. They do not change existing topics.
- `nodes` is a nonempty array. The order of nodes with the same parent is their display order. A parent can appear later in the file.
- Every topic requires a unique `id` (1–80 ASCII letters, digits, underscores or hyphens), a `parent` and a nonblank plain text `title`. The topic with id `root` is the central topic and must have a null parent. Other null parents denote floating topics. All other parents must reference existing IDs. Cycles are invalid.
- `relationships` contains objects with `from`, `to` and `label`. The endpoints must be two distinct existing IDs. The plain text label can be empty. Optional `labelX` and `labelY` are offsets from the point halfway along the quadratic Bézier parameter (t = 0.5), in unscaled canvas pixels, positive right and down. Both have a range of ±10,000,000. Omit both to place the label automatically and avoid overlaps. If only one offset is set, the other is zero.
- `summaries` contains objects with a nonblank plain text `label` and an `ids` array of at least two distinct existing topic IDs.

## Optional topic fields

| Field | Meaning when present |
| --- | --- |
| `emoji` | One system emoji, including joined sequences and flags. The editor checks the custom `single-emoji` format. |
| `notes` | HTML string. The editor keeps text, b, strong, i, em, u, s, div, p, br, ul, ol and li. It removes attributes. |
| `url` | An absolute web address beginning with lowercase HTTP or HTTPS followed by a colon and two slashes. No spaces or angle brackets. |
| `todo` | Boolean completion of a task. Omit for an ordinary topic. If descendants have tasks, displayed completion is computed from all descendant tasks without subtasks. |
| `collapsed` | True hides descendants. Defaults to false. |
| `color` | Six-digit hexadecimal branch override, such as `#2675da`, or `inherit` for the parent’s base color. Omission uses the automatic color, which follows the parent below the first level. On a parentless topic, `inherit` acts like omission. |
| `layout` | One of `radiant`, `logic`, `tree` (indented hierarchy), `org` (top-down organization chart), `timeline`, `fishbone`. Applies to children and is inherited. Timeline and fishbone use a logic chart for event and cause details by default. The map default is radiant. |
| `shape` | One of `rounded`, `rectangle`, `pill` (capsule), `ellipse`, `leaf`. Overrides the map default for this topic only. |
| `border` | One of `none`, `solid`, `dashed`, `dotted`, `double`. Overrides the map default for this topic only. |
| `side` | Horizontal direction, −1 for left or 1 for right. Normally assigned automatically. |
| `x`, `y` | Offsets in unscaled canvas pixels, positive right and down. Floating and central coordinates are relative to the map origin. Others are relative to automatic placement. Each defaults to 0 and must be within ±10,000,000. |

Graph integrity and URL parsing are checked by the app and command-line validator after schema validation. View, selection, zoom, tabs and undo history are outside the file.

## Maintenance

The [JSON Schema](mindmap.schema.json) is embedded by the build. When changing it, update the schema subset interpreter in [model.js](src/model.js), this example, the extension schema tests and the migration policy together. The browser workspace wrapper is private local storage data. Export one map at a time.
