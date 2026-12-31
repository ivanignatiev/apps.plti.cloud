// Checks each published JSON Schema against the validator that the app uses.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const Ajv = require('ajv/dist/2020');

const extension = path.join(__dirname, '..', 'dist', 'extension');
const skill = path.join(extension, 'skills', 'productivity-apps');
const apps = require(path.join(extension, 'apps.json'));
const manifest = require(path.join(extension, 'package.json'));

const isDate = (text) => Number.isFinite(Date.parse(text)) && new Date(text).toISOString().slice(0, 10) === text;
const ajv = new Ajv({ strict: true, allowUnionTypes: true, formats: { date: isDate, 'single-emoji': true } });

// Each edit changes the example of the format document. The schema and the app must agree on the result.
const edits = {
  meeting: {
    accepted: [
      (p) => Object.assign(p, { start: null, agenda: [], current: -1 }),
      (p) => Object.assign(p, { start: '23:59', duration: 1440, removedTime: 1234 }),
      (p) => Object.assign(p, { running: true, savedAt: '2027-01-15T10:05:00.000Z' }),
      (p) => Object.assign(p.agenda[1], { target: 1, elapsed: 90000 }),
    ],
    rejected: [
      (p) => (p.version = 2),
      (p) => (p.format = 'meeting'),
      (p) => (p.extra = true),
      (p) => (p.date = '2027-02-29'),
      (p) => (p.start = '24:00'),
      (p) => (p.duration = 0),
      (p) => (p.removedTime = -1),
      (p) => (p.current = -2),
      (p) => (p.agenda[0].target = 1441),
      (p) => (p.agenda[0].elapsed = 0.5),
      (p) => (p.agenda[1].depth = -1),
      (p) => (p.agenda[1].covered = 1),
      (p) => delete p.minutes.actions,
      (p) => (p.minutes.next = null),
      (p) => (p.running = 'yes'),
      (p) => (p.savedAt = 'yesterday'),
    ],
  },
  mindmap: {
    accepted: [
      (p) => (p.nodes[0].layout = 'fishbone'),
      (p) => (p.nodes[1].color = 'inherit'),
      (p) => (p.newTopic = { shape: 'pill', border: 'double' }),
      (p) => (p.schemes = [{ name: 'Spring', colors: ['#ff4433', '#42EE00'] }]),
      (p) => (p.nodes[1].collapsed = true),
      (p) => (p.nodes[1].x = -2.5),
      (p) => Object.assign(p, { layout: 'org', border: 'dotted', shape: 'ellipse' }),
      (p) => Object.assign(p.nodes[1], { layout: 'org', border: 'double', shape: 'leaf' }),
      (p) => Object.assign(p.relationships[0], { labelX: -45, labelY: 10.5 }),
    ],
    rejected: [
      (p) => (p.version = 2),
      (p) => (p.nodes = []),
      (p) => (p.nodes[0].parent = 'prep'),
      (p) => (p.palette = ['green']),
      (p) => (p.palette = ['inherit']),
      (p) => (p.nodes[1].color = 'blue'),
      (p) => (p.newTopic = { shape: 'octagon' }),
      (p) => (p.newTopic = { border: 'solid', layout: 'org' }),
      (p) => (p.schemes = [{ name: '  ', colors: ['#ff4433'] }]),
      (p) => (p.schemes = [{ name: 'Spring', colors: [] }]),
      (p) => (p.schemes = [{ name: 'Spring', colors: Array(13).fill('#ff4433') }]),
      (p) => (p.nodes[1].id = '!'),
      (p) => (p.nodes[1].title = '  '),
      (p) => (p.nodes[1].layout = 'radial'),
      (p) => (p.nodes[1].border = 'thick'),
      (p) => (p.border = 'custom'),
      (p) => (p.nodes[1].shape = 'box'),
      (p) => (p.shape = 'triangle'),
      (p) => (p.relationships[0].labelX = -10000001),
      (p) => (p.relationships[0].labelY = 'up'),
      (p) => (p.layout = 'folders'),
      (p) => (p.nodes[1].url = 'javascript:alert(1)'),
      (p) => (p.nodes[1].todo = 1),
      (p) => (p.nodes[1].extra = true),
      (p) => delete p.relationships[0].from,
      (p) => (p.summaries[0].ids = ['pack', 'pack']),
    ],
  },
  week: {
    accepted: [
      (p) => (p.extra = 1),
      (p) => (p.categories = []) && p.blocks.forEach((b) => (b.category = null)),
      (p) => Object.assign(p.blocks[0], { start: 390, end: 405 }),
      (p) => Object.assign(p.blocks[0], { start: 1425, end: 1440 }),
      (p) => (p.blocks = []),
    ],
    rejected: [
      (p) => (p.version = 2),
      (p) => (p.start = '2025-02-29'),
      (p) => (p.start = '0999-01-01'),
      (p) => (p.number = 54),
      (p) => (p.hour12 = 'no'),
      (p) => (p.categories[0].name = ' '),
      (p) => (p.categories[0].name = 'x'.repeat(49)),
      (p) => (p.categories[0].color = 'red'),
      (p) => (p.categories = Array(25).fill(p.categories[0])),
      (p) => p.daily.pop(),
      (p) => delete p.weekly,
      (p) => (p.blocks[0].id = 'a b'),
      (p) => (p.blocks[0].day = 7),
      (p) => (p.blocks[0].start = 550),
      (p) => (p.blocks[0].start = 375),
      (p) => (p.blocks[0].end = 1455),
      (p) => (p.blocks[0].start = null),
      (p) => (p.blocks[0].allDay = true),
      (p) => (p.blocks[2].allDay = false),
      (p) => (p.blocks[0].title = ''),
      (p) => (p.blocks[0].title = 'x'.repeat(201)),
      (p) => (p.blocks[0].category = -1),
      (p) => (p.blocks[0].series = ''),
      (p) => delete p.blocks[0].notes,
      (p) => delete p.blocks[0].done,
    ],
  },
  roadmap: {
    accepted: [(p) => (p.streams = []), (p) => (p.streams[0].icon = '🌱')],
    rejected: [
      (p) => (p.version = 3),
      (p) => (p.extra = 1),
      (p) => (p.year = 999),
      (p) => (p.hiddenMonths = [1, 1]),
      (p) => (p.streams[0].title = ' '),
      (p) => (p.streams[0].goals[0].status = 'late'),
      (p) => delete p.streams[0].goals[0].ref,
    ],
  },
};

