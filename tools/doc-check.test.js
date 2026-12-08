const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const docCheck = path.join(__dirname, 'doc-check');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const repo = (readme) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-check-'));
  made.push(dir);
  const write = (file, text) => {
    fs.mkdirSync(path.join(dir, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };
  write('mise.toml', '[tasks.check]\n');
  write('package.json', JSON.stringify({ scripts: { lint: 'x' } }));
  write('packages/.keep', '');
  write('apps/mobile/package.json', '{}');
  write('tools/real', '');
  write('README.md', readme);
  execFileSync('git', ['init', '-q'], { cwd: dir });
  return dir;
};

const run = (dir) => spawnSync(docCheck, { cwd: dir, encoding: 'utf8' });

test('passes when every path, link, task and script exists', () => {
  const dir = repo('`tools/real`, [x](tools/real), `mise run check`, `npm run lint`\n');
  assert.strictEqual(run(dir).status, 0);
});

test('names a path that does not exist', () => {
  const out = run(repo('`tools/gone`\n'));
  assert.strictEqual(out.status, 1);
  assert.match(out.stderr, /README\.md:1 path does not exist: tools\/gone/);
});

test('names a link to a missing file', () => {
  assert.match(run(repo('[x](tools/gone)\n')).stderr, /link to a missing file: tools\/gone/);
});

test('names a mise task and an npm script that do not exist', () => {
  const out = run(repo('`mise run nope` and `npm run nada`\n'));
  assert.match(out.stderr, /no mise task: nope/);
  assert.match(out.stderr, /no npm script: nada/);
});

test('needs no test counts in the README', () => {
  assert.strictEqual(run(repo('No numbers here.\n')).status, 0);
});
