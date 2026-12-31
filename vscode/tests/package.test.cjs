// Checks the files that ship: no external addresses or modules, and a skill that matches the apps.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const extension = path.join(__dirname, '..', 'dist', 'extension');
const skill = path.join(extension, 'skills', 'productivity-apps');
const apps = require(path.join(extension, 'apps.json'));
const files = fs.readdirSync(extension, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name));

test('no file contains an external address', () => {
  // SVG files must name this namespace. Nothing requests it.
  const namespace = 'http://www.w3.org/2000/svg';
  for (const file of files.filter((name) => !name.endsWith('.png'))) {
    const text = fs.readFileSync(file, 'utf8').replaceAll(namespace, '');
    assert.deepEqual(text.match(/(?:https?|wss?|ftp):\/\/[\w[]\S*|\b[\w-]+\.(?:com|org|net|io|cloud|fr|gle)\b/g), null, file);
  }
});

test('code loads only its own files, Node.js and VS Code', () => {
  const manifest = require(path.join(extension, 'package.json'));
  for (const key of ['dependencies', 'extensionDependencies', 'extensionPack']) assert.equal(manifest[key], undefined);
  for (const file of files.filter((name) => /\.c?js$/.test(name))) {
    const modules = [...fs.readFileSync(file, 'utf8').matchAll(/\b(?:require|import)\((.*?)\)/g)].map((match) => match[1]);
    for (const name of modules) assert.match(name, /^'(node:[\w/]+|vscode|\.\/[\w./-]+)'$/, file);
  }
  for (const file of files.filter((name) => name.endsWith('.html'))) {
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, /default-src 'none'/);
    assert.doesNotMatch(html, /<(?:link|iframe|script[^>]+src|img[^>]+src)|@import|\bfetch\(|XMLHttpRequest|WebSocket/);
  }
});

function check(t, ...plans) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'plans-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const names = plans.map(([name, content]) => {
    fs.writeFileSync(path.join(folder, name), typeof content === 'string' ? content : JSON.stringify(content));
    return path.join(folder, name);
  });
  return spawnSync(process.execPath, [path.join(skill, 'scripts', 'validate.cjs'), ...names], { encoding: 'utf8' });
}
const example = (app) =>
  JSON.parse(fs.readFileSync(path.join(skill, 'references', `${app.id}.md`), 'utf8').split('```json')[1].split('```')[0]);

test('the skill describes and checks every app', (t) => {
  const text = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  assert.match(text, new RegExp(`^---\\nname: ${path.basename(skill)}\\ndescription: .{1,1024}\\n---\\n`));
  for (const [, link] of text.matchAll(/\]\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(skill, link)), link);
  for (const app of apps) {
    assert.ok(text.includes(`.${app.file.extension}`), app.name);
    const result = check(t, [`plan.${app.file.extension}`, example(app)], [`empty.${app.file.extension}`, '']);
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
});

test('the skill explains what is wrong', (t) => {
  const [week, roadmap, meeting] = ['week', 'roadmap', 'meeting'].map((id) => example(apps.find((app) => app.id === id)));
  const change = (plan, edit) => {
    const copy = structuredClone(plan);
    edit(copy);
    return copy;
  };
  const cases = [
    ['a.jweek', change(week, (plan) => (plan.blocks[1].start = 550)), /blocks\[1\]\.start must be minutes/],
    ['b.jweek', change(week, (plan) => (plan.blocks[1].id = plan.blocks[0].id)), /blocks\[1\]\.id repeats meeting-mon/],
    ['c.jweek', change(week, (plan) => delete plan.weekly), /weekly must be a string/],
    ['d.jroadmap', change(roadmap, (plan) => (plan.streams[0].goals[1].month = 13)), /streams\[0\]\.goals\[1\]\.month must be an integer from 1 to 12/],
    ['e.jroadmap', change(roadmap, (plan) => (plan.streams[0].goals[1].yearGoalId = 'x')), /march-1 links to x/],
    ['f.jroadmap', change(roadmap, (plan) => (plan.streams[0].goals[1].tags = [])), /goals\[1\] has an unknown field tags/],
    ['g.jweek', '{ "version": 3, }', /JSON/],
    ['h.txt', {}, /Unsupported file type/],
    ['i.jmeeting', change(meeting, (p) => (p.current = 0)), /current must point/],
    ['j.jmeeting', change(meeting, (p) => (p.agenda[1].depth = 2)), /agenda\[1\]\.depth/],
    ['k.jmeeting', change(meeting, (p) => (p.current = -1)), /current must point/],
  ];
  const result = check(t, ...cases);
  assert.equal(result.status, 1);
  const lines = result.stdout.trim().split('\n');
  cases.forEach(([name, , message], i) => {
    assert.ok(lines[i].startsWith('ERROR ') && lines[i].includes(name), lines[i]);
    assert.match(lines[i], message);
  });
});
