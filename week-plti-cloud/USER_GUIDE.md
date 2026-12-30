# Using Week

## Start a week

1. Run `npm run build`, then open `dist/index.html` in a browser. On first use, the calendar shows an example of a planned week.
2. Select **File → New week**.
3. Choose the first weekday and date. Monday is the default. Changing the weekday picks the nearest matching date. Choosing a date updates the weekday and suggests its ISO week number. Enter your own number from 1 to 53 if needed.
4. Select **Start blank week**. The new week opens in another tab with default categories and the same clock preference. Your previous week stays open.

Click the **Week** number above the calendar to adjust dates without clearing your work. The seven columns stay in order, so a block in the first column stays in the first column even if you change the starting weekday.

To start the schedule over for the same dates, choose **File → Clear blocks**. Use **Save current…** to save a copy if needed, then confirm **Clear blocks**. This removes every block, including its description and occurrence notes. The week number, dates, daily and weekly notes, categories and clock preference stay in place.

## Move blocks between weeks

Choose **File → Load files…** and select one or more `.jweek` or `.json` files. Each valid file opens in its own tab. You can also load another file later. Select a tab to switch weeks.

Drag a block onto a different tab, or open the block and select **Save & move…**. This button saves your edits before opening the move dialog. Pick a destination week and day, then select **Move block**. The app opens the destination week.

- A single occurrence moves independently. Its default day matches the original weekday, even if the two weeks start on different days.
- Select **Move all occurrences** to keep a repeating series together on the same weekdays. Each occurrence keeps its time, description, notes and completion status.
- Week matches categories by name and color and adds missing ones. If the destination would exceed 24 categories, the move stops. Free space there or choose another week.

## Block time

- For an **all-day block**, click the row under a day heading or check **All day** in the block editor. The block stays above the time grid when you scroll. Uncheck **All day** to set a start and end time.
- **Drag** vertically through empty time in one column. The dialog opens with the selected day and interval. A single click or tap selects exactly 15 minutes. On touchscreens, tap and edit the time selectors.
- **Add block** also works without dragging. Pick the day, start and end in the dialog.
- Give the block a name. Open **Category** to see a colored dot beside each label. Use the arrow keys and Enter or click a row to choose a color. Add a description if needed. Press **Add block** to finish.
- Scroll the calendar to reach evening hours. The last slot is 23:45 to 00:00. Use **12h** or **24h** to change the display.
- Click a block to change the day, duration, name, category, status or description. Use **Save changes**. **Cancel** discards your edits. **Delete** asks for confirmation.
- To move a block, drag its center to a different day. Timed blocks also move vertically in 15-minute steps and keep their duration. Hold near the edge of the calendar to scroll. Drop to save, or press Escape to cancel. A repeat can move to any day without another occurrence of the same series.
- To resize, hover over a block and drag its top edge to adjust the start or its bottom edge to adjust the end. The preview snaps to 15-minute increments. Release to save or press Escape to cancel. Resizing changes just that occurrence.
- Check **Done** in the dialog or click the small circle on the calendar. Uncheck it to return to **Planned**.

All-day blocks appear first in reports and count toward completion. Only timed blocks contribute to scheduled hours. Overlapping timed blocks appear side by side. The category totals and reports count the full duration of each block, so overlapping minutes contribute to both totals.

## Repeat a block

Select **Repeat this week** in a new or single block. Its current day is selected. Select any other days in this week, then save. New occurrences start as Planned and copy the description.

For example, select Monday, Wednesday and Friday for a team meeting. Put the agenda in **Description**. Open the Wednesday block, enter the decisions under **Notes for this occurrence** and save. Only Wednesday will show those decisions in the report.

Open any repeated block to edit the selected days. Select a day to add it or deselect a day to remove it. Review the removal notice before saving, as removed occurrences lose their notes. To move one occurrence and keep its notes, change **Day** to an unused day. Turn off **Repeat this week** to keep just the occurrence you opened.

Edits affect one occurrence by default. Check **Apply name, time, category and description to all selected days** to replace those fields throughout the group. Status and occurrence notes stay independent. The delete confirmation lets you remove a single occurrence or the whole group.

