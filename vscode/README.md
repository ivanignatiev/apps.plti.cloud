# Productivity Apps

Plan your work in dedicated visual editors, stored as plain files next to your projects.

| App | Files | Use it to |
| --- | --- | --- |
| **Week** | `*.jweek` | Plan a week with time blocks, categories, notes and reports |
| **Roadmap** | `*.jroadmap` | Plan a year with streams, monthly goals, key dates and year goals |

Everything runs offline. There is no account, telemetry or network access.

## Get started

1. Run **File → New File…** and choose **New Week Plan** or **New Roadmap**. You can also run these commands from the Command Palette.
2. Choose where to save the file. It opens as a blank plan in its own editor tab.
3. Edit the plan. Save, undo, redo, Auto Save, Hot Exit and Git work as they do for any other file.

You can also create an empty file in the Explorer and give it a name that ends in `.jweek` or `.jroadmap`. It opens as a blank plan for the current week or year.

## Commands

Use the buttons at the top right of the editor. The **…** menu and the Command Palette list the rest.

| App | Buttons | More commands |
| --- | --- | --- |
| Week | Planner, Weekly Report, Add Block | Print…, Week Settings…, Switch 12/24-Hour Time, Clear Blocks… |
| Roadmap | Roadmap, Year Goals, Report | Print…, Roadmap Settings… |

The editor tab and the status bar show the week number or the roadmap year. Click the status bar text to change the week or year.

## Print or save a PDF

Run **Print…** and choose a layout. The page opens in your default browser with the print dialog ready, because VS Code editors cannot print. The temporary copy is deleted when VS Code closes.

If the page opens in another program, set a web browser as the default app for `.html` files.

## Work with AI agents

The extension includes a **productivity-apps** agent skill. It teaches agents to create and edit `.jweek` and `.jroadmap` files and to check them with the same rules as the editors. For example, ask: *"Plan my week from these notes"* or *"Create a 2027 roadmap for the product team"*.

Recent versions of VS Code offer the skill to their chat agent automatically. For another agent, copy the folder `skills/productivity-apps` from the installed extension to the place where that agent looks for skills, such as `.claude/skills` or `.agents/skills` in your project. To find the installed extension, run **Extensions: Open Extensions Folder**. The check needs Node.js.

## Good to know

- Files contain readable, unencrypted JSON, including your notes. Take care before you commit private plans to a shared repository.
- To see the JSON, right-click the file and choose **Open With… → Text Editor**.
- If a file is not valid, for example after a merge conflict, the editor shows the first problem, offers to open the file as text and leaves it unchanged.
- If the file changes outside the editor while a dialog is open, the dialog closes and the new content is shown.
- The apps use a light palette with every VS Code theme.
- You cannot drag items from one open plan to another.
- If you have a plan saved as `.json` from the web app, rename it to `.jweek` or `.jroadmap`.

## License

MIT. The license text is included with the extension.
