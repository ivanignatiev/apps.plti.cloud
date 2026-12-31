# Productivity Apps

Plan your work in dedicated visual editors, stored as plain files next to your projects.

| App | Files | Use it to |
| --- | --- | --- |
| **Week** | `*.jweek` | Plan a week with time blocks, categories, notes and reports |
| **Roadmap** | `*.jroadmap` | Plan a year with streams, monthly goals, key dates and year goals |
| **Mindmap** | `*.jmindmap` | Brainstorm, organize topics, connect ideas and export Markdown |
| **Meeting** | `*.jmeeting` | Plan an agenda, time the discussion, record minutes and print a report |

Everything runs offline. There is no account, telemetry or network access.

## Get started

1. Run **File → New File…** and choose **New Week Plan**, **New Roadmap**, **New Mind Map** or **New Meeting**. You can also run these commands from the Command Palette.
2. Choose where to save the file. It opens as a blank plan in its own editor tab.
3. Edit the plan. Save, undo, redo, Auto Save, Hot Exit and Git work as they do for any other file.

You can also create an empty file in the Explorer and give it a name that ends in `.jweek`, `.jroadmap`, `.jmindmap` or `.jmeeting`. It opens as a blank plan, map or meeting.

## Commands

Use the buttons at the top right of the editor. The **…** menu and the Command Palette list the rest.

| App | Buttons | More commands |
| --- | --- | --- |
| Week | Planner, Weekly Report, Add Block | Print…, Week Settings…, Switch 12/24-Hour Time, Clear Blocks… |
| Roadmap | Roadmap, Year Goals, Report | Print…, Roadmap Settings… |
| Mindmap | Mind Map, Outline, Add Topic | Fit to Screen, Map Style…, Export Markdown… |
| Meeting | Workspace, Meeting Report, Add Agenda Item | Print Report…, Reset Timers…, Clear Agenda…, Clear Minutes… |

The editor tab and status bar show the week number, roadmap year, topic count or meeting date. Click the status bar text to change the week or year, fit the map or return to the meeting workspace.

In Mindmap, double-click to rename a topic. Tab adds a child and Enter adds a sibling. Use Select to click several topics or drag a selection rectangle, then move them together or use Relationship and Summary. Drag a relationship label to reposition it. Click a topic to edit its emoji, shape, border, branch layout or color in Topic details. New topics reuse the latest shape and border. Map style lets you reset these choices, set defaults and create named color schemes. The selectors preview each option and show inherited values. Export Markdown opens a Save As dialog for the entire outline.

In Meeting, press Enter to add a topic, Tab to indent and Shift + Enter for a new line. Set a target in minutes for each item. **Start meeting** runs both clocks. **Next item** marks the topic covered. Save to capture the elapsed times and minutes. Reopened meetings start paused.

## Print or save a PDF

In Week or Roadmap, run **Print…** and choose a layout. In Meeting, run **Print Report…**. The page opens in your default browser with the print dialog ready, because VS Code editors cannot print. The temporary copy is deleted when VS Code closes.

If the page opens in another program, set a web browser as the default app for `.html` files.

## Work with AI agents

The extension includes a **productivity-apps** agent skill. It teaches agents to create and edit `.jweek`, `.jroadmap`, `.jmindmap` and `.jmeeting` files and to check them with the same rules as the editors. For example, ask: *"Plan my week from these notes"* or *"Create a 2027 roadmap for the product team"*.

Recent versions of VS Code offer the skill to their chat agent automatically. For another agent, copy the folder `skills/productivity-apps` from the installed extension to the place where that agent looks for skills, such as `.claude/skills` or `.agents/skills` in your project. To find the installed extension, run **Extensions: Open Extensions Folder**. The check needs Node.js.

## Good to know

- Files contain readable, unencrypted JSON, including your notes. Take care before you commit private plans to a shared repository.
- To see the JSON, right-click the file and choose **Open With… → Text Editor**.
- If a file is not valid, for example after a merge conflict, the editor shows the first problem, offers to open the file as text and leaves it unchanged.
- If the file changes outside the editor while a dialog is open, the dialog closes and the new content is shown.
- The apps use a light palette with every VS Code theme.
- You cannot drag items from one open plan to another.
- If you have a plan saved as `.json` from the web app, rename it to `.jweek`, `.jroadmap`, `.jmindmap` or `.jmeeting`.

## License

MIT. The license text is included with the extension.
