const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const { workspace, write } = require('./test-workspace');

const tool = path.join(__dirname, 'deploy-changes');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const temp = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
};

const repo = () => {
  const dir = temp('deploy-changes-');
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  workspace(dir);
  git('add', '.');
  git('commit', '-qm', 'start');
  const commit = (file) => {
    write(dir, file, 'x\n');
    git('add', '.');
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  return { dir, git, commit };
};

const run = (dir, base, head) => {
  const bin = temp('deploy-changes-bin-');
  fs.writeFileSync(path.join(bin, 'gh'), `#!/usr/bin/env bash\necho ${base}\n`, { mode: 0o755 });
  const result = spawnSync(tool, [head], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  assert.strictEqual(result.status, 0, result.stderr);
  return Object.fromEntries(
    result.stdout
      .trim()
      .split('\n')
      .map((line) => line.split(/=(.*)/s).slice(0, 2)),
  );
};

test('the website deploys when its own files changed', () => {
  const { dir, git, commit } = repo();
  const base = git('rev-parse', 'HEAD');
  assert.strictEqual(run(dir, base, commit('apps/web/src/index.astro')).website, 'yes');
});

test('the website deploys when a package it uses changed', () => {
  const { dir, git, commit } = repo();
  const base = git('rev-parse', 'HEAD');
  assert.strictEqual(run(dir, base, commit('packages/theme/tokens.ts')).website, 'yes');
});

test('the website stays when only the app and the database changed', () => {
  const { dir, git, commit } = repo();
  const base = git('rev-parse', 'HEAD');
  commit('apps/mobile/src/app.tsx');
  const changes = run(dir, base, commit('supabase/migrations/20261201000000_a.sql'));
  assert.strictEqual(changes.website, '');
  assert.strictEqual(changes.app, 'yes');
  assert.strictEqual(changes.migrations, 'supabase/migrations/20261201000000_a.sql');
});

test('a website change since the last good deploy still counts after later app-only commits', () => {
  const { dir, git, commit } = repo();
  const base = git('rev-parse', 'HEAD');
  commit('apps/web/src/index.astro');
  assert.strictEqual(run(dir, base, commit('apps/mobile/src/app.tsx')).website, 'yes');
});

test('the web app stays when only the website changed', () => {
  const { dir, git, commit } = repo();
  const base = git('rev-parse', 'HEAD');
  const changes = run(dir, base, commit('apps/web/src/index.astro'));
  assert.strictEqual(changes.website, 'yes');
  assert.strictEqual(changes.app, '');
});

const fn = (dir, name, source) => write(dir, `supabase/functions/${name}/index.ts`, source);

const withFunctions = () => {
  const r = repo();
  fn(r.dir, 'mail', "import { sendMail } from '../_shared/resend.ts';\n");
  fn(r.dir, 'push', 'import "@supabase/functions-js/edge-runtime.d.ts";\n');
  fn(r.dir, 'waitlist', "import { CONTACT_EMAIL } from '../../../packages/legal/src/types.ts';\n");
  write(r.dir, 'supabase/functions/_shared/resend.ts', "import { x } from './http.ts';\n");
  write(r.dir, 'supabase/functions/_shared/http.ts', 'export const x = 1;\n');
  write(r.dir, 'packages/legal/src/types.ts', 'export const CONTACT_EMAIL = "a";\n');
  r.git('add', '.');
  r.git('commit', '-qm', 'functions');
  return r;
};

test('a function deploys when its own folder changed', () => {
  const { dir, git, commit } = withFunctions();
  const base = git('rev-parse', 'HEAD');
  assert.strictEqual(run(dir, base, commit('supabase/functions/push/deno.json')).functions, 'push');
});

test('a shared file deploys every function that imports it, also through another shared file', () => {
  const { dir, git, commit } = withFunctions();
  const base = git('rev-parse', 'HEAD');
  assert.strictEqual(
    run(dir, base, commit('supabase/functions/_shared/http.ts')).functions,
    'mail',
  );
});

test('a package file a function imports deploys that function', () => {
  const { dir, git, commit } = withFunctions();
  const base = git('rev-parse', 'HEAD');
  assert.strictEqual(run(dir, base, commit('packages/legal/src/types.ts')).functions, 'waitlist');
});

test('a deleted function is not deployed', () => {
  const { dir, git } = withFunctions();
  const base = git('rev-parse', 'HEAD');
  git('rm', '-rq', 'supabase/functions/push');
  git('commit', '-qm', 'drop push');
  assert.strictEqual(run(dir, base, git('rev-parse', 'HEAD')).functions, '');
});
