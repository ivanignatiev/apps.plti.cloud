const histories = new WeakMap();
function historyFor(map) {
  if (!histories.has(map)) histories.set(map, { past: [], future: [] });
  return histories.get(map);
}
function checkpoint(before) {
  const { past, future } = historyFor(data);
  past.push(before);
  if (past.length > 100) past.shift();
  future.length = 0;
}
function undo(redo = false) {
  const { past, future } = historyFor(data);
  const previous = (redo ? future : past).pop();
  if (!previous) return;
  (redo ? past : future).push(JSON.stringify(data));
  // The workspace keeps the object identity. Remove optional settings omitted by the snapshot.
  const snapshot = JSON.parse(previous);
  for (const key of Object.keys(data)) if (!Object.hasOwn(snapshot, key)) delete data[key];
  Object.assign(data, snapshot);
  refresh();
}
function updateHistory() {
  const { past, future } = historyFor(data);
  $('[data-act=undo]').disabled = !past.length;
  $('[data-act=redo]').disabled = !future.length;
}
function status(ok) {
  $('#saveState').innerHTML = ok ? icon('cloud') + 'Saved locally' : icon('save') + 'Save a copy';
  $('#saveState').classList.toggle('error', !ok);
  updateHistory();
}
function saveCopy(md = false) {
  const stem =
    graph.byId
      .get('root')
      .title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '-')
      .trim()
      .slice(0, 120) || 'Mindmap';
  async function save() {
    try {
      const file = md
        ? await saveTextAs(stem + '.md', 'Markdown', markdown(data), 'text/markdown')
        : await savePlanAs(stem + '.jmindmap', 'Mindmap', data);
      if (file) toast('Saved ' + file);
    } catch {
      toast('Could not save this file. Try another location.');
    }
  }
  if (window.showSaveFilePicker) save();
  else
    dialog(
      'Save a copy',
      '<p>This browser controls the download location. Enable “Ask where to save each file” in its download settings to choose a folder.</p>',
      () => {
        save();
      },
      'Download',
    );
}
function hostAction(action, button) {
  switch (action) {
    case 'file':
      menu(
        button,
        option('new', 'plus', 'New blank map') +
          option('open', 'file', 'Open files…', '⌘/Ctrl O') +
          option('save', 'save', 'Save as…', '⌘/Ctrl S') +
          '<hr>' +
          option('markdown', 'export', 'Export Markdown…'),
      );
      break;
    case 'new':
      workspace.create(blank());
      select(['root']);
      rename();
      break;
    case 'open':
      $('#load').click();
      break;
    case 'save':
      saveCopy();
      break;
    case 'markdown':
      saveCopy(true);
      break;
  }
}
function hostKey(e, key) {
  if (key === 'z' || key === 'y') {
    e.preventDefault();
    undo(key === 'y' || e.shiftKey);
  }
  if (key === 's' || key === 'o') {
    e.preventDefault();
    document.activeElement.blur();
    hostAction(key === 's' ? 'save' : 'open');
  }
}
function confirmClose(label, close) {
  dialog(
    'Close map?',
    `<p>Remove ${esc(label)} from this browser? Save a copy first to keep your edits.</p>`,
    close,
    'Close map',
  );
}
$('[data-act=file]').insertAdjacentHTML('beforeend', icon('down', 15));
$('#load').onchange = async (e) => {
  const rejected = await workspace.open(e.target);
  if (rejected.length) toast('Could not open invalid map: ' + rejected.join(', '));
};
$('#about').onclick = () => $('#aboutDialog').showModal();
