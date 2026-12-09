const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tool = path.join(__dirname, 'ota-target');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const withFirebase = { hash: 'abc1234def', sources: [{ filePath: 'google-services.json' }] };

const run = (builds, { fingerprint = withFirebase, installed = true } = {}) => {
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ota-target-bin-'));
  made.push(bin);
  const asked = path.join(bin, 'asked');
  fs.writeFileSync(
    path.join(bin, 'npx'),
    installed
      ? `#!/usr/bin/env bash\n[ "$1" = --no-install ] || exit 9\necho '${JSON.stringify(fingerprint)}'\n`
      : `#!/usr/bin/env bash\nexit 1\n`,
    {
      mode: 0o755,
    },
  );
  fs.writeFileSync(
    path.join(bin, 'eas'),
    `#!/usr/bin/env bash\necho "$*" > '${asked}'\necho '${JSON.stringify(builds)}'\n`,
    { mode: 0o755 },
  );
  const result = spawnSync(tool, ['production'], {
    cwd: __dirname,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  return { ...result, asked: fs.existsSync(asked) ? fs.readFileSync(asked, 'utf8') : '' };
};

test('passes when a build on the channel runs this runtime', () => {
  const result = run([{ id: 'build' }]);
  assert.strictEqual(result.status, 0);
  assert.match(result.asked, /--channel production/);
  assert.match(result.asked, /--runtime-version abc1234def/);
});

test('fails when no build on the channel runs this runtime', () => {
  const result = run([]);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /no phone would take this update/);
});

test('fails when expo-updates is not installed', () => {
  const result = run([{ id: 'build' }], { installed: false });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /not installed/);
  assert.strictEqual(result.asked, '');
});

test('fails when the runtime was computed without google-services.json', () => {
  const result = run([{ id: 'build' }], { fingerprint: { hash: 'abc1234def', sources: [] } });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /google-services.json is missing/);
  assert.strictEqual(result.asked, '');
});
