const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const projectId = (config) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'project-id-'));
  made.push(dir);
  spawnSync('git', ['init', '-q'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'tools'));
  fs.mkdirSync(path.join(dir, 'supabase'));
  fs.copyFileSync(path.join(root, 'tools', 'project-id'), path.join(dir, 'tools', 'project-id'));
  fs.writeFileSync(path.join(dir, 'supabase', 'config.toml'), config);
  return spawnSync('bash', ['tools/project-id'], { cwd: dir, encoding: 'utf8' }).stdout;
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
  const out = spawnSync('bash', ['tools/project-id'], { cwd: root, encoding: 'utf8' }).stdout;
  assert.match(out, /^[a-z0-9_-]+\n$/);
});
