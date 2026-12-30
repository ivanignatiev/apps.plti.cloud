let toastTimer;
function notify(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3600);
}
function persist() {
  try {
    workspace.save();
    saveStatus(true);
  } catch {
    saveStatus(false);
  }
}
// The VS Code editor keeps the current view when a file changes underneath it.
function showPlan(next, keepView = false) {
  plan = next;
  if (!keepView) {
    noteDay = -1;
    reporting = false;
  }
  persist();
  render();
  if (!keepView) $('.calendar').scrollTop = 0;
}
const menu = $('#menu');
function closeMenu() {
  menu.hidden = true;
  menu.anchor = null;
}
function popup(anchor, options) {
  if (menu.anchor === anchor) return closeMenu();
  menu.anchor = anchor;
  menu.innerHTML = '';
  for (const [label, action, active] of options) {
    const button = document.createElement('button');
    button.innerHTML = esc(label) + (active ? icon('check', 16) : '');
    button.onclick = () => {
      closeMenu();
      action();
    };
    menu.append(button);
  }
  menu.hidden = false;
  const r = anchor.getBoundingClientRect();
  menu.style.left =
    Math.max(8, Math.min(innerWidth - menu.offsetWidth - 12, r.right - menu.offsetWidth)) + 'px';
  menu.style.top =
    (r.bottom + menu.offsetHeight + 12 > innerHeight
      ? Math.max(8, r.top - menu.offsetHeight - 6)
      : r.bottom + 6) + 'px';
  menu.querySelector('button').focus({ preventScroll: true });
}
document.addEventListener('pointerdown', (e) => {
  if (!menu.contains(e.target) && !menu.anchor?.contains(e.target)) closeMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!menu.hidden) {
      menu.anchor.focus();
      closeMenu();
    } else if (!document.querySelector('dialog[open]') && $('.notes.expanded')) $('#expand').click();
  }
});
window.addEventListener('resize', closeMenu);
window.addEventListener('beforeprint', () => {
  if (!$('#paper').innerHTML) $('#paper').innerHTML = weeklyReportHTML();
});
window.addEventListener('afterprint', () => ($('#paper').innerHTML = ''));
$$('[data-icon]').forEach((el) => {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  if (el.title && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.title);
});
$('#toggleCategories').insertAdjacentHTML('beforeend', icon('down', 18));
$('#toggleCategories').onclick = () => {
  const list = $('#breakdown');
  list.hidden = !list.hidden;
  $('#toggleCategories').setAttribute('aria-expanded', !list.hidden);
};
const printOptions = () => [
  ['Print week…', choosePrintWeek],
  ['Print days (A5)…', choosePrintDays],
  ...plan.daily.map((_, d) => [dayLabel(d), () => printPlan(reportHTML(d))]),
];
$('#noteChoice').onclick = () =>
  popup($('#noteChoice'), [
    ['Weekly notes', () => chooseNote(-1), noteDay === -1],
    ...plan.daily.map((_, d) => [dayLabel(d), () => chooseNote(d), noteDay === d]),
  ]);
$('#expand').onclick = () => {
  const expanded = $('.notes').classList.toggle('expanded');
  $('#expand').title = expanded ? 'Collapse notes' : 'Expand notes';
  $('#expand').setAttribute('aria-label', $('#expand').title);
  $('#noteEditor .rich').focus({ preventScroll: true });
};
function showReport(on) {
  reporting = on;
  render();
}
function useHours(hours) {
  plan.hour12 = hours === 12;
  persist();
  render();
}
const addBlock = () => editBlock(null, { day: Math.max(0, noteDay) });
$('#colors').onclick = editCategories;
const workspace = createWorkspace(
  STORAGE_KEY, validate, (week) => 'Week ' + week.number + ' · ' + week.start, showPlan,
  (name, close) => dialog('Close week?', '<p>Remove “' + esc(name) +
    '” from local storage? Save a copy first to keep changes. Files on your disk are unaffected.</p>', 'Close week', close)
);
let plan = workspace.restore();
persist();
render();
