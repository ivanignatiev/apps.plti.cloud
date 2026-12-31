// Runs each built webview page with a fake VS Code API.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { Window } = require('happy-dom');

const extension = path.join(__dirname, '..', 'dist', 'extension');
const apps = require(path.join(extension, 'apps.json'));
const manifest = require(path.join(extension, 'package.json'));

function open(app, text) {
  const html = fs.readFileSync(path.join(extension, 'apps', `${app.id}.html`), 'utf8');
  const [, code] = html.match(/<script nonce="{{NONCE}}">([\s\S]*)<\/script>/);
  const win = new Window({ url: 'https://webview.invalid/' });
  const sent = [];
  win.acquireVsCodeApi = () => ({ postMessage: (message) => sent.push(message) });
  win.document.write(html.replace(code, '').replace('{{DOCUMENT}}', () => JSON.stringify(text).replaceAll('<', '\\u003c')));
  win.eval(code + '\nwindow.api = { host, newPlan, createWorkspace, persist };');
  const send = (data) => win.dispatchEvent(new win.MessageEvent('message', { data }));
  const take = (...types) => sent.splice(0).filter((message) => types.includes(message.type));
  return { win, send, take, $: (selector) => win.document.querySelector(selector) };
}
const blank = (app) => {
  const page = open(app, '');
  const text = JSON.stringify(page.win.api.newPlan(), null, 2);
  page.win.close();
  return text;
};
const rename = {
  meeting: { title: 'Changed <b>outside</b>' },
  week: { weekly: 'Changed <b>outside</b>' },
  roadmap: { notes: 'Changed <b>outside</b>' },
  mindmap: { nodes: [{ id: 'root', parent: null, title: 'Ideas', notes: 'Changed <b>outside</b>' }] },
};

