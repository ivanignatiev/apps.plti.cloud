---
name: productivity-apps
description: Create, edit and check .jweek weekly plans, .jroadmap yearly roadmaps, .jmindmap mind maps and .jmeeting agendas and minutes for the Productivity Apps VS Code extension. Use when the user asks to plan a meeting, record minutes, brainstorm or structure ideas in a mind map, plan a week, schedule time blocks, build a yearly roadmap, set goals, milestones or deadlines, turn notes, tasks or a calendar into a plan, or change an existing .jweek, .jroadmap, .jmindmap or .jmeeting file.
---

# Productivity Apps files

All file types are plain JSON that the user opens in a visual editor.

| File | Holds | Format |
| --- | --- | --- |
| `*.jweek` | Seven days of time blocks, categories and notes | [references/week.md](references/week.md) |
| `*.jroadmap` | One year of streams, year goals, monthly goals, key dates and comments | [references/roadmap.md](references/roadmap.md) |
| `*.jmindmap` | Topics, branches, relationships and summaries | [references/mindmap.md](references/mindmap.md) |
| `*.jmeeting` | Meeting details, timed agenda and minutes | [references/meeting.md](references/meeting.md) |

Use a meeting for a timed agenda and its minutes. Use a mind map for brainstorming. Use a week for things with a day or time. Use a roadmap for things with a month or a date in a longer plan. If the user wants several weeks, create one file for each week.

## Workflow

1. Read the format reference for the file type. It has a complete example and every field.
2. If the file exists, read it first and change only what the user asked for. Keep all existing `id`, `series`, `ref` and `yearGoalId` values, because items link to each other through them.
3. Write JSON with two-space indentation and no comments.
4. Check every file you wrote. Run this from the folder of this skill, with full paths to the files:

   ```sh
   node scripts/validate.cjs /path/to/plan.jweek /path/to/plan.jroadmap /path/to/ideas.jmindmap /path/to/sync.jmeeting
   ```

   It prints `OK` or the first problem with its location. Fix the problem and run it again until every file is `OK`. Without Node.js, compare the file with the rules below and tell the user that you could not run the check.
5. Tell the user which file to open.

If the user already has the file open with unsaved changes, ask them to save it before you write.

An empty file is valid. It opens as a blank plan, map or meeting.

## Rules for all files

- Every field in the reference is required unless it is marked optional. Use `""`, `[]` or `null` for empty values. Do not leave the field out.
- Use short, readable identifiers with letters, digits, hyphens or underscores, such as `standup-mon`. Each `id` must be unique in the file.
- Meeting titles and agenda topics support HTML. Other apps use plain text titles. Notes and week descriptions are HTML, not Markdown. Write `<b>`, `<ul><li>` and `<div>`, and escape `&`, `<` and `>` in ordinary text.
- Do not invent commitments, dates or progress. Ask, or leave the item out. Set items as done only if the user says so.

Planner checklist formats:

| Type | Checklist with one checked item |
| --- | --- |
| `.jweek` | `<ul class="tasks"><li class="complete">Done</li><li>Open</li></ul>` |
| `.jroadmap` | `<ul class="tasks"><li data-checked="true">Done</li><li>Open</li></ul>` |

## Week rules

- [references/week.schema.json](references/week.schema.json) defines the structure.
- `start` is the date of day 0, usually a Monday. `day` counts from 0 to 6 from that date. It is not a weekday number.
- `number` is the week number shown to the user. Calculate the ISO week from the date with a tool, for example `date -j -f %Y-%m-%d 2026-12-28 +%V` on macOS or `date -d 2026-12-28 +%V` on Linux. Do not guess it.
- Times are minutes after midnight in steps of 15, from 390 (06:30) to 1440 (midnight). 09:00 is 540 and 13:30 is 810. Use an all-day block, with `start` and `end` set to `null`, for anything without a time.
- Schedule nothing before 06:30. Put it in the notes or ask the user.
- `category` is a position in `categories`, starting at 0. If you remove or reorder categories, update every block.
- There is no repeat rule. For something that repeats, add one block for each day with its own `id` and the same `series`. Use `null` for a block that does not repeat.

Default categories: Deep work `#16b398`, Meetings `#9271e9`, Personal `#f39546`, Health `#ec729a`, Learning `#4d98ed`, Errands `#dbac37`.

## Roadmap rules

- Unknown fields are rejected, so add only fields from the reference. [references/roadmap.schema.json](references/roadmap.schema.json) defines the structure.
- A goal with `"month": null` is a year goal. A goal with a month from 1 to 12 is a monthly goal.
- To link a monthly goal, key date or comment to a year goal, set `yearGoalId` to the `id` of a year goal in the same stream. Year goals always have `"yearGoalId": null`.
- Every goal needs a `ref`. Number year goals `Y01`, `Y02` and monthly goals `M01`, `M02` across all streams. No two items can share a `ref`.
- Set `nextYearRef` and `nextMonthRef` to the number after the highest one used, for example 4 after `Y03`.
- Key dates must fall in the `year` of the file.
- Set `hidden` to `false`, `expanded` to `false` and `hiddenMonths` to `[]` unless the user asks for something else.
- Three to five streams with a few year goals each are easier to read than many small ones.

Stream colors: `#8756dc`, `#367be5`, `#18996c`, `#df8b16`, `#e6638a`, `#16a6b0`, `#e5623c`, `#7166d9`, `#577187`.

## Mindmap rules

- Read [references/mindmap.md](references/mindmap.md) and [references/mindmap.schema.json](references/mindmap.schema.json). Use version 1 and include both relationship and summary arrays even when empty.
- Include exactly one topic with ID `root` and null parent. Other null parents are floating topics. Reference existing IDs, avoid parent cycles and keep siblings in display order.
- Omit `todo` for ordinary topics. False denotes an unfinished task. Parent progress comes from terminal tasks. Omit optional fields when unused.
- Use one emoji per topic at most. Use only the note tags in the format reference. Links go in the topic URL field.

## Meeting rules

- Follow [references/meeting.md](references/meeting.md) and [references/meeting.schema.json](references/meeting.schema.json). Use `format` equal to `"plti-meeting"` and version 1. Include all five minutes fields even when empty.
- Use whole minutes for `duration` and `target`, milliseconds for `elapsed` and `removedTime`. Keep recorded times when editing. New items start uncovered with zero elapsed time.
- The first depth is 0. Increase depth by at most one per item. Every item has its own target, including parents.
- Keep `current` pointing at an uncovered item by zero-based index. Use -1 only for an empty or fully covered agenda. Omit the optional web snapshot fields when creating a file.
