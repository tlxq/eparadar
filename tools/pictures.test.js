const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const repo = (failTheme) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-'));
  made.push(dir);
  const scripts = path.join(dir, 'apps', 'mobile', 'scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.copyFileSync(
    path.join(root, 'apps', 'mobile', 'scripts', 'pictures.sh'),
    path.join(scripts, 'pictures.sh'),
  );
  fs.writeFileSync(
    path.join(scripts, 'e2e.sh'),
    [
      'while [ $# -gt 0 ]; do',
      '  case "$1" in',
      '    --pictures) out="$2"; shift ;;',
      '    --theme) theme="$2"; shift ;;',
      '  esac',
      '  shift',
      'done',
      'mkdir -p "$out/flow/takeScreenshot"',
      'printf png >"$out/flow/takeScreenshot/karta.png"',
      'touch "$(dirname "$out")/flows-ran"',
      `[ "$theme" != "${failTheme}" ]`,
      '',
    ].join('\n'),
  );
  fs.writeFileSync(path.join(dir, '.gitignore'), 'data/\n');
  git(dir, 'init', '-q', '-b', 'master');
  git(dir, 'add', '.');
  commit(dir, 'init');
  return dir;
};

const git = (dir, ...args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
const commit = (dir, message) =>
  git(
    dir,
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    message,
  );
const appCommit = (dir, file) => {
  fs.writeFileSync(path.join(dir, 'apps', 'mobile', file), file);
  git(dir, 'add', '.');
  commit(dir, file);
};
const flowsRan = (dir) =>
  fs.existsSync(path.join(dir, 'data', 'eparadar', 'pictures', 'flows-ran'));

const run = (dir) =>
  spawnSync('bash', ['apps/mobile/scripts/pictures.sh'], {
    cwd: dir,
    env: { ...process.env, XDG_DATA_HOME: path.join(dir, 'data') },
    encoding: 'utf8',
  });

const shots = (dir) =>
  fs
    .readdirSync(path.join(dir, 'data', 'eparadar', 'pictures', 'master'))
    .filter((f) => f.endsWith('.png'))
    .sort();

test('a failed flow keeps the pictures of both modes and fails the run', () => {
  const dir = repo('light');
  const result = run(dir);
  assert.strictEqual(result.status, 1);
  assert.deepStrictEqual(shots(dir), ['karta-light.png', 'karta.png']);
});

test('a green run saves the baseline and passes', () => {
  const dir = repo('none');
  const result = run(dir);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.deepStrictEqual(shots(dir), ['karta-light.png', 'karta.png']);
});

test('the baseline remembers the commit it was shot from', () => {
  const dir = repo('none');
  run(dir);
  const saved = fs.readFileSync(
    path.join(dir, 'data', 'eparadar', 'pictures', 'master', 'commit'),
    'utf8',
  );
  assert.strictEqual(saved.trim(), git(dir, 'rev-parse', 'HEAD').stdout.trim());
});

test('a branch off a master with a newer app stops before the flows', () => {
  const dir = repo('none');
  run(dir);
  fs.rmSync(path.join(dir, 'data', 'eparadar', 'pictures', 'flows-ran'));
  appCommit(dir, 'new.ts');
  git(dir, 'switch', '-q', '-c', 'feat/x');
  const result = run(dir);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Run mise run pictures on master first/);
  assert.strictEqual(flowsRan(dir), false);
});

test('a branch off the baseline commit runs the flows', () => {
  const dir = repo('none');
  appCommit(dir, 'old.ts');
  run(dir);
  fs.rmSync(path.join(dir, 'data', 'eparadar', 'pictures', 'flows-ran'));
  commit(dir, 'docs only');
  git(dir, 'switch', '-q', '-c', 'feat/x');
  appCommit(dir, 'mine.ts');
  const result = run(dir);
  assert.doesNotMatch(result.stderr, /master first|Rebase/);
  assert.strictEqual(flowsRan(dir), true);
});

test('a branch behind a newer baseline is told to rebase', () => {
  const dir = repo('none');
  git(dir, 'switch', '-q', '-c', 'feat/x');
  git(dir, 'switch', '-q', 'master');
  appCommit(dir, 'new.ts');
  run(dir);
  git(dir, 'switch', '-q', 'feat/x');
  const result = run(dir);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Rebase the branch onto master/);
});

test('--release on master also saves the release pictures, and a release branch compares with them', () => {
  const dir = repo('none');
  const saved = spawnSync('bash', ['apps/mobile/scripts/pictures.sh', '--release'], {
    cwd: dir,
    env: { ...process.env, XDG_DATA_HOME: path.join(dir, 'data') },
    encoding: 'utf8',
  });
  assert.strictEqual(saved.status, 0, saved.stderr);
  assert.ok(fs.existsSync(path.join(dir, 'data', 'eparadar', 'pictures', 'release', 'karta.png')));
  appCommit(dir, 'new.ts');
  git(dir, 'switch', '-q', '-c', 'release-please--branches--master');
  fs.rmSync(path.join(dir, 'data', 'eparadar', 'pictures', 'flows-ran'));
  const result = spawnSync('bash', ['apps/mobile/scripts/pictures.sh', '--release'], {
    cwd: dir,
    env: { ...process.env, XDG_DATA_HOME: path.join(dir, 'data') },
    encoding: 'utf8',
  });
  assert.doesNotMatch(result.stderr, /master first|Rebase|no release pictures/);
  assert.strictEqual(flowsRan(dir), true);
});
