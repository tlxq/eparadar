const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const tool = path.join(__dirname, 'pictures-baseline');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const temp = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
};

const repo = () => {
  const dir = temp('pictures-baseline-');
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  const commit = (file) => {
    fs.appendFileSync(path.join(dir, file), 'x\n');
    git('add', '.');
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  return { dir, git, commit };
};

const run = (dir, runs, withPictures, args = [], env = {}) => {
  const bin = temp('pictures-baseline-bin-');
  const list = runs.map(([id, sha]) => `${id} ${sha}`).join('\n');
  fs.writeFileSync(
    path.join(bin, 'gh'),
    `#!/usr/bin/env bash
case "$1" in
  run) printf '%s\\n' "${list}" ;;
  api) case " ${withPictures.join(' ')} " in *" $(basename "$(dirname "$2")") "*) echo 2 ;; *) echo 1 ;; esac ;;
esac
`,
    { mode: 0o755 },
  );
  return spawnSync(tool, args, {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GITHUB_RUN_ID: '', ...env },
  });
};

test('picks the newest green run with pictures in the history of master', () => {
  const { dir, commit } = repo();
  const old = commit('a');
  const newer = commit('b');
  const result = run(
    dir,
    [
      ['30', newer],
      ['20', old],
    ],
    ['30', '20'],
  );
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(result.stdout.trim(), `30 ${newer}`);
});

test('skips a run without both picture sets', () => {
  const { dir, commit } = repo();
  const old = commit('a');
  const newer = commit('b');
  const result = run(
    dir,
    [
      ['30', newer],
      ['20', old],
    ],
    ['20'],
  );
  assert.strictEqual(result.stdout.trim(), `20 ${old}`);
});

test('a branch compares with where it left master, not with later master runs', () => {
  const { dir, git, commit } = repo();
  const base = commit('a');
  git('switch', '-q', '-c', 'feat/x');
  commit('b');
  git('switch', '-q', 'master');
  const later = commit('c');
  git('switch', '-q', 'feat/x');
  const result = run(
    dir,
    [
      ['30', later],
      ['20', base],
    ],
    ['30', '20'],
  );
  assert.strictEqual(result.stdout.trim(), `20 ${base}`);
});

test('against its own branch it picks the earlier run of the same commit', () => {
  const { dir, git, commit } = repo();
  commit('a');
  git('switch', '-q', '-c', 'feat/x');
  const head = commit('b');
  const result = run(
    dir,
    [
      ['31', head],
      ['30', head],
    ],
    ['31', '30'],
    ['feat/x'],
    { GITHUB_RUN_ID: '31' },
  );
  assert.strictEqual(result.stdout.trim(), `30 ${head}`);
});

test('fails when no green run has pictures', () => {
  const { dir, commit } = repo();
  const sha = commit('a');
  const result = run(dir, [['20', sha]], []);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /no green e2e with pictures/);
});

test('fails on a ref that does not exist', () => {
  const { dir, commit } = repo();
  commit('a');
  const result = run(dir, [], [], ['v9.9.9']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /not a branch, tag or commit/);
});
