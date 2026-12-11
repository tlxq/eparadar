const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { tempRepo, withGitEnv } = require('./lib/temp-repo');

const tool = path.join(__dirname, 'migration-order');

const repo = () => {
  const { dir, git } = tempRepo('migration-order-');
  const add = (name) => {
    fs.mkdirSync(path.join(dir, 'supabase/migrations'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'supabase/migrations', name), 'select 1;');
    git('add', '.');
    git('commit', '-qm', name);
  };
  return { dir, git, add };
};

const run = (dir) => spawnSync(tool, ['master'], { cwd: dir, encoding: 'utf8', env: withGitEnv() });

test('passes a new migration newer than the base', () => {
  const { dir, git, add } = repo();
  add('20261208120000_a.sql');
  git('checkout', '-qb', 'feat');
  add('20261208130000_b.sql');
  assert.strictEqual(run(dir).status, 0);
});

test('fails a new migration older than the newest on the base', () => {
  const { dir, git, add } = repo();
  add('20261208100000_a.sql');
  git('checkout', '-qb', 'feat');
  git('checkout', '-q', 'master');
  add('20261208120000_b.sql');
  git('checkout', '-q', 'feat');
  add('20261208110000_c.sql');
  git('merge', '-q', 'master', '-m', 'merge');
  const result = run(dir);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /20261208110000_c\.sql is not newer than 20261208120000/);
});

test('skips when the base ref is missing', () => {
  const { dir, add } = repo();
  add('20261208100000_a.sql');
  const result = spawnSync(tool, ['nope'], { cwd: dir, encoding: 'utf8', env: withGitEnv() });
  assert.strictEqual(result.status, 0);
});
