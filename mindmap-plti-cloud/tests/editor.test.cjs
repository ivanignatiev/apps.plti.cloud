const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => browser.close());
async function open(t) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
  page.setDefaultTimeout(2500);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href);
  const node = (id) => page.locator('.topic[data-id="' + id + '"]');
  const click = (act) =>
    page
      .locator('[data-act="' + act + '"]:visible')
      .first()
      .click();
  const press = (key) => page.keyboard.press(key);
  const read = () => page.evaluate(() => JSON.parse(JSON.stringify(validate(data))));
  return { page, node, click, press, read };
}
async function chooseStyle(page, field, value) {
  await page.click('#' + field);
  await page.click(`#styleOptions [data-value="${value}"]`);
}
test('new map, inline typing, tasks, collapse, search, undo, redo and restore', async (t) => {
  const { page, node, click, press, read } = await open(t);
  await click('file');
  await page.click('#menu [data-act=new]');
  assert.equal((await read()).nodes.length, 1);
  await page.keyboard.type('Team');
  await press('Tab');
  await page.keyboard.type('Schedule');
  await press('Enter');
  await press('t');
  await press('Tab');
  await page.keyboard.type('Meet');
  await press('Enter');
  await press('t');
  const [, parent, child] = (await read()).nodes;
  assert.equal(parent.title, 'Schedule');
  assert.equal(child.parent, parent.id);
  await node(child.id).locator('.task').click();
  assert.equal(await node(parent.id).locator('.progress').innerText(), '100%');
  await node(parent.id).click();
  await press('Space');
  assert.equal(await node(child.id).count(), 0);
  await press('Control+f');
  await page.fill('#query', 'meet');
  assert.equal(await node(child.id).count(), 1);
  await press('Escape');
  await press('Control+z');
  assert.equal(await node(child.id).count(), 0);
  await press('Control+Shift+z');
  assert.equal(await node(child.id).count(), 1);
  const saved = await read();
  await page.reload();
  assert.deepEqual(await read(), saved);
});
test('multi-select, group drag, reconnect, detach, copy and delete', async (t) => {
  const { page, node, click, press, read } = await open(t);
  await node('b0-0').click();
  await node('b0-1').click({ modifiers: ['Shift'] });
  assert.equal(await page.locator('.topic.chosen').count(), 2);
  await node('b0-1').dragTo(node('b2'));
  assert.ok((await read()).nodes.filter((n) => ['b0-0', 'b0-1'].includes(n.id)).every((n) => n.parent === 'b2'));
  await click('undo');
  assert.equal((await read()).nodes.find((n) => n.id === 'b0-1').parent, 'b0');
  await node('b1').click();
  await press('Control+c');
  await node('b2').click();
  await press('Control+v');
  assert.equal((await read()).nodes.length, 29);
  await click('more');
  await click('detach');
  assert.equal((await read()).nodes.filter((n) => !n.parent).length, 2);
  await press('Delete');
  assert.equal((await read()).nodes.length, 25);
});
test('relationships, summaries, styles and outline', async (t) => {
  const { page, node, click, read } = await open(t);
  for (const kind of ['relationship', 'summary']) {
    await node('b0-0').click();
    await node('b0-2').click({ modifiers: ['Shift'] });
    await click(kind);
    await page.fill('#label', kind);
    await page.click('#modal .primary');
  }
  assert.equal(await page.locator('.annotation').count(), 2);
  await node('b0').click();
  await page.waitForSelector('#name');
  for (const layout of ['logic', 'tree', 'org', 'timeline', 'fishbone', 'radiant']) {
    await chooseStyle(page, 'layout', layout);
    assert.equal((await read()).nodes[1].layout, layout);
    assert.doesNotMatch(await page.innerHTML('#edges'), /NaN|undefined/);
  }
  await click('style');
  assert.equal(await page.locator('#name').count(), 0);
  await page.click('[data-scheme="Coast"]');
  await click('details');
  await page.locator('.swatches [data-color]').first().click();
  const saved = await read();
  assert.equal(saved.nodes[1].color, saved.palette[0]);
  await click('hidePanel');
  await click('outline');
  assert.equal(await page.locator('.outlineRow').count(), 25);
  await click('map');
  assert.deepEqual(await read(), saved);
});
test('emoji, link, rich notes, Save As, Markdown and file import', async (t) => {
  const { page, node, click, press, read } = await open(t);
  await node('b0').dblclick();
  await page.keyboard.type('Research');
  await press('Enter');
  await click('emoji');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.fill('#symbol', '👩🏽‍💻');
  await page.click('#emojiOptions .primary');
  await press('Control+k');
  await page.fill('#url', 'https://example.test/');
  await page.click('#modal .primary');
  await press('n');
  await page.keyboard.type('Hello');
  await press('ControlOrMeta+a');
  await page.click('[data-format=bold]');
  await click('hidePanel');
  const saved = await read();
  assert.equal(saved.nodes[1].title, 'Research');
  assert.equal(saved.nodes[1].emoji, '👩🏽‍💻');
  assert.match(saved.nodes[1].notes, /<b>Hello<\/b>/);
  await page.evaluate(() => {
    window.outputs = [];
    window.showSaveFilePicker = async ({ suggestedName: name }) => ({
      name,
      createWritable: async () => ({
        write: (text) => window.outputs.push({ name, text }),
        close: () => {},
      }),
    });
  });
  await press('Control+s');
  await click('file');
  await click('markdown');
  const [backup, md] = await page.evaluate(() => window.outputs);
  assert.equal(backup.name, 'Product launch.jmindmap');
  assert.deepEqual(JSON.parse(backup.text), saved);
  assert.equal(md.name, 'Product launch.md');
  assert.match(md.text, /Research\]\(<https:\/\/example.test\/>\)/);
  assert.match(md.text, /> Hello/);
  assert.match(md.text, /- \[x\] Final checks/);
  await page.setInputFiles('#load', {
    name: backup.name,
    mimeType: 'application/json',
    buffer: Buffer.from(backup.text),
  });
  await page.waitForSelector('[data-file="1"]');
  assert.deepEqual(await read(), saved);
});
test('rejects invalid graphs and unsafe links, strips imported note markup', async (t) => {
  const { page } = await open(t);
  const results = await page.evaluate(() => {
    const invalid = [
      (m) => m.nodes.push({ ...m.nodes[0] }),
      (m) => (m.nodes[1].parent = 'missing'),
      (m) => (m.nodes[1].parent = m.nodes[2].id),
      (m) => (m.nodes[2].emoji = 'ab'),
      (m) => (m.nodes[1].url = 'javascript:alert(1)'),
      (m) => m.summaries.push({ ids: ['root', 'missing'], label: 'title' }),
      (m) => m.relationships.push({ from: 'root', to: 'root', label: '' }),
    ];
    return invalid.map((edit) => {
      const m = example();
      edit(m);
      try {
        validate(m);
        return false;
      } catch {
        return true;
      }
    });
  });
  assert.ok(results.every(Boolean));
  assert.equal(
    await page.evaluate(() =>
      sanitize('<img src=x onerror=alert(1)><b onclick="bad()">Hello</b><script>bad()</script>'),
    ),
    '<b>Hello</b>',
  );
});
test('free movement, floating topics, link creation and branch placement', async (t) => {
  const { page, node, click, press, read } = await open(t);
  const a = await node('b0-2').boundingBox();
  await page.mouse.move(a.x + 20, a.y + 8);
  await page.mouse.down();
  await page.mouse.move(a.x + 68, a.y + 47, { steps: 5 });
  await page.mouse.up();
  const moved = (await read()).nodes.find((n) => n.id === 'b0-2');
  assert.equal(moved.parent, 'b0');
  assert.ok(moved.x > 0 && moved.y > 0);
  await click('floating');
  await page.keyboard.type('Maybe');
  await press('Enter');
  const floating = (await read()).nodes.at(-1);
  assert.equal(floating.parent, null);
  await node(floating.id).dragTo(node('b3'));
  assert.equal((await read()).nodes.find((n) => n.id === floating.id).parent, 'b3');
  await click('addMenu');
  await click('urlTopic');
  await page.fill('#linkTitle', 'Read');
  await page.fill('#url', 'https://example.test/');
  await page.click('#modal .primary');
  assert.equal((await read()).nodes.at(-1).title, 'Read');
  const side = async (id) => page.evaluate((id) => boxes.get(id).side, id);
  const before = await side('b1');
  await node('b0').click();
  await press('Enter');
  await press('Enter');
  assert.equal(await side('b1'), before);
});
test('cancelling Save As leaves the map untouched and fallback downloads valid JSON', async (t) => {
  const { page, click, press, read } = await open(t);
  const saved = await read();
  await page.evaluate(() => {
    window.showSaveFilePicker = async () => {
      throw new DOMException('Cancelled', 'AbortError');
    };
  });
  await press('Control+s');
  assert.equal(await page.locator('#toast').isVisible(), false);
  assert.deepEqual(await read(), saved);
  await page.evaluate(() => (window.showSaveFilePicker = undefined));
  await click('file');
  await click('save');
  const download = page.waitForEvent('download');
  await page.click('#modal .primary');
  const file = await download;
  assert.equal(file.suggestedFilename(), 'Product launch.jmindmap');
  assert.deepEqual(JSON.parse(require('node:fs').readFileSync(await file.path(), 'utf8')), saved);
});
test('touch pinch scales the map, fit restores all topics and Home centers the root', async (t) => {
  const { page, node, click } = await open(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const session = await page.context().newCDPSession(page);
  const touch = (type, points) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((x, id) => ({ x, id, y: 260 })) });
  const zoom = () => page.evaluate(() => view.k);
  const start = await zoom();
  await touch('touchStart', [140, 240]);
  await touch('touchMove', [90, 290]);
  await touch('touchEnd', []);
  assert.ok((await zoom()) > start);
  await click('fit');
  for (const id of ['b0-0', 'b5-2']) {
    const b = await node(id).boundingBox();
    assert.ok(b.x > 0 && b.x + b.width < 390);
  }
  await click('center');
  const b = await node('root').boundingBox();
  assert.ok(Math.abs(b.x + b.width / 2 - 195) < 1);
});

