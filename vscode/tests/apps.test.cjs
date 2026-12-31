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
  const take = (type) => sent.splice(0).filter((message) => message.type === type);
  return { win, send, take, $: (selector) => win.document.querySelector(selector) };
}
const blank = (app) => {
  const page = open(app, '');
  const text = JSON.stringify(page.win.api.newPlan(), null, 2);
  page.win.close();
  return text;
};
const rename = {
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
    area.dispatchEvent(new page.win.Event('input'));
    assert.deepEqual(page.take('edit'), []);
    page.send({ type: 'flush', id: 'save' });
    const messages = page.take('edit');
    assert.equal(messages.length, 1);
    assert.match(messages[0].text, /Typed/);
    page.win.close();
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
    const [{ items }] = page.take('pick');
    page.send({ type: 'picked', index: items.findIndex((label) => /report/i.test(label)) });
    const [{ html }] = page.take('print');
    assert.match(html, /^<!doctype html>/);
    assert.doesNotMatch(html, /<script|<dialog/);
    page.win.close();
  });
}
