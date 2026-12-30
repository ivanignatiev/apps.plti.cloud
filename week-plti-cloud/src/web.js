// Header, file menu and backups for the website. VS Code uses vscode.js instead.
function saveStatus(ok) {
  const status = $('#saved');
  status.innerHTML = ok
    ? icon('checked', 16) + '<span>Saved locally</span>'
    : icon('download', 16) + '<span>Use File → Save</span>';
  status.title = ok ? 'Saved locally' : 'Use File → Save to keep changes';
  status.classList.toggle('warning', !ok);
}
function renderHeader() {
  $('#weekNumber').innerHTML = 'Week ' + plan.number + icon('down', 17);
  $('#clearBlocks').disabled = !plan.blocks.length;
  $('#range').textContent = weekRange();
  $('#h12').setAttribute('aria-pressed', plan.hour12);
  $('#h24').setAttribute('aria-pressed', !plan.hour12);
  $('#plannerTab').setAttribute('aria-pressed', !reporting);
  $('#reportTab').setAttribute('aria-pressed', reporting);
  $('#add').hidden = reporting;
  $('#printReport').hidden = !reporting;
}
async function saveWeek() {
  try {
    const name = await savePlanAs('week-' + plan.start + '-week-' + plan.number + '.jweek', 'Week Plan', plan);
    if (name) notify('Saved ' + name);
  } catch {
    notify('The file was not saved. Try another folder.');
  }
}
function offerBackup() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'saveCopy';
  button.textContent = 'Save current…';
  button.onclick = saveWeek;
  $('#modal footer').prepend(button);
}
async function loadFile() {
  const rejected = await workspace.open($('#upload'));
  if (rejected.length) {
    dialog(
      'Unable to load week',
      '<p>Choose valid Week files. Skipped ' + esc(rejected.join(', ')) + '.</p>',
      'OK',
      () => {}
    );
  }
}
const files = $('.files');
files.querySelector('.panel').onclick = () => (files.open = false);
files.onfocusout = (e) => {
  if (e.relatedTarget && !files.contains(e.relatedTarget)) files.open = false;
};
document.addEventListener('pointerdown', (e) => {
  if (!files.contains(e.target)) files.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !files.open) return;
  files.open = false;
  files.querySelector('summary').focus();
  // Escape closes one layer at a time.
  e.stopImmediatePropagation();
});
$('#printMenu').insertAdjacentHTML('beforeend', icon('down', 20));
$('.files summary').insertAdjacentHTML('beforeend', icon('down', 16));
$('#printMenu').onclick = () => popup($('#printMenu'), printOptions());
$('#plannerTab').onclick = () => showReport(false);
$('#reportTab').onclick = () => showReport(true);
$('#printReport').onclick = () => printPlan(weeklyReportHTML());
$('#about').onclick = () => $('#aboutDialog').showModal();
$('#aboutDialog button').onclick = () => $('#aboutDialog').close();
$('#week').onclick = () => editWeek();
$('#clearBlocks').onclick = () => clearBlocks();
$('#new').onclick = () => editWeek(true);
$('#save').onclick = saveWeek;
$('#load').onclick = () => $('#upload').click();
$('#upload').onchange = loadFile;
$('#add').onclick = () => addBlock();
$('#h12').onclick = () => useHours(12);
$('#h24').onclick = () => useHours(24);
