// Exercise the actual offline bundle in an isolated DOM. No network or browser storage.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Window } from 'happy-dom';

const html = readFileSync('dist/index.html', 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/);
const env = new Window({ url: 'https://week.invalid/' });
const { document, localStorage, NodeFilter } = env;
const run = new Function(
  'window',
  'document',
  'localStorage',
  'NodeFilter',
  'getSelection',
  'innerWidth',
  'innerHeight',
  'setTimeout',
  'clearTimeout',
  match[1] +
    '\nreturn {get plan(){return plan},$, $$,validate,reportHTML,editBlock,editCategories,editWeek,layout,time,weekNumber,autoLink,saveWeek,loadFile,sanitize};'
);
function launch() {
  document.open();
  document.write(html.replace(match[0], ''));
  return run(
    env,
    document,
    localStorage,
    NodeFilter,
    () => env.getSelection(),
    1440,
    900,
    env.setTimeout.bind(env),
    env.clearTimeout.bind(env)
  );
}
const app = launch();
const spec = readFileSync('FILE_FORMAT.md', 'utf8');
const exampleFile = JSON.parse(spec.split('```json')[1].split('```')[0]);
assert.deepEqual(app.validate(exampleFile), exampleFile);
const { $, $$ } = app;
const submit = () => $('#modal form').onsubmit({ preventDefault() {} });
function change(el, v) {
  el.value = v;
  el.dispatchEvent(new env.Event('change'));
}
function write(el, markup) {
  el.innerHTML = markup;
  el.dispatchEvent(new env.InputEvent('input'));
}
function roundTrip() {
  assert.deepEqual(app.validate(JSON.parse(JSON.stringify(app.plan))), app.plan);
}
assert.equal($$('.column').length, 7);
assert.equal(document.title, 'Week');
assert.equal($('.brand').textContent.trim(), 'Week');
assert.equal($('.siteFooter a[href*="github.com"]').href, 'https://github.com/ivanignatiev/apps.plti.cloud');
$('#about').click();
assert.ok($('#aboutDialog').open);
assert.equal($('#aboutTitle').textContent, 'About Week');
$('#aboutDialog button').click();
assert.ok(!$('#aboutDialog').open);
assert.equal($$('.block').length, app.plan.blocks.length);
assert.equal(new Date(app.plan.start).getUTCDay(), 1);
assert.equal(app.weekNumber(new Date('2021-01-01')), 53);
assert.equal(app.weekNumber(new Date('2026-12-31')), 53);
assert.equal(app.time(1440), '00:00');
roundTrip();
$('#h12').click();
assert.equal(app.time(1440), '12:00 AM');
assert.equal(app.time(720), '12:00 PM');
const task = $('#noteEditor .tasks li');
task.dispatchEvent(new env.MouseEvent('mousedown', { bubbles: true, clientX: 3 }));
assert.ok(!task.classList.contains('complete'));
assert.ok(!app.plan.weekly.includes('complete'));
$('#new').click();
change($('#start'), '2025-12-29');
assert.equal($('#number').value, '1');
change($('#first'), '0');
assert.equal($('#start').value, '2025-12-28');
$('#number').value = '44';
submit();
assert.equal(app.plan.number, 44);
assert.equal($('#range').textContent, 'Dec 28, 2025 – Jan 3, 2026');
assert.equal($$('.block').length, 0);
assert.equal($('#noteEditor .rich').textContent, '');
assert.equal(app.plan.hour12, true);

