# Meeting user guide

## Plan a meeting

1. Open `index.html`. The first visit shows an editable weekly team sync. Choose **New meeting** for a blank meeting in a separate tab.
2. Click the title and description to edit them. Press Enter in the title to move to the description.
3. Click the date to open the calendar. Select a day or **Today** to save it immediately. Use the month arrows to browse, or use the keyboard arrow keys and press Enter to select a day. Escape closes the calendar without changing the date.
4. Click the clock beside the date. Choose **Start and end times** or **Total duration**. Enter the values and choose **Apply**. An end time at or before the start is on the following day. The schedule sets a time budget. Start the clock yourself when the meeting begins.
5. Click the first topic to edit it. Set each target by clicking the number in the **Target** column. Press Enter or click outside the field to commit. Use whole minutes from 1 to 1,440.

### Build the outline

| Action | How to do it |
| --- | --- |
| Add a sibling | Press Enter in a topic. Text after the cursor moves to the new item. Existing subitems stay with their parent. |
| Start a new line in the same topic | Press Shift + Enter. Both lines share the same number, target and timer. |
| Add a nested item | Press Enter at the end of a topic, then Tab. You can also use **… → Add subitem** on the parent. |
| Indent a branch | Press Tab. A preceding item at the same level is required. |
| Move a branch out one level | Press Shift + Tab. |
| Append a top-level topic | Click **Add item** below the agenda. |
| Reorder a topic and its subitems | Drag its dotted handle above or below a destination, or use **… → Move up** or **Move down**. |
| Remove a branch | Use **… → Delete item**. Backspace removes an empty, untimed leaf. |
| Leave a topic editor | Press Escape. You can then use Tab to move through controls. |

Numbering updates as you edit. For example, the first child of item 2 is 2.1, and its first child is 2.1.1. **Every row has its own target**, including parent rows. A 5-minute overview followed by two 10-minute subitems uses 25 minutes.

Check the planned total above the agenda. A green check means the targets match the meeting duration. If they differ, adjust individual targets or choose **Fit agenda to time** before starting. Review the proposed changes, then choose **Apply targets**. The app allocates whole minutes and keeps at least one minute per row. If there are more rows than available minutes, shorten the outline or increase the meeting duration.

## Run the discussion

**Start meeting** starts the current item and the meeting clock together. Both display time remaining. The agenda shows time already spent. The clocks include time spent in the background while running. **Pause** stops both clocks and **Resume** continues them.

- **Blue** marks the current item. The play or pause symbol on that row controls timing.
- **Green with a check** marks a covered item. A gray circle marks an open topic.
- **Amber** indicates the final 20% of a target, up to five minutes before the limit.
- **Red** indicates overtime. The clock switches to a plus sign and counts up. The current item's warnings tint the entire agenda. The meeting clock has its own warning.

Use **Next item** when a topic is covered. Its elapsed time stays on the row. The next open topic becomes current and timing continues if it was running. If you skipped topics, the app returns to them before finishing. On the last open topic, **Finish meeting** covers it and stops timing.

To change topics without marking the current one covered, click another row's circle or use **… → Make current**. Click a covered check to reopen that item. Previous elapsed time is retained. Deleting a timed topic keeps its spent time in the meeting total and identifies that time in the report.

The projected finish compares elapsed time plus the unused targets of open items with the meeting duration. For example, covering a 10-minute item in 6 minutes puts you 4 minutes ahead on a balanced plan. You can allocate those minutes to later topics. Timers never advance or stop just because a target is reached.

## Capture minutes and format text

Click a section to write. Each section can be collapsed by clicking its heading.

| Section | What to record |
| --- | --- |
| Information | Updates and facts participants need |
| Decisions | Agreements and their reasons |
| Action items | Tasks, owners and deadlines |
| Next steps | Follow-up dates and checkpoints |
| Misc | Open questions and other notes |

Select text in the title, description or a topic to use the floating toolbar. For minutes, use the bar above the five sections. The controls support bold, italic, underline, strikethrough, links and clearing formatting. Descriptions and minutes also support bulleted and numbered lists. Use Ctrl + K or Command + K to add or edit a link. Use a web address starting with https:// or http://, or a mailto: link.

Use the expand icon at the top of **Meeting minutes** for more writing space. Press Escape to return. Expanding minutes or opening the report leaves a running timer active.

## Save, share and restore

The browser tries to save all open meetings on this device. Local storage can be unavailable or cleared, especially in private browsing or when opening local files. Moving the HTML file or using another browser may give you a different workspace. Export important meetings regularly and use the app's own meeting tabs within one browser window.

1. Choose **File → Save as…** or press Ctrl + S or Command + S. In **Save As**, choose a folder and filename, then save. Cancelling leaves the meeting open without downloading a copy. If your browser does not support Save As, it uses its usual download settings. To choose a folder for every download, enable the option to ask where to save files in your browser.
2. Send the `.jmeeting` file to participants. They can open it with the web app or the Productivity Apps extension for VS Code. Exported files contain readable meeting content, so share them only with intended recipients.
3. Choose **File → Open files…** or press Ctrl + O or Command + O. Select one or several `.jmeeting` files. Older version 1 `.json` backups also work. Each opens in its own tab. Opening a snapshot preserves the saved elapsed times and starts paused. Switching tabs pauses the previous meeting. Reloading restores the last local snapshot paused.
4. Participants can edit their own copy and return a new export. Coordinate who keeps the latest version. Changes do not sync or merge automatically.

To close a meeting when several are open, use the × on its tab. Closing removes its local copy. Export first if you need to keep it. A downloaded file remains unchanged. See the [file format](FORMAT.md) and [JSON Schema](meeting.schema.json) for details.

## Work in VS Code

With Productivity Apps installed, choose **File → New File… → New Meeting** or open a `.jmeeting` file. Use the editor toolbar to switch between **Workspace** and **Meeting Report** or add an agenda item. The **…** menu includes printing, timer reset and clearing actions. Click the date and time in the status bar to return to the workspace.

VS Code manages saving, undo and editor tabs. Save to capture the latest elapsed time. Pause before leaving a meeting if you want to stop the clock. Reopening a saved file always starts paused. **Print Report…** opens the printable page in your browser.

## Review and print

Open **Report** to see the meeting details, target and actual time, numbered agenda with statuses and all five sections of minutes. Choose **Print report** and select a printer or your browser's PDF option. Return to **Workspace** to edit.

## Reset or clear

Export a backup first. The following actions ask for confirmation.

| File menu action | Effect |
| --- | --- |
| **Reset timers** | Stops timing, zeros elapsed times, clears covered statuses and selects the first item. Keeps all topics, targets and minutes. |
| **Clear agenda** | Removes all topics and resets timing. Keeps the meeting details and minutes. |
| **Clear minutes** | Empties all five note sections. Keeps the agenda and timers. |

Use **New meeting** to start with blank details while keeping the existing meeting open.
