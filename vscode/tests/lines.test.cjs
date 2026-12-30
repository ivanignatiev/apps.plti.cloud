const assert = require('node:assert/strict');
const test = require('node:test');
const { changedLines } = require('../src/lines.js');

function apply(before, after) {
  const change = changedLines(before, after);
  if (!change) return before;
  const lines = before.split(/\r?\n/);
  lines.splice(change.start, change.end - change.start + 1, change.text);
  return lines.join('\n');
}

test('edits turn one text into the other', () => {
  const samples = ['', 'a', 'a\nb', 'b\na', 'a\nb\nc', 'a\nc', 'a\na\na', 'a\na', '\n', 'a\n', 'x\ny\nz\n', '{\n  "a": 1\n}\n'];
  for (const before of samples) for (const after of samples) assert.equal(apply(before, after), after);
});

test('edits cover only the changed lines', () => {
  assert.deepEqual(changedLines('a\nb\nc\nd', 'a\nB\nc\nd'), { start: 1, end: 1, text: 'B' });
  assert.equal(changedLines('a\r\nb', 'a\nb'), null);
});
