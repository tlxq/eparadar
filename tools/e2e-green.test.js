const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const tool = path.join(__dirname, 'e2e-green');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const temp = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
};

const repo = () => {
  const dir = temp('e2e-green-');
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  const commit = (file) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.appendFileSync(path.join(dir, file), 'x\n');
    git('add', '.');
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  return { dir, git, commit };
};

const run = (dir, green, args = []) => {
  const bin = temp('e2e-green-bin-');
  fs.writeFileSync(
    path.join(bin, 'gh'),
    `#!/usr/bin/env bash\necho "$*" > ${bin}/args\nprintf '%s\\n' ${green.join(' ')}\n`,
    {
      mode: 0o755,
    },
  );
  const result = spawnSync(tool, args, {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  const argsFile = path.join(bin, 'args');
  return { ...result, ghArgs: fs.existsSync(argsFile) ? fs.readFileSync(argsFile, 'utf8') : '' };
};

test('passes when the green e2e ran on this commit', () => {
  const { dir, commit } = repo();
  const sha = commit('apps/mobile/a.ts');
  assert.strictEqual(run(dir, [sha]).status, 0);
});

test('passes when only docs changed since the green e2e', () => {
  const { dir, commit } = repo();
  const sha = commit('apps/mobile/a.ts');
  commit('docs/a.md');
  assert.strictEqual(run(dir, [sha]).status, 0);
});

test('fails when the app changed since the green e2e', () => {
  const { dir, commit } = repo();
  const sha = commit('apps/mobile/a.ts');
  commit('supabase/migrations/1_a.sql');
  const result = run(dir, [sha]);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /gh workflow run e2e\.yml/);
});

test('fails when no e2e is green', () => {
  const { dir, commit } = repo();
  commit('apps/mobile/a.ts');
  assert.strictEqual(run(dir, []).status, 1);
});

test('fails when the green commit is not in this history', () => {
  const { dir, git, commit } = repo();
  commit('docs/a.md');
  git('switch', '-qc', 'side');
  const side = commit('docs/b.md');
  git('switch', '-q', 'master');
  commit('docs/c.md');
  assert.strictEqual(run(dir, [side]).status, 1);
});

test('fails when the app has changes that are not committed', () => {
  const { dir, commit } = repo();
  const sha = commit('apps/mobile/a.ts');
  fs.appendFileSync(path.join(dir, 'apps/mobile/a.ts'), 'y\n');
  const result = run(dir, [sha]);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /not committed/);
});

test('checks a named commit and ignores the working tree', () => {
  const { dir, commit } = repo();
  const sha = commit('apps/mobile/a.ts');
  fs.appendFileSync(path.join(dir, 'apps/mobile/a.ts'), 'y\n');
  assert.strictEqual(run(dir, [sha], [sha]).status, 0);
});

test('takes a green e2e from a hotfix branch off a build commit', () => {
  const { dir, git, commit } = repo();
  commit('apps/mobile/a.ts');
  git('switch', '-qc', 'release/alpha');
  const fix = commit('apps/mobile/b.ts');
  commit('tools/c');
  const result = run(dir, [fix]);
  assert.strictEqual(result.status, 0);
  assert.doesNotMatch(result.ghArgs, /--branch/);
});
