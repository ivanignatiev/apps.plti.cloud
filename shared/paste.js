// VS Code can dispatch paste from execCommand('paste'). Chromium rejects a
// second editing command until that call returns. Read the clipboard during
// the event, then insert the app's sanitized value in the same editing field.
function insertPaste(area, command, value, after) {
  queueMicrotask(() => {
    if (document.activeElement !== area || !area.isConnected) return;
    document.execCommand(command, false, value);
    after?.();
  });
}