for (const app of apps) {
  test(`${app.name}: every registered command exists`, () => {
    const page = open(app, blank(app));
    assert.deepEqual(Object.keys(page.win.api.host.commands).sort(), app.commands.map(({ id }) => id).sort());
    const contributed = manifest.contributes.commands.map(({ command }) => command);
    for (const { id } of [...app.commands, { id: 'new' }]) assert.ok(contributed.includes(`productivityApps.${app.id}.${id}`));
    if (app.statusCommand) assert.ok(app.commands.some(({ id }) => id === app.statusCommand));
    page.win.close();
  });

  test(`${app.name}: has no web header, footer or file menu`, () => {
    const page = open(app, blank(app));
    for (const selector of ['header', '.siteFooter', '#fileTabs', 'input[type="file"]', '#aboutDialog'])
      assert.equal(page.$(selector), null, selector);
    assert.doesNotMatch(fs.readFileSync(path.join(extension, 'apps', `${app.id}.html`), 'utf8'), /localStorage\./);
    page.win.close();
  });

  test(`${app.name}: opening a file does not edit it`, () => {
    for (const text of ['', blank(app), JSON.stringify(JSON.parse(blank(app)))]) {
      const page = open(app, text);
      page.win.api.persist();
      assert.deepEqual(page.take('edit'), []);
      page.win.close();
    }
  });

  test(`${app.name}: outside changes are shown without an edit`, () => {
    const page = open(app, blank(app));
    const next = { ...JSON.parse(blank(app)), ...rename[app.id] };
    page.send({ type: 'update', text: JSON.stringify(next) });
    assert.match(page.$('.rich').textContent, /Changed outside/);
    page.win.api.persist();
    assert.deepEqual(page.take('edit'), []);
    page.win.close();
  });

  test(`${app.name}: typed notes are sent before a save`, () => {
    const page = open(app, blank(app));
    const area = page.$('.rich');
    area.focus();
    area.innerHTML = 'Typed';
    area.dispatchEvent(new page.win.Event('input', { bubbles: true }));
    assert.deepEqual(page.take('edit'), []);
    page.send({ type: 'flush', id: 'save' });
    const messages = page.take('edit');
    assert.equal(messages.length, 1);
    assert.match(messages[0].text, /Typed/);
    page.win.close();
  });

  test(`${app.name}: a VS Code paste inserts once after the host command and saves`, async (t) => {
    const page = open(app, blank(app));
    t.after(() => page.win.close());
    const { win } = page;
    const area = page.$('.rich[contenteditable]');
    area.focus();
    const clipboardData = new win.DataTransfer();
    clipboardData.setData('text/plain', 'Pasted');
    clipboardData.setData('text/html', '<b onclick="bad()">Pasted</b>');
    const event = new win.ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true });
    const commands = [];
    win.document.execCommand = (command, _, value) => {
      commands.push([command, value]);
      if (command === 'insertHTML') area.innerHTML = value;
      else area.textContent = value;
      area.dispatchEvent(new win.Event('input', { bubbles: true }));
      return true;
    };
    area.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
    assert.deepEqual(commands, [], 'Chromium rejects recursive editing commands');
    clipboardData.clearData();
    await Promise.resolve();
    const rich = app.id === 'roadmap' || app.id === 'meeting';
    assert.deepEqual(commands, [rich ? ['insertHTML', '<b>Pasted</b>'] : ['insertText', 'Pasted']]);
    page.send({ type: 'flush', id: 'save' });
    assert.match(page.take('edit')[0].text, /Pasted/);
  });

  test(`${app.name}: an unreadable file is never replaced`, () => {
    const page = open(app, '{"version": 99}');
    assert.ok(page.$('#fileProblem').open);
    assert.match(page.$('#fileProblemReason').textContent, /version|missing/);
    assert.ok(page.take('status').every(({ title, text }) => !title && !text), 'No week or year is shown');
    page.win.api.persist();
    page.send({ type: 'flush', id: 'save' });
    assert.deepEqual(page.take('edit'), []);
    page.send({ type: 'update', text: blank(app) });
    assert.ok(!page.$('#fileProblem').open);
    assert.match(page.take('status').at(-1).title, /\d/);
    page.win.close();
  });

  if (app.commands.some(({ id }) => id === 'markdown')) {
    test(`${app.name}: exports its outline as Markdown`, () => {
      const page = open(app, blank(app));
      page.send({ type: 'command', id: 'markdown' });
      assert.match(page.take('markdown')[0].text, /^# Central topic/);
      page.win.close();
    });
  }

  if (app.commands.some(({ id }) => id === 'print')) test(`${app.name}: printing sends a page without scripts`, () => {
    const page = open(app, blank(app));
    page.send({ type: 'command', id: 'print' });
    // Editors with several print layouts ask the user to select one first.
    let [result] = page.take('pick', 'print');
    if (result.type === 'pick') {
      page.send({ type: 'picked', index: result.items.findIndex((label) => /report/i.test(label)) });
      [result] = page.take('print');
    }
    const { html } = result;
    assert.match(html, /^<!doctype html>/);
    assert.doesNotMatch(html, /<script|<dialog/);
    page.win.close();
  });
}

test('Meeting: saving a running timer captures the latest sample and reopening pauses it', (t) => {
  const app = apps.find(({ id }) => id === 'meeting');
  const page = open(app, blank(app));
  t.after(() => page.win.close());
  let now = 10000, sample;
  t.mock.method(page.win.Date, 'now', () => now);
  t.mock.method(page.win, 'setInterval', (callback) => { sample = callback });
  page.$('#start').click();
  now += 1000;
  sample();
  assert.equal(JSON.parse(page.take('edit')[0].text).agenda[0].elapsed, 1000);
  now += 5000;
  sample();
  assert.deepEqual(page.take('edit'), [], 'Timer ticks do not fill the undo history');
  now += 50;
  page.send({ type: 'flush', id: 'save' });
  const [{ text }] = page.take('edit');
  assert.equal(JSON.parse(text).agenda[0].elapsed, 6050);
  const reopened = open(app, text);
  t.after(() => reopened.win.close());
  assert.equal(reopened.$('#start').textContent, 'Resume');
  reopened.send({ type: 'command', id: 'report' });
  assert.equal(reopened.$('#report').hidden, false);
  assert.match(reopened.$('#reportBody').textContent, /00:06/);
  reopened.send({ type: 'command', id: 'workspace' });
  assert.equal(reopened.$('#room').hidden, false);
  assert.deepEqual(reopened.take('edit'), []);
});
