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
    $('#saved').innerHTML = icon('checked', 16) + '<span>Saved locally</span>';
    $('#saved').title = 'Saved locally';
    $('#saved').classList.remove('warning');
  } catch {
    $('#saved').innerHTML = icon('download', 16) + '<span>Use File → Save</span>';
    $('#saved').title = 'Use File → Save to keep changes';
    $('#saved').classList.add('warning');
  }
}
function showPlan(next) {
  plan = next;
  noteDay = -1;
  reporting = false;
  persist();
  render();
  $('.calendar').scrollTop = 0;
}
function download() {
  const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'week-' + plan.start + '-week-' + plan.number + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function loadFile() {
  const rejected = await workspace.open($('#upload'));
  if (rejected.length) {
    dialog(
      'Unable to load week',
      '<p>Choose valid Week JSON files. Skipped ' + esc(rejected.join(', ')) + '.</p>',
      'OK',
      () => {}
    );
  }
}
const menu = $('#menu');
const files = $('.files');
files.querySelector('.panel').onclick = () => (files.open = false);
files.onfocusout = (e) => {
  if (e.relatedTarget && !files.contains(e.relatedTarget)) files.open = false;
};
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
  if (!files.contains(e.target)) files.open = false;
  if (!menu.contains(e.target) && !menu.anchor?.contains(e.target)) closeMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (files.open) {
      files.open = false;
      files.querySelector('summary').focus();
    } else if (!menu.hidden) {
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
$('#printMenu').insertAdjacentHTML('beforeend', icon('down', 20));
$('.files summary').insertAdjacentHTML('beforeend', icon('down', 16));
$('#toggleCategories').insertAdjacentHTML('beforeend', icon('down', 18));
$('#toggleCategories').onclick = () => {
  const list = $('#breakdown');
  list.hidden = !list.hidden;
  $('#toggleCategories').setAttribute('aria-expanded', !list.hidden);
};
$('#printMenu').onclick = () =>
  popup($('#printMenu'), [
    ['Print week…', choosePrintWeek],
    ['Print days (A5)…', choosePrintDays],
    ...plan.daily.map((_, d) => [dayLabel(d), () => printPlan(reportHTML(d))]),
  ]);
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
$('#plannerTab').onclick = () => {
  reporting = false;
  render();
};
$('#reportTab').onclick = () => {
  reporting = true;
  render();
};
$('#printReport').onclick = () => printPlan(weeklyReportHTML());
$('#about').onclick = () => $('#aboutDialog').showModal();
$('#aboutDialog button').onclick = () => $('#aboutDialog').close();
$('#week').onclick = () => editWeek();
$('#clearBlocks').onclick = clearBlocks;
$('#new').onclick = () => editWeek(true);
$('#save').onclick = download;
$('#load').onclick = () => $('#upload').click();
$('#upload').onchange = loadFile;
$('#colors').onclick = editCategories;
$('#add').onclick = () => editBlock(null, { day: Math.max(0, noteDay) });
for (const hours of [12, 24])
  $('#h' + hours).onclick = () => {
    plan.hour12 = hours === 12;
    persist();
    render();
  };
const workspace = createWorkspace(
  STORAGE_KEY, validate, (week) => 'Week ' + week.number + ' · ' + week.start, showPlan,
  (name, close) => dialog('Close week?', '<p>Remove “' + esc(name) +
    '” from local storage? Save a copy first to keep changes. Downloaded files are unaffected.</p>', 'Close week', close)
);
let plan = workspace.restore();
persist();
render();
