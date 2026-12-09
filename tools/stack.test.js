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
