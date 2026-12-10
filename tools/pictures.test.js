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
const store = (dir, ...parts) => path.join(dir, 'data', 'eparadar', 'pictures', ...parts);

const run = (dir, args = []) =>
  spawnSync('bash', ['apps/mobile/scripts/pictures.sh', ...args], {
    cwd: dir,
    env: { ...process.env, XDG_DATA_HOME: path.join(dir, 'data') },
    encoding: 'utf8',
  });

const shots = (folder) =>
  fs
    .readdirSync(folder)
    .filter((f) => f.endsWith('.png'))
    .sort();

const hasMagick = ['magick', 'convert'].some(
  (bin) => spawnSync('sh', ['-c', `command -v ${bin}`]).status === 0,
);

const im = (...args) =>
  spawnSync('sh', [
    '-c',
    'command -v magick >/dev/null && exec magick "$@" || exec convert "$@"',
    'im',
    ...args,
  ]);

test('a failed flow keeps the pictures of both modes and fails the run', () => {
  const dir = repo('light');
  const result = run(dir);
  assert.strictEqual(result.status, 1);
  assert.deepStrictEqual(shots(store(dir, 'master')), ['karta-light.png', 'karta.png']);
});

test('a green run saves the pictures and the commit in the branch folder', () => {
  const dir = repo('none');
  const result = run(dir);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.deepStrictEqual(shots(store(dir, 'master')), ['karta-light.png', 'karta.png']);
  const saved = fs.readFileSync(store(dir, 'master', 'commit'), 'utf8');
  assert.strictEqual(saved.trim(), git(dir, 'rev-parse', 'HEAD').stdout.trim());
});

test('--theme runs one mode into --out, as the e2e workflow does', () => {
  const dir = repo('none');
  const out = path.join(dir, 'data', 'out');
  const result = run(dir, ['--out', out, '--theme', 'light']);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.deepStrictEqual(shots(out), ['karta-light.png']);
});

test('pictures of a deleted branch are removed', () => {
  const dir = repo('none');
  git(dir, 'switch', '-q', '-c', 'feat/old');
  run(dir);
  git(dir, 'switch', '-q', 'master');
  git(dir, 'branch', '-q', '-D', 'feat/old');
  run(dir);
  assert.strictEqual(fs.existsSync(store(dir, 'feat-old')), false);
  assert.strictEqual(fs.existsSync(store(dir, 'master')), true);
});

test('--compare counts changed, new and missing screens', { skip: !hasMagick }, () => {
  const dir = repo('none');
  const before = path.join(dir, 'data', 'before');
  const after = path.join(dir, 'data', 'after');
  fs.mkdirSync(before, { recursive: true });
  fs.mkdirSync(after, { recursive: true });
  im('-size', '40x80', 'xc:black', path.join(before, 'karta.png'));
  im('-size', '40x80', 'xc:black', path.join(after, 'karta.png'));
  im('-size', '40x80', 'xc:black', path.join(before, 'chatt.png'));
  im('-size', '40x80', 'xc:white', path.join(after, 'chatt.png'));
  im('-size', '40x80', 'xc:black', path.join(after, 'ny.png'));
  im('-size', '40x80', 'xc:black', path.join(before, 'borta.png'));
  const result = run(dir, ['--compare', before, after, '--before-label', 'master abc']);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /3 of 3 screens differ from master abc/);
  assert.match(result.stdout, /Differ: chatt (ny|borta)/);
  const page = fs.readFileSync(path.join(after, 'index.html'), 'utf8');
  assert.match(page, /karta <span>Same/);
  assert.match(page, /borta <span>Missing/);
});

test('--compare against an empty folder shows every screen as new', { skip: !hasMagick }, () => {
  const dir = repo('none');
  const before = path.join(dir, 'data', 'before');
  const after = path.join(dir, 'data', 'after');
  fs.mkdirSync(before, { recursive: true });
  fs.mkdirSync(after, { recursive: true });
  im('-size', '40x80', 'xc:black', path.join(after, 'karta.png'));
  const result = run(dir, ['--compare', before, after]);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 of 1 screens differ/);
  assert.doesNotMatch(fs.readFileSync(path.join(after, 'index.html'), 'utf8'), /Missing/);
});
