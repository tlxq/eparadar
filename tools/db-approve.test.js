const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const { workspace } = require('./test-workspace');

const tool = path.join(__dirname, 'db-approve');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const temp = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
};

const setup = (files, live, functions = []) => {
  const origin = temp('db-approve-origin-');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'master', origin]);
  const dir = temp('db-approve-');
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('remote', 'add', 'origin', origin);
  workspace(dir);
  fs.mkdirSync(path.join(dir, 'supabase/migrations'), { recursive: true });
  files.forEach((name) => {
    fs.writeFileSync(path.join(dir, 'supabase/migrations', name), 'select 1;');
    git('add', '.');
    git('commit', '-qm', name);
  });
  functions.forEach((name) => {
    fs.mkdirSync(path.join(dir, 'supabase/functions', name), { recursive: true });
    fs.writeFileSync(path.join(dir, 'supabase/functions', name, 'index.ts'), '');
    git('add', '.');
    git('commit', '-qm', name);
  });
  git('push', '-q', 'origin', 'master');
  const sha = git('rev-parse', 'HEAD');
  const base = git('rev-list', '--max-parents=0', 'HEAD');

  const bin = temp('db-approve-bin-');
  const stub = (name, body) =>
    fs.writeFileSync(path.join(bin, name), `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
  const listing = JSON.stringify({
    migrations: files.map((name) => {
      const version = name.split('_')[0];
      return {
        local: version,
        remote: live.includes(version) ? version : '',
        time: '2026-12-08 12:00:00',
      };
    }),
  });
  stub('supabase', `printf '%s\\n' '${listing}'`);
  stub(
    'gh',
    [
      'case "$*" in',
      '  "run list"*success*) echo "$BASE_SHA" ;;',
      `  "run list"*) echo "42 ${sha} 2026-12-08T12:00:00Z deploy" ;;`,
      '  "api -X POST"*) echo approved >"$GH_LOG" ;;',
      '  "api "*) echo \'[{"environment":{"name":"production","id":7}}]\' ;;',
      'esac',
    ].join('\n'),
  );
  const log = path.join(bin, 'gh.log');
  const result = spawnSync(tool, [], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GH_LOG: log, BASE_SHA: base },
  });
  return { result, approved: fs.existsSync(log) };
};

test('lists every migration live lacks, not only the last commit', () => {
  const { result, approved } = setup(
    ['20261208100000_a.sql', '20261208110000_b.sql', '20261208120000_c.sql'],
    ['20261208100000'],
  );
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /Migrations live lacks:\n {2}20261208110000_b\.sql\n {2}20261208120000_c\.sql\n/,
  );
  assert.doesNotMatch(result.stdout, /20261208100000_a/);
  assert.ok(approved);
});

test('says so when live has every migration', () => {
  const { result } = setup(['20261208100000_a.sql'], ['20261208100000']);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /Live already has every migration\./);
});

test('lists the Edge Functions the run deploys', () => {
  const { result } = setup(['20261208100000_a.sql'], ['20261208100000'], ['send-push']);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /Edge Functions it deploys:\n {2}send-push\n/);
});

test('names no Edge Function when none changed', () => {
  const { result } = setup(['20261208100000_a.sql', '20261208110000_b.sql'], []);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /Edge Functions/);
});
