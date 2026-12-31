# Using Mindmap

Open [Mindmap](https://mindmap.plti.cloud) or the standalone HTML page. The product launch map is an editable example. Click **New map** in the header or choose **File → New blank map**. A new tab opens with only the central topic, ready to rename. Your other maps stay open. Type the central idea and press Enter. Press Tab, type a child idea and press Enter to finish. Press Enter again to start its sibling.

## Capture and organize

- Click a topic to select it and open **Topic details**. Click the background to dismiss the panel. Double-click or press F2 to rename. While editing, Enter commits, Escape cancels and Tab commits and creates a child. Use the arrow keys to move between topics.
- Hover over a topic and click **+** at the side to add a subtopic. Click the bent arrow with a plus just below the topic to insert a sibling after it. The central and floating topics have no siblings.
- **Add topic** adds a child to the selection, or to the central topic when nothing is selected. Its arrow also offers siblings, floating topics and links.
- Double-click empty space to put a floating topic there. Drag it onto another topic to attach it. Alt-drag a branch to detach it.
- Drag a topic to empty space to reposition it with its descendants. Connections follow as you drag. Press Escape before letting go to cancel. Drop on the middle of another topic to make it a child. Drop on the highlighted top or bottom edge to insert before or after a sibling. A branch cannot be its own parent.
- Click **Select** beside Undo and Redo to toggle topics with a mouse click or drag a rectangle over several topics. Click empty space to clear the selection. Click **Select** again or press Escape to return to panning. You can also Shift-click or Ctrl/Command-click topics and Shift-drag the background. Move, recolor, duplicate or delete a selection together. When an ancestor and descendant are both selected the subtree moves once.
- Use Ctrl/Command+C, X and V to copy, cut and paste branches under the current selection. The clipboard is internal to the page. Duplicating with Ctrl/Command+D keeps the same parent. Delete or Backspace removes a branch and its children. The central topic stays.
- Use the minus below the central topic to collapse the whole map. Other branches show a minus on hover or selection. Click the plus and count to reopen. Space toggles a branch. **Outline** shows the same topics in reading order. Edit either view.

## Add detail

Use the buttons above a selected topic, right-click it for more actions or open **Topic details** at the top right.

- In **Topic details**, click the icon beside the title. Choose an emoji, paste one from your system picker and click **Apply**, or click **Clear**. Use Control+Command+Space on macOS or Windows+period on Windows.
- **T** makes a topic a task or removes its task status. Click its checkbox to complete it. A parent task shows a percentage and a progress ring. Each task with no subtasks counts once, including hidden tasks. Click the ring to switch all subtasks together.
- **N** opens the notes editor. Select text and use the formatting buttons for bold, italic, underline or lists. Pasting inserts plain text. Click the note symbol on a topic to return to its notes.
- Use Ctrl/Command+K to add or edit a web address. Click the chain icon on the topic to visit it. Opening a web address may require a connection.
- Select two topics and choose **Relationship** to draw a labeled arrow in selection order. Creating the relationship clears the pair selection. Drag either topic independently and the arrow and label follow. Select both topics again to move them together. Drag the relationship label to reposition it. It follows the curve when you move the topics. Press Escape during a drag to cancel. To restore automatic placement, click the label, check **Reset label position** and click **Apply**.
- Select two or more topics and choose **Summary** to group them with a labeled brace. You can also choose the tool first and click the topics. Click Summary again to finish choosing. Click a map label to change or remove it. The brace wraps the selected topics and all their visible descendants. It adjusts when you move or collapse a branch. Hidden endpoints are omitted from the drawing.

## Layout and navigation

Use **Map style** on the toolbar to choose the default layout, topic shape, border and color scheme. Automatic styling gives the center and main branches rounded boxes and shows deeper topics as text. Explicit topic settings take precedence over map defaults.

Click a topic and use **Topic details** to customize it. For several topics at once, use **Select** or Shift-click them and use the panel button at the top right. The selectors show a preview of each choice. **Inherited** shows the value used when you remove a topic override. **Mixed** means the selected topics have different settings.

- **Branch layout** controls how children are arranged. **Tree chart** indents each level like folders in a file browser. **Org chart** places siblings side by side below the parent. Other layouts are radiant mind map, logic chart, timeline and fishbone. **Inherited** follows the parent or map default. Timeline events and fishbone causes use a logic chart for their details by default.
- **Topic shape** changes the selected topics to rounded boxes, rectangles, capsules, ellipses or leaves. Choose **Inherited** to follow the map style.
- **Topic border** affects only the selected topics. Choose solid, dashed, dotted, double or none. Select **Inherited** to clear the override.
- New children, siblings, floating topics and link topics reuse the last shape and border you chose in **Topic details** for this map. Choosing **Inherited** or changing a map default clears that remembered setting. To clear both for future topics, open **Map style** and click **Reset** next to the new topic settings. Existing topics keep their individual overrides.
- **Branch color** shows the inherited base color. **Inherit** follows the parent, including when you move a topic to a new branch. Deeper levels use progressively lighter shades. Choose a swatch or a custom color to start a new branch color. **Auto** on a main branch uses the map scheme unless you have set an explicit central color. To return to the scheme in that case, set the central color to **Auto** too.
- **Reset positions** removes manual adjustments from the branch.

### Create a color scheme

Open **Map style → Create color scheme**. Name the scheme, then click the swatches or enter six-digit hex colors. Use the arrows to change the order, **Add color** to add another, and the trash icon to remove one. Choose **Save & apply**. Main branches cycle through the colors in order. Individual color overrides stay in place.

Each map stores its named schemes, including inactive ones. Click a scheme to use it or the pencil beside it to edit or remove it. Removing the active scheme switches to Bloom. Undo restores the previous settings.

### Navigate the canvas

Drag the background to pan. Scroll over a point to zoom there, or pinch on a touch screen. On small screens the map opens around the central topic. Use Fit to see the whole map. Click the percentage for actual size, **1** to fit the visible map or **Home** to return to the center. Ctrl/Command+F searches titles, notes, URLs and emoji. Enter and Shift+Enter cycle through matches, opening collapsed branches as needed. Escape closes search. Press **?** for shortcuts.

## Save, recover and share

Mindmap tries to keep open tabs in this browser on this device. Clearing storage, changing browser profiles or moving the HTML file may make that copy inaccessible. If local saving fails, save copies before leaving. Data is unencrypted.

- **File → Save as…** or Ctrl/Command+S saves the active map as a `.jmindmap` file. Choose a folder and name in the system dialog. On browsers without a file picker, enable the browser's option to ask where to save downloads. The page then offers a download. Opening a file does not keep it synchronized with the original on disk.
- **File → Open files…** accepts one or more valid `.jmindmap` or `.json` files. Close a tab only after saving any changes you want to keep.
- **File → Export Markdown…** saves a readable outline with tasks, links, plain text notes, floating topics, relationships and summaries, including collapsed content. Keep the original map for editable styles and positions.
- Undo with Ctrl/Command+Z and redo with Ctrl/Command+Shift+Z. The browser keeps up to 100 map edits per open tab for this session. While typing, normal text undo applies.
- In VS Code, create a **New Mind Map** or open a `.jmindmap` file with Productivity Apps. VS Code owns files, undo, redo and saving. Use the editor toolbar to switch views and the editor menu to export Markdown.
