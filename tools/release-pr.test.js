const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const tool = path.join(__dirname, 'release-pr');
const branch = 'release-please--branches--master--components--eparadar';

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const temp = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
};

const setup = ({ releaseBranch, signedTip = false }) => {
  const keys = temp('release-pr-key-');
  const key = path.join(keys, 'id');
  execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', key]);

  const origin = temp('release-pr-origin-');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'master', origin]);
  const dir = temp('release-pr-');
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'gpg.format', 'ssh');
  git('config', 'user.signingkey', key);
  git('config', 'commit.gpgsign', 'false');
  git('remote', 'add', 'origin', origin);
  fs.writeFileSync(path.join(dir, 'package.json'), '{"version":"0.1.0"}\n');
  git('add', '.');
  git('commit', '-qm', 'feat: first');
  git('push', '-q', 'origin', 'master');

  let tip;
  if (releaseBranch) {
    git('switch', '-q', '-c', branch);
    fs.writeFileSync(path.join(dir, 'package.json'), '{"version":"0.2.0"}\n');
    git('add', '.');
    git(
      'commit',
      '-q',
      ...(signedTip ? ['-S'] : []),
      '--author',
      'Release Bot <bot@example.com>',
      '-m',
      'chore: release 0.2.0',
    );
    tip = git('rev-parse', 'HEAD');
    git('push', '-q', 'origin', branch);
    git('switch', '-q', 'master');
    git('branch', '-q', '-D', branch);
  }

  const bin = temp('release-pr-bin-');
  const stub = (name, body) =>
    fs.writeFileSync(path.join(bin, name), `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
  stub('release-please', `echo "$1" >>"${bin}/steps"`);
  stub('gh', 'echo token');

  const result = spawnSync(tool, [], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GIT_CONFIG_GLOBAL: '/dev/null' },
  });
  const remote = (...args) => execFileSync('git', args, { cwd: origin, encoding: 'utf8' }).trim();
  const steps = fs.readFileSync(path.join(bin, 'steps'), 'utf8').trim().split('\n');
  return { result, remote, tip, steps };
};

test('signs an unsigned release commit and keeps its author, message and files', () => {
  const { result, remote, tip, steps } = setup({ releaseBranch: true });
  assert.strictEqual(result.status, 0, result.stderr);
  assert.deepStrictEqual(steps, ['github-release', 'release-pr']);
  const now = remote('rev-parse', branch);
  assert.notStrictEqual(now, tip);
  assert.match(remote('cat-file', 'commit', now), /^gpgsig /m);
  assert.strictEqual(
    remote('log', '-1', '--format=%an <%ae>|%s', now),
    'Release Bot <bot@example.com>|chore: release 0.2.0',
  );
  assert.strictEqual(remote('rev-parse', `${now}^{tree}`), remote('rev-parse', `${tip}^{tree}`));
  assert.strictEqual(remote('rev-parse', `${now}^`), remote('rev-parse', 'master'));
  assert.match(result.stdout, /signed the release commit/);
});

test('leaves a signed release commit alone', () => {
  const { result, remote, tip } = setup({ releaseBranch: true, signedTip: true });
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(remote('rev-parse', branch), tip);
  assert.match(result.stdout, /already signed/);
});

test('does nothing when no release PR is open', () => {
  const { result } = setup({ releaseBranch: false });
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /no release PR is open/);
});