test('central toggle remains visible, hover controls add children and siblings at the hovered topic', async (t) => {
  const { page, node, read, press } = await open(t);
  const fold = node('root').locator('.fold');
  assert.equal(await fold.evaluate((el) => getComputedStyle(el).opacity), '1');
  await fold.click();
  assert.equal(await page.locator('.topic').count(), 1);
  await fold.click();
  assert.equal(await page.locator('.topic').count(), 25);
  await node('b0').hover();
  await node('b0').locator('.addNearby [data-act="child"]').click();
  await page.keyboard.type('Milestone');
  await press('Enter');
  const added = (await read()).nodes.at(-1);
  assert.equal(added.title, 'Milestone');
  assert.equal(added.parent, 'b0');
  await node('b1-0').hover();
  const sibling = node('b1-0').locator('.addNearby [data-act="sibling"]');
  const box = await node('b1-0').boundingBox(),
    below = await sibling.boundingBox();
  assert.ok(below.y > box.y + box.height - 2);
  assert.ok(Math.abs(below.x + below.width / 2 - (box.x + box.width / 2)) < 1);
  await sibling.click();
  await page.keyboard.type('After');
  await press('Enter');
  const siblings = (await read()).nodes.filter((n) => n.parent === 'b1');
  assert.equal(siblings[1].title, 'After');
});

