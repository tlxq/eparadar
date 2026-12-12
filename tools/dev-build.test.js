const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const scripts = path.join(__dirname, '..', 'apps', 'mobile', 'scripts');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const device = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-build-device-'));
  made.push(dir);
  return dir;
};

const app = (phone = device(), saved = '') => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-build-'));
  made.push(dir);
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.mkdirSync(path.join(dir, 'bin'));
  for (const f of ['dev-build.sh', 'fingerprint.sh']) {
    fs.copyFileSync(path.join(scripts, f), path.join(dir, 'scripts', f));
  }
  fs.writeFileSync(path.join(dir, 'app.json'), '{}');
  fs.writeFileSync(path.join(dir, 'assets', 'icon.png'), 'x');
  const stub = (name, body) => {
    fs.writeFileSync(path.join(dir, 'bin', name), `#!/usr/bin/env bash\n${body}\n`, {
      mode: 0o755,
    });
  };
  stub(
    'adb',
    [
      'case "$*" in',
      '  "shell pm path com.tlxq.eparadar.dev") [ -f "$DEVICE/updated" ] && echo package:/data/app/base.apk || exit 1 ;;',
      '  "shell dumpsys package com.tlxq.eparadar.dev") [ -f "$DEVICE/updated" ] && echo "    lastUpdateTime=$(cat "$DEVICE/updated")" ;;',
      '  "shell cat /data/local/tmp/eparadar-dev-stamp 2>/dev/null") cat "$DEVICE/stamp" 2>/dev/null ;;',
      '  "shell cat > /data/local/tmp/eparadar-dev-stamp") cat >"$DEVICE/stamp" ;;',
      '  "install -r -d "*) echo "$4" >"$APP/installed"; date +%s%N >"$DEVICE/updated" ;;',
      'esac',
    ].join('\n'),
  );
  stub(
    'npx',
    [
      'echo "$*" >>"$APP/calls"',
      'case "$1 $2" in',
      '  "@expo/fingerprint .") printf \'{"hash":"%s"}\' "$(cat "$APP/fingerprint")" ;;',
      '  "expo prebuild") mkdir -p android ;;',
      '  "expo run:android") [ -f "$APP/fail" ] && exit 1; date +%s%N >"$DEVICE/updated"; mkdir -p android/app/build/outputs/apk/debug; cat "$APP/fingerprint" >android/app/build/outputs/apk/debug/app-debug.apk; echo BUILD SUCCESSFUL ;;',
      'esac',
    ].join('\n'),
  );
  const run = (...args) => {
    fs.rmSync(path.join(dir, 'calls'), { force: true });
    const r = spawnSync('bash', [path.join(dir, 'scripts', 'dev-build.sh'), ...args], {
      env: {
        ...process.env,
        APP: dir,
        DEVICE: phone,
        ANDROID_SERIAL: 'emulator-5554',
        DEV_BUILD_APK_DIR: saved,
        PATH: `${dir}/bin:${process.env.PATH}`,
      },
      encoding: 'utf8',
    });
    assert.strictEqual(r.status, fs.existsSync(path.join(dir, 'fail')) ? 1 : 0, r.stderr);
    const calls = fs.existsSync(path.join(dir, 'calls'))
      ? fs.readFileSync(path.join(dir, 'calls'), 'utf8')
      : '';
    return calls.split('\n').filter((c) => c.startsWith('expo'));
  };
  const fingerprint = (hash) => fs.writeFileSync(path.join(dir, 'fingerprint'), hash);
  const installed = () =>
    fs.existsSync(path.join(dir, 'installed'))
      ? fs.readFileSync(path.join(dir, 'installed'), 'utf8').trim()
      : '';
  return { dir, run, fingerprint, phone, installed };
};

test('a device without the dev app gets android generated and the app built', () => {
  const a = app();
  a.fingerprint('one');
  assert.deepStrictEqual(a.run('eparadar_play'), [
    'expo prebuild --platform android --no-install --clean',
    'expo run:android --no-bundler --device eparadar_play',
  ]);
});

