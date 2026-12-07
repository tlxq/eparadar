const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const docCheck = path.join(__dirname, 'doc-check');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const repo = (tests) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-check-'));
  made.push(dir);
  const write = (file, text) => {
    fs.mkdirSync(path.join(dir, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };
  write('mise.toml', '');
  write('packages/.keep', '');
  write('apps/mobile/package.json', '{}');
  write('supabase/tests/database/a.sql', 'select plan(1);');
  write('.maestro/flows/a.yaml', '');
  write('README.md', '1 pgTAP tests, 1 Maestro flows, 2 Jest tests\n');
  for (const file of tests) write(file, '');
  execFileSync('git', ['init', '-q'], { cwd: dir });
  return { dir, write };
};

const jestRun = (dir, files, total) =>
  JSON.stringify({
    numTotalTests: total,
    testResults: files.map((f) => ({ name: path.join(dir, f) })),
  });

const run = (dir) => spawnSync(docCheck, { cwd: dir, encoding: 'utf8' });

const a = 'apps/mobile/src/__tests__/a.test.ts';
const b = 'apps/mobile/src/__tests__/b.test.ts';

test('passes when the Jest run covers every test file', () => {
  const { dir, write } = repo([a, b]);
  write('apps/mobile/.cache/jest.json', jestRun(dir, [a, b], 2));
  assert.strictEqual(run(dir).status, 0);
});

test('calls the Jest result stale when a test file is not in it', () => {
  const { dir, write } = repo([a, b]);
  write('apps/mobile/.cache/jest.json', jestRun(dir, [a], 2));
  const out = run(dir);
  assert.strictEqual(out.status, 1);
  assert.match(
    out.stderr,
    /jest\.json is stale \(apps\/mobile\/src\/__tests__\/b\.test\.ts not in it\)/,
  );
  assert.doesNotMatch(out.stderr, /README\.md says/);
});

test('calls the Jest result stale when a test file changed after the run', () => {
  const { dir, write } = repo([a, b]);
  write('apps/mobile/.cache/jest.json', jestRun(dir, [a, b], 2));
  const later = new Date(Date.now() + 60_000);
  fs.utimesSync(path.join(dir, b), later, later);
  assert.match(run(dir).stderr, /b\.test\.ts changed since/);
});

test('still names a wrong count when the run is fresh', () => {
  const { dir, write } = repo([a, b]);
  write('apps/mobile/.cache/jest.json', jestRun(dir, [a, b], 3));
  assert.match(run(dir).stderr, /README\.md says 2 Jest tests, there are 3/);
});
