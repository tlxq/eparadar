const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const script = path.join(__dirname, '..', 'apps', 'mobile', 'scripts', 'emulator.sh');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const start = (display, ...args) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emulator-'));
  made.push(dir);
  fs.mkdirSync(path.join(dir, 'avd', 'eparadar_play.avd'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'adb'),
    '#!/usr/bin/env bash\necho "List of devices attached"\n',
    {
      mode: 0o755,
    },
  );
  fs.writeFileSync(
    path.join(dir, 'emulator'),
    '#!/usr/bin/env bash\necho "FATAL | could not connect to display"\nexit 1\n',
    { mode: 0o755 },
  );
  const begun = Date.now();
  const r = spawnSync(
    'bash',
    ['-c', `source "${script}"; start_emulator "$@"`, 'emulator', ...args],
    {
      env: {
        ...process.env,
        PATH: `${dir}:${process.env.PATH}`,
        ANDROID_AVD_HOME: path.join(dir, 'avd'),
        TMPDIR: dir,
        DISPLAY: display,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      timeout: 30000,
    },
  );
  return { ...r, seconds: (Date.now() - begun) / 1000 };
};

test('an emulator that dies while starting stops the wait at once, with its log', () => {
  const r = start(':0');
  assert.strictEqual(r.status, 1, r.stderr);
  assert.ok(r.seconds < 15, `waited ${r.seconds}s`);
  assert.match(r.stderr, /stopped while starting[\s\S]*could not connect to display/);
});

test('no display and a window: stops before starting the emulator', () => {
  const r = start('');
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /No display/);
});

test('no display with -no-window: starts anyway', () => {
  const r = start('', '-no-window');
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /stopped while starting/);
});
