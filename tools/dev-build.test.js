const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const scripts = path.join(__dirname, '..', 'apps', 'mobile', 'scripts');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const app = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-build-'));
  made.push(dir);
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.mkdirSync(path.join(dir, 'bin'));
  fs.copyFileSync(path.join(scripts, 'dev-build.sh'), path.join(dir, 'scripts', 'dev-build.sh'));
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
      '  "shell getprop ro.serialno") echo EMU1 ;;',
      '  "shell pm path com.tlxq.eparadar.dev") [ -f "$APP/installed" ] && echo package:/data/app/base.apk || exit 1 ;;',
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
      '  "expo run:android") touch "$APP/installed"; echo BUILD SUCCESSFUL ;;',
      'esac',
    ].join('\n'),
  );
  const run = (...args) => {
    fs.rmSync(path.join(dir, 'calls'), { force: true });
    const r = spawnSync('bash', [path.join(dir, 'scripts', 'dev-build.sh'), ...args], {
      env: {
        ...process.env,
        APP: dir,
        ANDROID_SERIAL: 'emulator-5554',
        PATH: `${dir}/bin:${process.env.PATH}`,
      },
      encoding: 'utf8',
    });
    assert.strictEqual(r.status, 0, r.stderr);
    const calls = fs.existsSync(path.join(dir, 'calls'))
      ? fs.readFileSync(path.join(dir, 'calls'), 'utf8')
      : '';
    return calls.split('\n').filter((c) => c.startsWith('expo'));
  };
  const fingerprint = (hash) => fs.writeFileSync(path.join(dir, 'fingerprint'), hash);
  return { dir, run, fingerprint };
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

for (const script of ['phone.sh', 'e2e.sh']) {
  test(`${script} builds the dev app through dev-build.sh`, () => {
    assert.match(fs.readFileSync(path.join(scripts, script), 'utf8'), /scripts\/dev-build\.sh/);
  });
}