## Write notes

The notes panel is beside the calendar on a wide screen and below it on narrow screens. Select **Weekly notes** to open the menu for the week or a day. You can also click a day heading on the calendar. Use the expand icon for a larger writing area. Press Escape to return.

Notes in the panel save as you type. Text in a block dialog is kept when you save the block.

- Use **Aa** for headings, regular text, strikethrough and clearing formatting. The toolbar also offers bold, italic, underline, bulleted lists, numbered lists and checklists.
- Use the checklist icon to start a list. Press Enter for another item. Click a square to check or uncheck it.
- Select text and use the link icon or **Ctrl+K** (**Command+K** on Mac). Type or paste a web address beginning with `https://`, `http://` or `www.`. A space, new line or leaving the editor turns the address into a link.
- Pasted text uses plain formatting. Opening an external link may require a connection.

## Choose colors

In the block editor, open **Category → New category**, enter a name, choose a color and select **Create category**. Week saves the new category immediately and selects it for the block. The category stays available even if you cancel the block.

The category list starts collapsed to leave more room for notes. Hover over a color in the bar or focus it with Tab to see its label and time. Select **Categories** to show or hide all labels, hours and all-day counts. Categories with no timed blocks appear only in the expanded list.

Click the pencil beside **Categories**. Click a color to change it, edit its label or add a new category. Select **Save categories** to update the calendar and reports. Use the trash icon to remove any category, including a default or one already in use. Its blocks keep their times and notes and appear in gray under **Uncategorized**. You can keep up to 24 categories or remove them all. These changes apply to the current plan.

## Review and print

Open **Print** from the planner or weekly report.

- **Print week…** aligns all seven days on a shared time grid. Choose **From** and **Until** in 15-minute steps. The default focus is 08:00–22:00. All-day events appear at the top. Earlier and later events stay visible, with empty hours outside the range removed.
- **Print days (A5)…** lets you tick any dates or **Select all days**. Choose **Print** to place two detailed days side by side on each landscape A4 sheet, in date order. Cut along the dashed line. With an odd number of dates, the last right half stays blank.
- Choose a **date** directly from the menu for a full-page day. Both day formats include descriptions, occurrence notes, categories, statuses and daily notes.

In **Print week…**, expand **Shorten events** to choose individual occurrences. Events entirely outside the focus hours start checked. Checked events keep their title, times, color and completion mark, omit the category name and use up to 30 minutes of grid space. Events starting together stack in one cell. When events overlap, the next start takes priority over the previous event's shading. The printed times show the full duration. These choices apply only to this printout.

For the week overview and A5 days, check that the browser uses **A4**, **Landscape** and **1 page per sheet**. Week already pairs the A5 days. Busy schedules or long notes can continue onto additional sheets.

**Weekly report** shows the current plan with weekly notes, all seven days, daily notes and every block. Return to **Planner** to edit. Reopening the report reflects the changes. Use **Print report** for a paper copy or select a PDF destination in your browser. If the preview lacks color, enable background graphics in print settings.

## Keep and restore plans

This development build opens version 3 plans only. Earlier plans in browser storage remain untouched.

**Saved locally** means the browser accepted all open weeks and the active tab in local storage. Private browsing, clearing site data, renaming or moving the HTML file, and switching browser profiles can affect this storage. Keep the app in one browser tab and use its file tabs to switch weeks.

1. Choose **File → Save…**, then choose a name and folder for the active week. The `.jweek` file is not encrypted. After a move, save both changed weeks. Files that you loaded change only if you choose to replace them. Browsers that do not let pages open this dialog, such as Firefox and Safari, download the file instead. To choose the folder there, turn on the browser setting that asks where to save each file.
2. Use **×** on a tab to close it. Confirming removes that week from browser storage. At least one week stays open.
3. To reuse a saved plan for a different week, load it, click the week number and adjust the date. Save a new copy.

If storage is unavailable or full, keep the page open and use **File → Save…** before closing it. An invalid file will leave your current plan unchanged.
