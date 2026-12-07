const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const scripts = path.join(__dirname, '..', 'apps', 'mobile', 'scripts');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const pick = (devices, ...args) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-device-'));
  made.push(dir);
  const list = ['List of devices attached', ...devices, ''].join('\n');
  fs.writeFileSync(path.join(dir, 'devices'), list);
  fs.writeFileSync(path.join(dir, 'adb'), `#!/usr/bin/env bash\ncat "${dir}/devices"\n`, {
    mode: 0o755,
  });
  return spawnSync('bash', [path.join(scripts, 'pick-device.sh'), ...args], {
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
};

const emulator =
  'emulator-5554          device product:sdk model:sdk_gphone64_x86_64 transport_id:1';
const s23 = '192.168.1.20:41234     device product:dm1q model:SM_S911B transport_id:2';
const pixel = 'ABC123                 device product:husky model:Pixel_8_Pro transport_id:3';

test('a phone and the emulator: the phone, without asking', () => {
  const r = pick([emulator, s23]);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(r.stdout, '192.168.1.20:41234 SM_S911B\n');
  assert.match(r.stderr, /Skipping the emulator/);
});

test('only the emulator: the emulator', () => {
  const r = pick([emulator]);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(r.stdout, 'emulator-5554 sdk_gphone64_x86_64\n');
});

test('--device picks the emulator over a phone', () => {
  const r = pick([emulator, s23], 'sdk_gphone');
  assert.strictEqual(r.stdout, 'emulator-5554 sdk_gphone64_x86_64\n');
});

test('two phones without a terminal: stops and names them', () => {
  const r = pick([emulator, s23, pixel]);
  assert.strictEqual(r.status, 1);
  assert.strictEqual(r.stdout, '');
  assert.match(r.stderr, /SM_S911B[\s\S]*Pixel_8_Pro[\s\S]*--device/);
});

test('nothing connected: prints nothing', () => {
  const r = pick([]);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(r.stdout, '');
});
