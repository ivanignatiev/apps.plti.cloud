// The browser owns the workspace and keeps a local snapshot while a timer runs.
let saveOk;
function persist() {
  let ok = true;
  try { workspace.save() } catch { ok=false }
  if (saveOk === ok) return;
  saveOk = ok;
  $('#saved').innerHTML = ok ? icon('cloud',17)+' Saved locally' : icon('warning',17)+' Save failed';
  $('#saved').classList.toggle('red', !ok);
}
function confirmClose(label, close) {
  confirmAction('Close meeting?', 'This removes '+label+' from local storage. Save a copy first to keep it.', 'Close meeting', close);
}
async function saveMeeting() {
  if (document.activeElement?.matches('.target input')) document.activeElement.blur();
  tick();
  const snapshot = {...meeting, savedAt:new Date().toISOString(), running:running()};
  const name = (titleOf(meeting).replace(/[^\p{L}\d_-]+/gu,'-').slice(0,80) || 'Meeting')+'-'+meeting.date+'.jmeeting';
  const text = JSON.stringify(snapshot,null,2);
  try {
    const file = await saveTextAs(name,'Meeting',text,'application/json');
    if (file) toast('Saved '+file);
  } catch {
    openDialog('Could not save meeting',
      '<p>Save As could not finish. You can download this snapshot using your browser’s download settings.</p>',
      'Download', () => downloadText(name,text,'application/json'));
  }
}
$('#upload').onchange = async e => {
  const invalid = await workspace.open(e.target);
  if (invalid.length) toast('Could not open as a Meeting file — '+invalid.join(', '));
};
function newMeeting() {
  workspace.create(blank());
  focusText($('#title'));
}
$('#new').onclick = newMeeting;
$('#files').onclick = e => menu(e.currentTarget, [
  ['plus','New meeting',newMeeting],['file','Open files…',() => $('#upload').click()],
  ['download','Save as…',saveMeeting],['print','Print report',printReport],null,
  ['reset','Reset timers',resetTimers],['trash','Clear agenda',clearAgenda],
  ['trash','Clear minutes',clearMinutes]
]);
$('#about').onclick = () => $('#aboutDialog').showModal();
$('#aboutDialog button').onclick = () => $('#aboutDialog').close();
$('#roomTab').onclick = () => showReport(false);
$('#reportTab').onclick = () => showReport(true);
function renderHeader(show) {
  $('#roomTab').setAttribute('aria-pressed',String(!show));
  $('#reportTab').setAttribute('aria-pressed',String(show));
}
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || $('dialog[open]')) return;
  const key = e.key.toLowerCase();
  if (key === 's' || key === 'o') {
    e.preventDefault();
    closePopup();
    if (key === 's') saveMeeting();
    else $('#upload').click();
  }
});
window.addEventListener('pagehide', () => { tick(); persist() });
const checkpointTimer = persist;