test('the same fingerprint on the same device builds nothing', () => {
  const a = app();
  a.fingerprint('one');
  a.run('eparadar_play');
  assert.deepStrictEqual(a.run('eparadar_play'), []);
});

test('a new fingerprint rebuilds the app without a new android folder', () => {
  const a = app();
  a.fingerprint('one');
  a.run('eparadar_play');
  a.fingerprint('two');
  assert.deepStrictEqual(a.run('eparadar_play'), [
    'expo run:android --no-bundler --device eparadar_play',
  ]);
});

test('an app another checkout installed is rebuilt', () => {
  const a = app();
  const b = app(a.phone);
  a.fingerprint('one');
  b.fingerprint('two');
  a.run('eparadar_play');
  b.run('eparadar_play');
  assert.deepStrictEqual(a.run('eparadar_play'), [
    'expo run:android --no-bundler --device eparadar_play',
  ]);
});

test('an app installed outside dev-build is rebuilt', () => {
  const a = app();
  a.fingerprint('one');
  a.run('eparadar_play');
  fs.writeFileSync(path.join(a.phone, 'updated'), 'other');
  assert.deepStrictEqual(a.run('eparadar_play'), [
    'expo run:android --no-bundler --device eparadar_play',
  ]);
});

test('a failed build saves no stamp, so the next run builds again', () => {
  const a = app();
  a.fingerprint('one');
  a.run('eparadar_play');
  a.fingerprint('two');
  fs.writeFileSync(path.join(a.dir, 'fail'), '');
  a.run('eparadar_play');
  fs.rmSync(path.join(a.dir, 'fail'));
  assert.deepStrictEqual(a.run('eparadar_play'), [
    'expo run:android --no-bundler --device eparadar_play',
  ]);
});

test('--build rebuilds even with the same fingerprint', () => {
  const a = app();
  a.fingerprint('one');
  a.run('eparadar_play');
  assert.deepStrictEqual(a.run('eparadar_play', '--build'), [
    'expo run:android --no-bundler --device eparadar_play',
  ]);
});

test('--log takes the build output and leaves the status lines', () => {
  const a = app();
  a.fingerprint('one');
  const log = path.join(a.dir, 'build.log');
  a.run('eparadar_play', '--log', log);
  assert.match(fs.readFileSync(log, 'utf8'), /BUILD SUCCESSFUL/);
});

test('a saved app for the fingerprint is installed without a build', () => {
  const saved = device();
  fs.writeFileSync(path.join(saved, 'one.apk'), 'one');
  const a = app(device(), saved);
  a.fingerprint('one');
  assert.deepStrictEqual(a.run('eparadar_play'), []);
  assert.strictEqual(a.installed(), path.join(saved, 'one.apk'));
  assert.deepStrictEqual(a.run('eparadar_play'), []);
});

test('a build saves the app under its fingerprint', () => {
  const saved = device();
  const a = app(device(), saved);
  a.fingerprint('one');
  a.run('eparadar_play');
  assert.strictEqual(fs.readFileSync(path.join(saved, 'one.apk'), 'utf8'), 'one');
});

test('a saved app for another fingerprint is not used', () => {
  const saved = device();
  fs.writeFileSync(path.join(saved, 'old.apk'), 'old');
  const a = app(device(), saved);
  a.fingerprint('one');
  assert.deepStrictEqual(a.run('eparadar_play'), [
    'expo prebuild --platform android --no-install --clean',
    'expo run:android --no-bundler --device eparadar_play',
  ]);
  assert.strictEqual(a.installed(), '');
});

test('--build builds even with a saved app', () => {
  const saved = device();
  fs.writeFileSync(path.join(saved, 'one.apk'), 'one');
  const a = app(device(), saved);
  a.fingerprint('one');
  assert.deepStrictEqual(
    a.run('eparadar_play', '--build').at(-1),
    'expo run:android --no-bundler --device eparadar_play',
  );
  assert.strictEqual(a.installed(), '');
});

for (const script of ['phone.sh', 'e2e.sh']) {
  test(`${script} builds the dev app through dev-build.sh`, () => {
    assert.match(fs.readFileSync(path.join(scripts, script), 'utf8'), /scripts\/dev-build\.sh/);
  });
}
