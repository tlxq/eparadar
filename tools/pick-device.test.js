const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const scripts = path.join(__dirname, '..', 'apps', 'mobile', 'scripts');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const pick = (devices, args = [], env = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-device-'));
  made.push(dir);
  const list = ['List of devices attached', ...devices, ''].join('\n');
  fs.writeFileSync(path.join(dir, 'devices'), list);
  const adb = [
    '#!/usr/bin/env bash',
    `[ "$1" = devices ] && exec cat "${dir}/devices"`,
    'case "$2" in 192.168.1.30:*|adb-R5CW-*) echo R5CW ;; *) echo "$2" ;; esac',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(dir, 'adb'), adb, { mode: 0o755 });
  return spawnSync('bash', [path.join(scripts, 'pick-device.sh'), ...args], {
    env: { ...process.env, ANDROID_SERIAL: '', ...env, PATH: `${dir}:${process.env.PATH}` },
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
  const r = pick([emulator, s23], ['sdk_gphone']);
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

const usb = 'R5CW                   device usb:1-1 product:dm3q model:SM_S918B transport_id:4';
const wifi = '192.168.1.30:40315     device product:dm3q model:SM_S918B transport_id:5';

test('one phone on USB and Wi-Fi: listed once, over USB', () => {
  const r = pick([wifi, usb]);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(r.stdout, 'R5CW SM_S918B\n');
});

test('ANDROID_SERIAL picks that connection without asking', () => {
  const r = pick([s23, pixel], [], { ANDROID_SERIAL: 'ABC123' });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(r.stdout, 'ABC123 Pixel_8_Pro\n');
});

test('ANDROID_SERIAL that is not connected: stops and says so', () => {
  const r = pick([s23], [], { ANDROID_SERIAL: 'GONE' });
  assert.strictEqual(r.status, 1);
  assert.strictEqual(r.stdout, '');
  assert.match(r.stderr, /GONE/);
});

test('--device wins over ANDROID_SERIAL', () => {
  const r = pick([s23, pixel], ['Pixel'], { ANDROID_SERIAL: '192.168.1.20:41234' });
  assert.strictEqual(r.stdout, 'ABC123 Pixel_8_Pro\n');
});