test('tree stacks indented subtrees and org places children across; map defaults and overrides are independent', async (t) => {
  const { page, node, read, click } = await open(t);
  await click('style');
  await chooseStyle(page, 'layout', 'tree');
  const position = (id) => node(id).boundingBox();
  const root = await position('root'),
    a = await position('b0'),
    b = await position('b1');
  assert.ok(a.x > root.x && Math.abs(a.x - b.x) < 1);
  assert.ok((await position('b0-0')).x > a.x);
  assert.ok(b.y > (await position('b0-2')).y);
  await chooseStyle(page, 'layout', 'org');
  const first = await position('b0'),
    second = await position('b1');
  assert.ok(second.x > first.x + first.width && Math.abs(first.y - second.y) < 1);
  await chooseStyle(page, 'border', 'solid');
  await click('undo');
  assert.equal((await read()).border, undefined);
  await click('redo');
  await node('b0').click();
  await page.waitForSelector('#name');
  await chooseStyle(page, 'layout', 'tree');
  await chooseStyle(page, 'border', 'dashed');
  const border = (id) => node(id).evaluate((el) => getComputedStyle(el).borderTopStyle);
  assert.equal(await border('b0'), 'dashed');
  assert.equal(await border('b0-1'), 'solid');
  await page.click('#emojiButton');
  await page.click('[data-emoji="🌱"]');
  const saved = await read();
  assert.equal(saved.layout, 'org');
  assert.equal(saved.nodes[1].layout, 'tree');
  assert.equal(saved.nodes[1].emoji, '🌱');
  await page.reload();
  assert.deepEqual(await read(), saved);
});

