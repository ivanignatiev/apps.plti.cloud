// VS Code manages the document, save state, undo and editor tabs.
const newPlan = blank;
const confirmClose = () => {};
function renderHeader() {
  host.status(titleOf(meeting)+' · '+meeting.date, 'Meeting · '+dateText()+' · '+scheduleText());
}
function persist() {
  if (!running()) timedItem = null;
  workspace.save();
  renderHeader();
}
// Capture the elapsed time and any uncommitted target before the host reads the file.
addEventListener('message', ({data}) => {
  if (data.type === 'flush') timedItem = null;
  if (data.type === 'flush' || data.type === 'command') {
    document.activeElement?.closest('.target input')?.blur();
    tick();
  }
}, true);
host.commands = {
  workspace: () => showReport(false),
  report: () => showReport(true),
  add: () => { showReport(false); addItem() },
  print: printReport,
  reset: () => { showReport(false); resetTimers() },
  clearAgenda: () => { showReport(false); clearAgenda() },
  clearMinutes: () => { showReport(false); clearMinutes() },
};
// A continuous run should not add an undo step each second. Record the first
// elapsed time, then include the latest sample on edits, save, pause or next.
let timedItem;
function checkpointTimer() {
  if (timedItem !== current()) {
    timedItem = current();
    persist();
  }
}