// Simulate pointer selection using one pixel per minute.
const col = $$('.column')[2];
col.getBoundingClientRect = () => ({ top: 0, height: 1050 });
col.setPointerCapture = () => {};
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
$('.calendar').getBoundingClientRect = () => ({ top: 0, bottom: 1000 });
col.onpointerdown({ button: 0, target: col, isPrimary: true, pointerId: 1, clientY: 100 });
col.onpointermove({ clientY: 178 });
col.onpointerup();
assert.equal($('#day').value, '2');
assert.equal($('#from').value, '480');
assert.equal($('#until').value, '570');
assert.equal($('#until').options.length, 70);
$('#title').value = 'Review & planning';
$('#repeat').click();
$$('#repeatDays input')[4].click();
$('#category').click();
assert.equal($('#categoryOptions').hidden, false);
assert.equal($$('#categoryOptions i').length, app.plan.categories.length + 1);
$('#categoryOptions button:nth-child(3)').click();
assert.match($('#category').textContent, /Personal/);
assert.match($('#category i').getAttribute('style'), /#f39546/);
assert.ok($('#categoryOptions').hidden);
write($('#description .rich'), '<b>Review</b> <ul class="tasks"><li>Make agenda</li></ul>');
write($('#instanceEditor .rich'), 'Bring handouts');
submit();
assert.equal(app.plan.blocks.length, 2);
const [a, b] = app.plan.blocks;
assert.equal(a.category, 2);
assert.equal(a.series, b.series);
assert.ok(a.series);
assert.equal(b.day, 4);
assert.equal(b.notes, '');
assert.equal(a.notes, 'Bring handouts');
$('.status').click();
assert.ok(a.done && !b.done);
$$('.editBlock')[1].click();
$('#all').click();
$('#title').value = 'Daily review';
write($('#instanceEditor .rich'), '<b>Key decisions</b>');
submit();
assert.equal(a.title, b.title);
assert.notEqual(a.notes, b.notes);
assert.ok(a.done && !b.done);
$('#add').click();
$('#title').value = 'Late call';
change($('#day'), '2');
change($('#from'), '1425');
assert.equal($('#until').value, '1440');
submit();
assert.equal(app.plan.blocks[2].end, 1440);
const overlap = app.layout([a, { ...a, start: 495 }, { ...a, start: 570, end: 600 }]);
assert.deepEqual(
  overlap.map((x) => [x.count, x.col]),
  [
    [2, 0],
    [2, 1],
    [1, 0],
  ]
);
$('#colors').click();
$('#categoryList .row:nth-child(3) input:nth-child(2)').value = 'Calls';
$('#categoryList .row:nth-child(3) input[type=color]').value = '#cc0000';
submit();
assert.deepEqual(app.plan.categories[2], { name: 'Calls', color: '#cc0000' });
write($('#noteEditor .rich'), '<b>Weekly goals</b>');
$$('#days button')[4].click();
write($('#noteEditor .rich'), 'Check https://example.com/notes');
$('#noteEditor .rich').dispatchEvent(new env.Event('blur'));
assert.match(app.plan.daily[4], /href="https:\/\/example.com\/notes"/);
$('#reportTab').click();
assert.equal($$('#report article').length, 3);
for (const s of [
  'Weekly goals',
  'example.com/notes',
  'Bring handouts',
  'Key decisions',
  'Calls',
  'Planned',
  'Done',
  'Make agenda',
])
  assert.ok($('#report').textContent.includes(s), s);
let printCount = 0;
env.print = () => {
  assert.ok(!$('#modal').open);
  env.dispatchEvent(new env.Event('beforeprint'));
  printCount++;
};
function printOption(label) {
  $('#printMenu').click();
  $$('#menu button').find((button) => button.textContent === label).click();
}
printOption('Tuesday, Dec 30');
assert.equal(printCount, 1);
assert.equal($$('#paper article').length, 2);
assert.ok($('#paper').textContent.indexOf('Daily review') < $('#paper').textContent.indexOf('Late call'));
assert.ok(!$('#paper').textContent.includes('Key decisions'));
assert.match($('#paper').textContent, /Bring handouts/);
env.dispatchEvent(new env.Event('afterprint'));
assert.equal($('#paper').innerHTML, '');

printOption('Print days (A5)…');
assert.ok($('#modal .primary').disabled);
const dates = $$('#printDays input');
assert.equal(dates.length, 7);
for (const day of [6, 2, 4]) dates[day].click();
assert.ok($('#allPrintDays').indeterminate);
assert.ok(!$('#modal .primary').disabled);
submit();
assert.equal(printCount, 2);
assert.deepEqual($$('.daySheet h2').map((h) => h.textContent), [
  'Tuesday, Dec 30, 2025', 'Thursday, Jan 1, 2026', 'Saturday, Jan 3, 2026',
]);
assert.equal($$('.daySheet').length, 2);
assert.equal($$('.daySheet')[1].lastElementChild.textContent, '');
assert.match($('.daySheet').textContent, /Key decisions/);
assert.match($('.daySheet').textContent, /example.com\/notes/);
assert.doesNotMatch($('#paper').textContent, /Weekly goals/);

printOption('Print days (A5)…');
$('#allPrintDays').click();
assert.equal($$('#printDays input:checked').length, 7);
$('#allPrintDays').click();
assert.ok($('#modal .primary').disabled);
$('#allPrintDays').click();
submit();
assert.equal($$('.daySheet').length, 4);
assert.equal($$('.daySheet h2').length, 7);

printOption('Print week…');
assert.equal($('#printFrom').value, '480');
assert.equal($('#printUntil').value, '1320');
assert.equal($$('#compactBlocks input:checked').length, 1);
assert.match($('#compactBlocks input:checked').parentElement.textContent, /Late call/);
submit();
assert.equal(printCount, 4);
assert.match($('#paper h1').textContent, /Week 44 · Dec 28, 2025 – Jan 3, 2026/);
assert.equal($$('.weekOverview thead th').length, 8);
assert.equal($$('.weekOverview .focus').length, 56);
assert.equal($$('.weekOverview article').length, 3);
const reviews = $$('.weekOverview .focus')[0];
assert.equal(reviews.querySelector('th').textContent, '8:00 AM');
assert.equal(reviews.querySelectorAll('article').length, 2);
assert.equal(reviews.querySelector('article').parentElement.getAttribute('rowspan'), '6');
assert.match(reviews.textContent, /✓ Daily review/);
assert.match($('.weekOverview .outside .compact').textContent, /11:45pm–12:00am □ Late call/);
assert.doesNotMatch($('#paper').textContent, /Key decisions/);

// Manual choices apply to one occurrence and survive changes to the focus hours.
printOption('Print week…');
const [firstReview, lateCall, secondReview] = $$('#compactBlocks input');
firstReview.click();
lateCall.click();
change($('#printFrom'), '570');
assert.ok(secondReview.checked);
change($('#printFrom'), '555');
assert.ok(!secondReview.checked);
assert.ok(firstReview.checked && !lateCall.checked);
change($('#printFrom'), '465');
change($('#printUntil'), '570');
submit();
assert.equal($$('.weekOverview .focus').length, 7);
assert.equal($$('.weekOverview .compact').length, 1);
assert.equal($('.weekOverview .compact').parentElement.getAttribute('rowspan'), '2');
assert.ok(!$('.weekOverview .compact span'));
assert.match($('.weekOverview .outside').textContent, /Late call/);
assert.equal(a.end, 570);
printOption('Print week…');
change($('#printFrom'), '1425');
assert.equal($('#printUntil').value, '1440');
assert.ok($('#printUntil option[value="1425"]').disabled);
$('#modal .cancel').click();
assert.equal(printCount, 5);
$('#printReport').click();
assert.match($('#paper').textContent, /Weekly goals/);
assert.equal($$('#paper .dayReport').length, 7);
env.dispatchEvent(new env.Event('afterprint'));
roundTrip();

const bad = { ...app.plan, blocks: [{ ...a, end: 576 }] };
assert.throws(() => app.validate(bad));
for (const invalid of [
  { version: 2 },
  { start: '2025-02-29' },
  { number: 0 },
  { daily: [] },
  { blocks: [a, a] },
  { categories: [] },
]) {
  assert.throws(() => app.validate({ ...app.plan, ...invalid }));
}
const dirty =
  '<img src="x" onerror="bad()"><a href="javascript:bad()">label</a><script>bad()</script><b onclick="bad()">ok</b>';
assert.equal(app.sanitize(dirty), 'label<b>ok</b>');

// Intercept the download and feed those exact bytes back to the file importer.
let file;
const original = URL.createObjectURL;
URL.createObjectURL = (blob) => {
  file = blob;
  return 'blob:https://week.invalid/backup';
};
env.HTMLAnchorElement.prototype.click = function () {
  assert.equal(this.download, `week-${app.plan.start}-week-${app.plan.number}.jweek`);
};
await app.saveWeek();
URL.createObjectURL = original;
const backup = JSON.parse(await file.text());
assert.deepEqual(backup, app.plan);
// With a save dialog, write to the chosen file. Cancel and errors leave the page unchanged.
const picked = { text: '', closed: false };
env.showSaveFilePicker = async (options) => {
  assert.equal(options.suggestedName, `week-${app.plan.start}-week-${app.plan.number}.jweek`);
  assert.deepEqual(options.types[0].accept, { 'application/json': ['.jweek'] });
  return {
    name: 'mine.jweek',
    createWritable: async () => ({
      write: async (text) => (picked.text += text),
      close: async () => (picked.closed = true),
    }),
  };
};
await app.saveWeek();
assert.deepEqual(JSON.parse(picked.text), app.plan);
assert.ok(picked.closed);
assert.equal($('#toast').textContent, 'Saved mine.jweek');
$('#toast').textContent = '';
for (const [name, message] of [['AbortError', ''], ['NotAllowedError', 'The file was not saved. Try another folder.']]) {
  env.showSaveFilePicker = async () => {
    throw Object.assign(Error(), { name });
  };
  await app.saveWeek();
  assert.equal($('#toast').textContent, message);
}
delete env.showSaveFilePicker;
$('#plannerTab').click();
$('.editBlock').click();
$('#delete').click();
$('#seriesDelete').click();
submit();
assert.equal(app.plan.blocks.length, 1);
async function upload(content) {
  Object.defineProperty($('#upload'), 'files', {
    value: [{ name: 'test.json', text: async () => content }],
    configurable: true,
  });
  await app.loadFile();
}
await upload('bad');
assert.equal(app.plan.blocks.length, 1);
assert.match($('#modalTitle').textContent, /Unable/);
submit();
await upload(await file.text());
assert.deepEqual(app.plan, backup);
// Resize both edges of an occurrence. Each pointer pixel represents a minute.
const [first, second] = app.plan.blocks;
const card = (b) => $(`.block[data-id="${b.id}"]`);
const edit = (b) => card(b).querySelector('.editBlock').click();
function resize(b, edge, delta, cancel = false) {
  const grip = card(b).querySelector(`[data-edge="${edge}"]`);
  const column = grip.closest('.column');
  column.getBoundingClientRect = () => ({ top: 0, height: 1050 });
  column.setPointerCapture = () => {};
  column.onpointerdown({
    button: 0,
    target: grip,
    isPrimary: true,
    pointerId: 2,
    clientY: 300,
    preventDefault() {},
  });
  column.onpointermove({ clientY: 300 + delta });
  assert.ok($('.resizePreview'));
  if (cancel) document.dispatchEvent(new env.KeyboardEvent('keydown', { key: 'Escape' }));
  else column.onpointerup();
  assert.ok(!$('.resizePreview'));
  assert.ok(!$('#modal').open);
}
resize(first, 'end', 32);
assert.equal(first.end, 600);
resize(first, 'start', -20);
assert.equal(first.start, 465);
assert.equal(second.start, 480);
assert.equal(second.end, 570);
assert.equal(first.notes, 'Bring handouts');
assert.ok(first.done);
resize(first, 'start', 400);
assert.equal(first.end - first.start, 15);
assert.ok(card(first).classList.contains('tiny'));
resize(first, 'start', -900);
resize(first, 'end', 1000);
assert.deepEqual([first.start, first.end], [390, 1440]);
resize(first, 'end', -90, true);
assert.equal(first.end, 1440);
assert.match(app.reportHTML(2), /6:30 AM – 12:00 AM/);
roundTrip();

// Removals affect the selected days only. Retained details are independent.
edit(first);
assert.ok($('#repeat').checked);
assert.deepEqual(
  $$('#repeatDays input:checked').map((el) => +el.value),
  [2, 4]
);
assert.equal($('#done').type, 'checkbox');
assert.ok($('#done').checked);
$('#done').click();
$$('#repeatDays input')[6].click();
submit();
const added = app.plan.blocks.find((x) => x.day === 6);
assert.equal(added.series, first.series);
assert.equal(added.notes, '');
assert.equal(added.done, false);
assert.ok(!first.done);
assert.equal(second.notes, '<b>Key decisions</b>');
edit(added);
$$('#repeatDays input')[2].click();
assert.match($('#removedDays').textContent, /Tuesday/);
$('#modal footer .cancel').click();
assert.ok(app.plan.blocks.includes(first));
edit(added);
$$('#repeatDays input')[2].click();
submit();
assert.ok(!app.plan.blocks.includes(first));
assert.equal(second.notes, '<b>Key decisions</b>');
edit(added);
$$('#repeatDays input')[6].click();
submit();
assert.equal(second.series, null);
assert.ok(!app.plan.blocks.includes(added));
edit(second);
$('#repeat').click();
$$('#repeatDays input')[1].click();
submit();
assert.ok(second.series);
edit(second);
change($('#day'), '5');
submit();
assert.equal(second.day, 5);
assert.equal(second.notes, '<b>Key decisions</b>');
assert.equal(app.plan.blocks.filter((b) => b.series === second.series).length, 2);
edit(second);
$('#repeat').click();
submit();
assert.equal(second.series, null);
assert.equal(app.plan.blocks.length, 2);
roundTrip();

// Dropping an in-use category does not remove its blocks. Remaining indices follow the labels.
$('#colors').click();
$('#categoryList .row button').click();
assert.ok(!$('#categoryImpact').hidden);
submit();
assert.equal(second.category, 1);
assert.equal(app.plan.categories[second.category].name, 'Calls');
assert.equal(app.plan.blocks[1].category, null);
$('#colors').click();
while ($('#categoryList .row')) $('#categoryList .row button').click();
submit();
assert.equal(app.plan.categories.length, 0);
assert.equal(second.category, null);
assert.match(app.reportHTML(), /Uncategorized/);
roundTrip();
$('#clearBlocks').click();
$('#modal footer .cancel').click();
assert.equal(app.plan.blocks.length, 2);
$('#clearBlocks').click();
submit();
assert.equal(app.plan.blocks.length, 0);
assert.equal($$('.block').length, 0);
assert.equal(app.plan.weekly, backup.weekly);
assert.deepEqual(app.plan.daily, backup.daily);
assert.equal(app.plan.start, backup.start);
assert.equal(app.plan.number, backup.number);
assert.ok($('#clearBlocks').disabled);
roundTrip();
printOption('Print week…');
assert.ok($('#compactBlocks').hidden);
submit();
assert.equal($$('.weekOverview .focus').length, 56);
assert.equal($$('.weekOverview article').length, 0);

// Equal starts stack, and a later overlapping event still gets its own row.
for (const [id, start] of [['one', 480], ['two', 480], ['three', 495]]) {
  app.plan.blocks.push({ ...second, id, day: 0, start, end: 555, title: id });
}
printOption('Print week…');
submit();
const [atEight, atQuarterPast] = $$('.weekOverview .focus');
assert.equal(atEight.querySelectorAll('td:first-of-type article').length, 2);
assert.equal(atEight.querySelector('td').getAttribute('rowspan'), '1');
assert.match(atQuarterPast.querySelector('td').textContent, /three/);
assert.equal(atQuarterPast.querySelector('td').getAttribute('rowspan'), '4');
app.plan.blocks.length = 0;
env.dispatchEvent(new env.Event('afterprint'));
const empty = $('.column');
empty.getBoundingClientRect = () => ({ top: 0, height: 1050 });
empty.setPointerCapture = () => {};
for (const [clientY, start] of [
  [1, 390],
  [105, 495],
  [1049, 1425],
]) {
  empty.onpointerdown({ button: 0, target: empty, isPrimary: true, pointerId: 3, clientY });
  empty.onpointerup();
  assert.equal(+$('#from').value, start);
  assert.equal(+$('#until').value, start + 15);
  assert.match($('#category').textContent, /Uncategorized/);
  $('#modal footer .cancel').click();
}
$('#add').click();
$('#title').value = 'Uncategorized test';
submit();
assert.equal(app.plan.blocks[0].category, null);
assert.equal(app.plan.blocks[0].end - app.plan.blocks[0].start, 15);
roundTrip();
// The distribution remains available while the category list is collapsed.
assert.equal($('#toggleCategories').getAttribute('aria-expanded'), 'false');
assert.ok($('#breakdown').hidden);
assert.equal($('#totalHours').textContent, '15m');
assert.equal($('.bar span').getAttribute('aria-label'), 'Uncategorized · 15m');
$('#toggleCategories').click();
assert.ok(!$('#breakdown').hidden);
assert.equal($('#toggleCategories').getAttribute('aria-expanded'), 'true');

// Add a category from a new all-day block without losing any form state.
assert.equal($$('.addAllDay').length, 7);
$$('.addAllDay')[1].click();
assert.ok($('#allDay').checked);
assert.ok($('#from').parentElement.hidden && $('#until').parentElement.hidden);
$('#title').value = 'Festival';
$('#repeat').click();
$$('#repeatDays input')[3].click();
write($('#instanceEditor .rich'), 'Bring a hat');
$('#done').click();
$('#category').click();
$('#newCategory').click();
assert.ok($('#categoryDialog').open);
$('#categoryDialog .outline').click();
assert.ok($('#modal').open && !$('#categoryDialog').open);
assert.equal(app.plan.categories.length, 0);
$('#category').click();
$('#newCategory').click();
$('#newName').value = '  Arts & culture  ';
$('#newColor').value = '#cc4400';
const createCategory = () => $('#categoryDialog form').onsubmit({ preventDefault() {} });
createCategory();
assert.ok($('#modal').open && !$('#categoryDialog').open);
assert.equal($('#title').value, 'Festival');
assert.equal($('#category').textContent, 'Arts & culture');
assert.match($('#category i').getAttribute('style'), /#cc4400/);
assert.deepEqual(app.plan.categories, [{ name: 'Arts & culture', color: '#cc4400' }]);
submit();
const [timed, festival, repeat] = app.plan.blocks;
assert.deepEqual([festival.day, repeat.day], [1, 3]);
assert.equal(festival.category, 0);
assert.ok(festival.done && !repeat.done);
assert.equal(festival.notes, 'Bring a hat');
assert.equal($$('#allDayRow .block').length, 2);
assert.equal($$('#schedule .block').length, 1);
assert.ok(!$('#allDayRow .grip'));
assert.equal($('#totalHours').textContent, '15m');
assert.equal($$('.bar span').length, 1);
assert.match($('#breakdown').textContent, /2 all day/);
assert.ok(!$('#breakdown').hidden);
assert.match(app.reportHTML(), /2 all-day blocks/);
assert.match(app.reportHTML(1), /All day/);
assert.match(app.reportHTML(), /1 of 3 done/);
printOption('Print week…');
submit();
assert.equal($('.weekOverview tbody th').textContent, 'All day');
assert.match($$('.weekOverview td')[1].textContent, /Arts & culture ✓ Festival/);
env.dispatchEvent(new env.Event('afterprint'));
for (const block of [festival, repeat]) {
  assert.deepEqual([block.allDay, block.start, block.end], [true, null, null]);
  for (const invalid of [{ start: 540 }, { end: 555 }, { allDay: false }, { allDay: null }])
    assert.throws(() => app.validate({ ...app.plan, blocks: [{ ...block, ...invalid }] }));
}
roundTrip();

// Exercise pointer moves on both rows. One minute per vertical pixel and 100px per day.
const box = $('.calendar');
box.getBoundingClientRect = () => ({ top: 0, bottom: 1200, left: 0, right: 700 });
box.setPointerCapture = () => {};
function drag(block, day, dy, cancel = false) {
  const selector = block.allDay ? '.allDayCell' : '.column';
  $$(selector).forEach((el, i) => {
    el.getBoundingClientRect = () => ({ left: i * 100, right: (i + 1) * 100, height: 1050 });
  });
  const button = card(block).querySelector('.editBlock');
  const event = (type, index, y) => new env.PointerEvent(type, {
    button: 0, pointerId: 7, isPrimary: true, pointerType: 'mouse',
    clientX: index * 100 + 50, clientY: y, bubbles: true,
  });
  const y = block.allDay ? 40 : block.start - 390 + 100;
  button.dispatchEvent(event('pointerdown', block.day, y));
  document.dispatchEvent(event('pointermove', day, y + dy));
  assert.ok(box.classList.contains('moving'));
  const tab = $('.fileDrop');
  if (!tab && !box.classList.contains('invalidDrop'))
    assert.equal(+$('.ghost').parentElement.dataset.day, day);
  if (cancel) document.dispatchEvent(new env.KeyboardEvent('keydown', { key: 'Escape' }));
  document.dispatchEvent(event('pointerup', day, y + dy));
  assert.ok(!$('.ghost') && $('#modal').open === !!(tab && !cancel) && !box.classList.contains('moving'));
}
drag(festival, 3, 0);
assert.equal(festival.day, 1);
drag(festival, 2, 0, true);
assert.equal(festival.day, 1);
drag(festival, 0, 0);
assert.equal(festival.day, 0);
assert.ok(festival.done && festival.notes === 'Bring a hat');
assert.equal(festival.series, repeat.series);
assert.ok(app.reportHTML(0).indexOf('Festival') < app.reportHTML(0).indexOf('Uncategorized test'));
drag(timed, 5, 37);
assert.deepEqual([timed.day, timed.start, timed.end], [5, 570, 585]);
drag(timed, 5, -280);
assert.deepEqual([timed.start, timed.end], [390, 405]);
drag(timed, 0, 1090);
assert.deepEqual([timed.day, timed.start, timed.end], [0, 1425, 1440]);
drag(timed, 8, 0);
assert.equal(timed.day, 0);
const stored = () => JSON.parse(localStorage.getItem('weekflow.plan.v3'));
assert.deepEqual(stored().files[stored().active].plan, app.plan);
roundTrip();

// Switch a single occurrence to timed and then apply all-day mode to the series.
edit(festival);
$('#allDay').click();
assert.ok(!$('#from').parentElement.hidden);
change($('#from'), '600');
change($('#until'), '690');
submit();
assert.deepEqual([festival.allDay, festival.start, festival.end], [false, 600, 690]);
assert.ok(repeat.allDay);
assert.equal($('#totalHours').textContent, '1h 45m');
assert.match($('.bar span').getAttribute('aria-label'), /Arts & culture · 1h 30m/);
edit(repeat);
$('#all').click();
submit();
assert.ok(festival.allDay && festival.done && festival.notes === 'Bring a hat');
assert.equal($('#totalHours').textContent, '15m');
$('#toggleCategories').click();
assert.ok($('#breakdown').hidden);
roundTrip();

// Load two files with identical IDs and names alongside the active week.
const source = structuredClone(app.plan);
const target = structuredClone(source);
target.start = '2027-01-04';
target.categories.unshift({ name: 'Other', color: '#aaaaaa' });
target.blocks.forEach(b => { if (b.category !== null) b.category++; });
const full = { ...target, categories: Array(24).fill(target.categories[0]) };
const count = $$('.fileTab').length;
assert.ok($('#upload').multiple);
Object.defineProperty($('#upload'), 'files', {
  configurable: true, value: [source, {}, target, full].map(value => ({
    name: '<test>.json', text: async () => JSON.stringify(value),
  })),
});
await app.loadFile();
assert.match($('#modalTitle').textContent, /Unable/);
submit();
assert.equal($$('.fileTab').length, count + 3);
assert.deepEqual(app.plan, source);
assert.ok(!$('#fileTabs test'));
const tabAt = i => $(`[data-file="${i}"]`);
const [single, event] = app.plan.blocks;
document.elementFromPoint = () => tabAt(count + 1);
drag(single, 0, -1300);
assert.equal($('#moveFile').value, String(count + 1));
$('#modal .cancel').click();
assert.deepEqual(app.plan, source);
drag(single, 0, -1300);
change($('#moveDay'), '4');
submit();
delete document.elementFromPoint;
assert.equal(app.plan.blocks.at(-1).day, 4);
assert.notEqual(app.plan.blocks.at(-1).id, single.id);
assert.equal(app.plan.blocks.at(-1).category, null);
roundTrip();
tabAt(count).click();
assert.equal(app.plan.blocks.length, 2);
edit(event);
$('#move').click();
change($('#moveFile'), String(count + 2));
submit();
assert.ok(!$('#moveWarning').hidden);
assert.equal(stored().files[count + 2].plan.blocks.length, 3);
change($('#moveFile'), String(count + 1));
$('#moveSeries').click();
submit();
const moved = app.plan.blocks.slice(-2);
assert.equal(moved[0].notes, 'Bring a hat');
assert.ok(moved[0].done && moved[0].allDay && moved[0].series);
assert.equal(moved[0].series, moved[1].series);
assert.notEqual(moved[0].series, event.series);
assert.equal(moved[0].category, 1);
assert.deepEqual(moved.map(b => b.day), [6, 2]);
assert.equal(stored().files[count].plan.blocks.length, 0);
roundTrip();
edit(moved[0]);
$('#move').click();
change($('#moveFile'), String(count));
submit();
assert.equal(app.plan.blocks[0].series, null);
assert.equal(stored().files[count + 1].plan.blocks.at(-1).series, null);
$(`[data-close="${count}"]`).click();
$('#modal .cancel').click();
assert.equal($$('.fileTab').length, count + 3);
$(`[data-close="${count}"]`).click();
submit();
assert.equal($$('.fileTab').length, count + 2);
roundTrip();
$('#new').click();
submit();
assert.equal(app.plan.categories.length, 6);
assert.ok(!app.plan.weekly);
assert.throws(() => app.validate({ ...exampleFile, version: 1 }));
assert.throws(() =>
  app.validate({ ...exampleFile, blocks: [exampleFile.blocks[0], { ...exampleFile.blocks[1], day: 0 }] })
);
await upload(await file.text());
const restored = launch();
assert.deepEqual(restored.plan, backup);
assert.equal(restored.$$('.fileTab').length, stored().files.length);
assert.equal(restored.$('#storageWarning').hidden, true);
const unreadable = '{"workspace":1,"files":[]}';
localStorage.setItem('weekflow.plan.v3', unreadable);
assert.equal(launch().$('#storageWarning').hidden, false);
assert.equal(localStorage.getItem('weekflow.plan.v3'), unreadable);
console.log(
  'Passed multi-file transfers, week setup, 15-minute clicks, all-day blocks, drag selection, moves, resize, reset, repeat-day edits, status, edits, category picker and distribution, links, notes, reports, print content, validation, file round trip and local restore.'
);
await env.happyDOM.close();