for (const app of apps) {
  test(`${app.name}: the schema agrees with the app`, (t) => {
    const { extension: type } = app.file;
    const [{ url }] = manifest.contributes.jsonValidation.filter(({ fileMatch }) => fileMatch === `*.${type}`);
    const matches = ajv.compile(require(path.join(extension, url)));
    const example = fs.readFileSync(path.join(skill, 'references', `${app.id}.md`), 'utf8').split('```json')[1].split('```')[0];
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'schema-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));

    const { accepted, rejected } = edits[app.id];
    const cases = [() => {}, ...accepted, ...rejected].map((edit, i) => {
      const plan = JSON.parse(example);
      edit(plan);
      const file = path.join(folder, `${i}.${type}`);
      fs.writeFileSync(file, JSON.stringify(plan));
      return { edit, plan, file, valid: i <= accepted.length };
    });
    const { stdout } = spawnSync(
      process.execPath,
      [path.join(skill, 'scripts', 'validate.cjs'), ...cases.map(({ file }) => file)],
      { encoding: 'utf8' }
    );
    const lines = stdout.trim().split('\n');
    cases.forEach(({ edit, plan, valid }, i) => {
      assert.equal(lines[i].startsWith('OK '), valid, `App: ${edit} ${lines[i]}`);
      assert.equal(matches(plan), valid, `Schema: ${edit} ${ajv.errorsText(matches.errors)}`);
    });
  });
}