test('summary encloses descendants and all connectors follow a drag before release or cancel', async (t) => {
  const { page, node, read, press } = await open(t);
  await page.evaluate(() => {
    edit(() => {
      data.nodes.push({ id: 'grandchild', parent: 'b0-0', title: 'Deep', x: -50, y: -55 });
      data.summaries.push({ ids: ['b0', 'b2'], label: 'Phase one' });
      data.relationships.push({ from: 'b0', to: 'b1', label: ' informs ' });
    });
    fit();
  });
  const saved = await read();
  const brace = () => page.locator('[data-summary="0"]').boundingBox();
  const edge = () => page.locator('path[marker-end]').getAttribute('d');
  const branch = () => page.locator('#edges > path').first().getAttribute('d');
  const area = await brace(),
    child = await node('grandchild').boundingBox();
  assert.ok(area.x + area.width < child.x && area.y <= child.y + 1);
  const end = await node('b2-2').boundingBox();
  assert.ok(area.y + area.height >= end.y + end.height - 1);
  const before = await edge(),
    previous = await branch();
  const topic = await node('b0').boundingBox();
  await page.mouse.move(topic.x + 20, topic.y + 10);
  await page.mouse.down();
  await page.mouse.move(topic.x - 15, topic.y - 30, { steps: 4 });
  assert.notEqual(await edge(), before);
  assert.notEqual(await branch(), previous);
  assert.ok(Math.abs((await brace()).y - area.y + 40) < 1);
  assert.deepEqual(await read(), saved);
  await press('Escape');
  await page.mouse.up();
  assert.equal(await edge(), before);
  assert.deepEqual(await read(), saved);
  await node('b0').hover();
  await node('b0').locator('.fold').click();
  assert.ok((await brace()).height < area.height);
});

test('parent task ring follows descendant completion, including collapsed tasks', async (t) => {
  const { node, click, page } = await open(t);
  const progress = node('b5').locator('.progress');
  const ring = node('b5').locator('.ring');
  assert.equal(await progress.textContent(), '33%');
  await node('b5-1').locator('.task').click();
  assert.equal(await progress.textContent(), '67%');
  assert.equal(await ring.evaluate((el) => el.style.getPropertyValue('--done')), '67%');
  await node('b5').hover();
  await node('b5').locator('.fold').click();
  await ring.click();
  assert.equal(await progress.textContent(), '100%');
  await click('undo');
  assert.equal(await progress.textContent(), '67%');
  await click('outline');
  assert.equal(await page.locator('.outlineRow .progress').textContent(), '67%');
});

test('header creates a blank map without modifying the existing map', async (t) => {
  const { page, read, press } = await open(t);
  const original = await read();
  await page.click('#newMap');
  const fresh = await read();
  assert.deepEqual(fresh.nodes, [{ id: 'root', title: 'Central topic', parent: null }]);
  assert.deepEqual(fresh.relationships, []);
  assert.deepEqual(fresh.summaries, []);
  await page.keyboard.type('Independent');
  await press('Enter');
  assert.equal((await read()).nodes[0].title, 'Independent');
  await page.click('[data-file="0"]');
  assert.deepEqual(await read(), original);
});

test('style previews resolve defaults, inherited branch layout, and individual shapes', async (t) => {
  const { page, node, read, click, press } = await open(t);
  await click('style');
  for (const key of ['layout', 'shape', 'border']) {
    assert.equal(await page.locator('#' + key + ' .preview').count(), 1);
    await page.click('#' + key);
    assert.ok((await page.locator('#styleOptions .preview').count()) >= 5);
    assert.equal(await page.locator('#styleOptions [role=option]:not(:has(.preview))').count(), 0);
    await press('Escape');
  }
  await chooseStyle(page, 'shape', 'pill');
  await chooseStyle(page, 'border', 'dotted');
  await node('b0').click();
  await page.waitForSelector('#name');
  assert.match(await page.innerText('#shape'), /Inherited.*Capsule/);
  assert.match(await page.innerText('#border'), /Inherited.*Dotted/);
  assert.match(await page.innerText('#layout'), /Inherited.*Radiant/);
  await chooseStyle(page, 'layout', 'tree');
  await node('b0-1').click();
  assert.match(await page.innerText('#layout'), /Inherited.*Tree chart/);
  for (const shape of ['ellipse', 'leaf', 'rectangle', 'rounded']) {
    await chooseStyle(page, 'shape', shape);
    assert.equal(await node('b0-1').getAttribute('data-shape'), shape);
    assert.equal(await node('b0-2').getAttribute('data-shape'), 'pill');
  }
  await page.focus('#shape');
  await press('ArrowDown');
  await press('Home');
  await press('Enter');
  assert.equal(await node('b0-1').getAttribute('data-shape'), 'pill');
  assert.equal((await read()).nodes.find((n) => n.id === 'b0-1').shape, undefined);
});

