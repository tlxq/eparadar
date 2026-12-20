const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const flows = fs
  .readdirSync(path.join(root, '.maestro', 'flows'))
  .filter((file) => file.endsWith('.yaml'))
  .map((file) => file.replace(/\.yaml$/, ''))
  .sort();
const listed = fs
  .readFileSync(path.join(root, '.maestro', 'shards'), 'utf8')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split(' '));

test('every flow runs in exactly one shard, and only real flows are listed', () => {
  assert.deepStrictEqual(listed.map(([, flow]) => flow).sort(), flows);
});

test('the shards are the ones the workflow runs', () => {
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'e2e.yml'), 'utf8');
  const matrix = workflow.match(/shard: \[([^\]]*)\]/);
  assert.ok(matrix, 'e2e.yml has no shard matrix');
  const run = matrix[1].split(',').map((n) => n.trim());
  assert.deepStrictEqual([...new Set(listed.map(([shard]) => shard))].sort(), run.sort());
});
