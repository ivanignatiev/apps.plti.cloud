// VS Code owns the file, tabs, save state and toolbar. The website uses web.js instead.
const saveStatus = () => {};
const offerBackup = () => {};
function renderHeader() {
  const title = 'Week ' + plan.number;
  host.status(title, title + ' · ' + weekRange());
}
function newPlan() {
  const today = localToday();
  const monday = shift(today, -((today.getUTCDay() + 6) % 7));
  return blank(iso(monday), weekNumber(monday));
}
host.commands = {
  planner: () => showReport(false),
  report: () => showReport(true),
  add: () => {
    if (reporting) showReport(false);
    addBlock();
  },
  settings: () => editWeek(),
  clock: () => useHours(plan.hour12 ? 24 : 12),
  clear: () => (plan.blocks.length ? clearBlocks() : notify('This week has no blocks')),
  print: () => host.pick([['Print weekly report', () => printPlan(weeklyReportHTML())], ...printOptions()]),
};