test('dragging a relationship label saves its offset, supports undo and resets independently', async (t) => {
  const { page, node, click, read, press } = await open(t);
  await node('b0').click();
  await node('b1').click({ modifiers: ['Shift'] });
  await click('relationship');
  await page.fill('#label', 'Supports');
  await page.click('#modal .primary');
  await click('out');
  const label = page.locator('.annotation[data-act=relationship]');
  const start = await label.boundingBox();
  async function move() {
    await page.mouse.move(start.x + 8, start.y + 8);
    await page.mouse.down();
    await page.mouse.move(start.x + 98, start.y + 58, { steps: 5 });
  }
  await move();
  await press('Escape');
  await page.mouse.up();
  assert.deepEqual(await label.boundingBox(), start);
  await move();
  await page.mouse.up();
  assert.equal(await page.locator('dialog[open]').count(), 0);
  const moved = await label.boundingBox();
  assert.ok(Math.abs(moved.x - start.x - 90) < 1 && Math.abs(moved.y - start.y - 50) < 1);
  const saved = await read();
  assert.ok(saved.relationships[0].labelX > 90);
  await click('undo');
  assert.deepEqual(await label.boundingBox(), start);
  await click('redo');
  await page.reload();
  assert.deepEqual(await read(), saved);
  await label.click();
  await page.check('#resetLabel');
  await page.click('#modal .primary');
  assert.deepEqual((await read()).relationships, [{ from: 'b0', to: 'b1', label: 'Supports' }]);
});

test('style choices stay open when scrolled into view in the mobile inspector', async (t) => {
  const { page, node, read, press } = await open(t);
  await page.setViewportSize({ width: 375, height: 720 });
  await page.click('#newMap');
  await press('Enter');
  await node('root').click();
  await chooseStyle(page, 'border', 'dotted');
  await chooseStyle(page, 'shape', 'ellipse');
  await chooseStyle(page, 'layout', 'logic');
  const root = (await read()).nodes[0];
  assert.equal(root.border, 'dotted');
  assert.equal(root.shape, 'ellipse');
  assert.equal(root.layout, 'logic');
});

test('linking ends the selection and only the dragged endpoint follows the pointer', async (t) => {
  const { page, node, read, click } = await open(t);
  await click('relationship');
  await node('b0').click();
  await node('b1').click();
  await page.fill('#label', 'Informs');
  await page.click('#modal .primary');
  assert.equal(await page.locator('.topic.chosen').count(), 0);
  const label = page.locator('.annotation');
  const edge = page.locator('path[marker-end]');
  const start = await label.boundingBox();
  const before = await edge.getAttribute('d');
  const fixed = await node('b1').boundingBox();
  const moving = await node('b0').boundingBox();
  await page.mouse.move(moving.x + 20, moving.y + 12);
  await page.mouse.down();
  await page.mouse.move(moving.x + 65, moving.y - 45, { steps: 5 });
  assert.deepEqual(await node('b1').boundingBox(), fixed);
  assert.notDeepEqual(await label.boundingBox(), start);
  assert.notEqual(await edge.getAttribute('d'), before);
  await page.mouse.up();
  assert.deepEqual(await node('b1').boundingBox(), fixed);
  const map = await read();
  assert.equal(map.nodes.find((n) => n.id === 'b1').x, undefined);
  assert.ok(map.nodes.find((n) => n.id === 'b0').x > 0);
  assert.deepEqual(map.relationships, [{ from: 'b0', to: 'b1', label: 'Informs' }]);
});

test('Select toggles topics and adds a rectangle with the mouse, then moves the group', async (t) => {
  const { page, node, read, click } = await open(t);
  await click('select');
  await node('b1').click();
  await node('b2').click();
  await node('b1').click();
  assert.equal(await page.locator('.topic.chosen').count(), 1);
  const first = await node('b0-0').boundingBox();
  const second = await node('b0-1').boundingBox();
  await page.mouse.move(first.x - 8, first.y - 6);
  await page.mouse.down();
  await page.mouse.move(second.x + second.width, second.y + second.height + 4, { steps: 6 });
  await page.mouse.up();
  assert.equal(await page.locator('.topic.chosen').count(), 3);
  await node('b2').click();
  await click('select');
  await node('b0-1').dragTo(node('b3'));
  assert.deepEqual(
    (await read()).nodes.filter((n) => ['b0-0', 'b0-1'].includes(n.id)).map((n) => n.parent),
    ['b3', 'b3'],
  );
});

