const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { saveClaudeUsage } = require('../claudeUsageFile');

const tempFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'usage-')), 'rate-limits.json');

test('saveClaudeUsage deja el uso de Claude con la hora de la consulta', () => {
  const file = tempFile();
  const claude = { session: { pct: 2, resets: '4pm' }, weekAll: { pct: 13, resets: 'Nov 8' } };
  assert.equal(saveClaudeUsage(claude, { file, now: Date.UTC(2026, 10, 3, 19, 40) }), true);
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(saved.fetchedAt, '2026-11-03T19:40:00.000Z');
  assert.deepEqual(saved.claude, claude);
  assert.equal(fs.existsSync(`${file}.tmp`), false);
});

test('saveClaudeUsage sin datos no pisa el último archivo', () => {
  const file = tempFile();
  saveClaudeUsage({ weekAll: { pct: 13 } }, { file });
  assert.equal(saveClaudeUsage(null, { file }), false);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).claude.weekAll.pct, 13);
});

test('saveClaudeUsage no rompe si no puede escribir', () => {
  assert.equal(saveClaudeUsage({ weekAll: { pct: 1 } }, { file: path.join(tempFile(), 'no', 'existe.json') }), false);
});
