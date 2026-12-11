const { after } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const gitEnv = {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const withGitEnv = (extra = {}) => ({ ...process.env, ...gitEnv, ...extra });

const tempDir = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
};

const git = (dir, ...args) =>
  execFileSync('git', args, { cwd: dir, encoding: 'utf8', env: withGitEnv() }).trim();

const tempRepo = (prefix, { bare = false } = {}) => {
  const dir = tempDir(prefix);
  git(dir, 'init', '-q', '-b', 'master', ...(bare ? ['--bare'] : []));
  return { dir, git: (...args) => git(dir, ...args) };
};

module.exports = { tempDir, tempRepo, git, withGitEnv };
