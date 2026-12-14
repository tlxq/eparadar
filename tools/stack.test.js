const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const made = [];
const project = (cwd) =>
  spawnSync('bash', ['-c', '. tools/lib/stack.sh; stack_project'], { cwd, encoding: 'utf8' })
    .stdout;
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const projectId = (config) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-'));
  made.push(dir);
  fs.mkdirSync(path.join(dir, 'tools', 'lib'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'supabase'));
  fs.copyFileSync(
    path.join(root, 'tools', 'lib', 'stack.sh'),
    path.join(dir, 'tools', 'lib', 'stack.sh'),
  );
  fs.writeFileSync(path.join(dir, 'supabase', 'config.toml'), config);
  return project(dir);
};

test('prints only the local project id when a remote also has one', () => {
  const config = [
    'project_id = "local"',
    '',
    '[remotes.production]',
    'project_id = "live"',
    '',
  ].join('\n');
  assert.strictEqual(projectId(config), 'local\n');
});

test('reads the repo config', () => {
  assert.match(project(root), /^[a-z0-9_-]+\n$/);
});

const namesHosted = (text) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-'));
  made.push(dir);
  const file = path.join(dir, 'bundle');
  fs.writeFileSync(file, text);
  return (
    spawnSync('bash', ['-c', `. tools/lib/stack.sh; names_hosted_project "${file}"`], {
      cwd: root,
    }).status === 0
  );
};

test('finds a hosted project address in a bundle', () => {
  assert.strictEqual(namesHosted('url\0https://abcdefghijklmnopqrst.supabase.co\0'), true);
});

test('ignores the library wildcard host and the local stack', () => {
  assert.strictEqual(namesHosted('x\0*.supabase.coalesce\0http://127.0.0.1:54321\0'), false);
});