test('inherited color follows the parent, including after reparenting, and Auto restores the scheme', async (t) => {
  const { page, node, read, click } = await open(t);
  const base = (id) => page.evaluate((id) => boxes.get(id).base, id);
  await node('b0').click();
  await page.click('[data-color=inherit]');
  assert.equal(await base('b0'), await base('root'));
  await click('autoColor');
  assert.equal(await base('b0'), (await read()).palette[0]);
  await node('b0-0').click();
  await page.locator('.swatches button').nth(3).click();
  await page.click('[data-color=inherit]');
  await node('b0').click();
  await page.locator('.swatches button').nth(2).click();
  assert.equal(await base('b0-0'), (await read()).palette[2]);
  await node('b0-0').click();
  assert.match(await page.innerText('[data-color=inherit]'), /Inherited\s*#ED659E/);
  await node('b0-0').dragTo(node('b1'));
  assert.equal(await base('b0-0'), await base('b1'));
  assert.equal((await read()).nodes.find((n) => n.id === 'b0-0').color, 'inherit');
});

test('last topic shape and border carry across creation types and reset independently', async (t) => {
  const { page, node, read, click, press } = await open(t);
  await node('b0').click();
  await chooseStyle(page, 'shape', 'leaf');
  await chooseStyle(page, 'border', 'dashed');
  await page.reload();
  const check = async () => {
    const id = await page.locator('.topic.chosen').getAttribute('data-id');
    const n = (await read()).nodes.find((n) => n.id === id);
    assert.equal(n.shape, 'leaf');
    assert.equal(n.border, 'dashed');
  };
  await node('b1').click();
  for (const key of ['Tab', 'Enter']) {
    await press(key);
    await press('Enter');
    await check();
  }
  await click('floating');
  await press('Enter');
  await check();
  await click('addMenu');
  await click('urlTopic');
  await page.fill('#url', 'https://example.test/');
  await page.click('#modal .primary');
  await check();
  await click('details');
  await chooseStyle(page, 'shape', '');
  await click('child');
  await press('Enter');
  const last = (await read()).nodes.at(-1);
  assert.equal(last.shape, undefined);
  assert.equal(last.border, 'dashed');
  await click('style');
  await click('clearRecent');
  assert.equal((await read()).newTopic, undefined);
  assert.equal((await read()).nodes.at(-1).border, 'dashed');
  await click('undo');
  assert.deepEqual((await read()).newTopic, { border: 'dashed' });
  await click('new');
  assert.equal((await read()).newTopic, undefined);
});

test('custom schemes support hex editing, ordering, switching, reload, removal and undo', async (t) => {
  const { page, read, click } = await open(t);
  const original = await read();
  await click('style');
  await page.click('#newScheme');
  await page.fill('#schemeName', 'Coastal');
  await page.fill('[aria-label="Hex color 1"]', 'invalid');
  await page.click('#modal .primary');
  assert.deepEqual(await read(), original);
  await page.fill('[aria-label="Hex color 1"]', '#226633');
  await page.click('[aria-label="Move up 2"]');
  await page.click('[aria-label="Remove color 1"]');
  await page.click('#addColor');
  await page.fill('[aria-label="Hex color 6"]', '#aabbcc');
  await page.click('#modal .primary');
  const saved = await read();
  assert.deepEqual(saved.palette, ['#226633', ...original.palette.slice(2), '#aabbcc']);
  assert.deepEqual(saved.schemes, [{ name: 'Coastal', colors: saved.palette }]);
  await page.click('[data-scheme=Coast]');
  await page.reload();
  await click('style');
  await page.click('[data-scheme="0"]');
  assert.deepEqual(await read(), saved);
  await page.click('[data-edit-scheme="0"]');
  await page.fill('#schemeName', 'Revised');
  await page.click('#modal .primary');
  assert.equal((await read()).schemes[0].name, 'Revised');
  await page.click('[data-edit-scheme="0"]');
  await page.click('#modal .danger');
  assert.deepEqual(await read(), original);
  await click('undo');
  assert.deepEqual((await read()).palette, saved.palette);
});
