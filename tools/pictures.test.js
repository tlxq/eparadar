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
      `[ "$theme" != "${failTheme}" ]`,
      '',
    ].join('\n'),
  );
  const git = (...args) => spawnSync('git', args, { cwd: dir });
  git('init', '-q', '-b', 'master');
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    'init',
  );
  return dir;
};

const run = (dir) =>
  spawnSync('bash', ['apps/mobile/scripts/pictures.sh'], {
    cwd: dir,
    env: { ...process.env, XDG_DATA_HOME: path.join(dir, 'data') },
    encoding: 'utf8',
  });

const shots = (dir) =>
  fs.readdirSync(path.join(dir, 'data', 'eparadar', 'pictures', 'master')).sort();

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
