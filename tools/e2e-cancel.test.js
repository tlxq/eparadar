const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const stub = (dir, name, lines) =>
  fs.writeFileSync(path.join(dir, 'bin', name), `#!/usr/bin/env bash\n${lines.join('\n')}\n`, {
    mode: 0o755,
  });

const stack = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-cancel-'));
  made.push(dir);
  const scripts = path.join(dir, 'apps', 'mobile', 'scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.mkdirSync(path.join(dir, 'apps', 'mobile', 'src', 'features', 'map'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules', 'expo-router'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'avd', 'eparadar_play.avd'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'bin'));
  fs.mkdirSync(path.join(dir, 'state'));
  fs.writeFileSync(
    path.join(dir, 'apps', 'mobile', 'src', 'features', 'map', 'maplibre-inline.generated.ts'),
    '',
  );
  fs.copyFileSync(
    path.join(root, 'apps', 'mobile', 'scripts', 'e2e.sh'),
    path.join(scripts, 'e2e.sh'),
  );
  fs.mkdirSync(path.join(dir, 'tools', 'lib'), { recursive: true });
  fs.copyFileSync(
    path.join(root, 'tools', 'lib', 'stack.sh'),
    path.join(dir, 'tools', 'lib', 'stack.sh'),
  );
  fs.mkdirSync(path.join(dir, 'supabase'));
  fs.writeFileSync(path.join(dir, 'supabase', 'config.toml'), 'project_id = "test"\n');
  fs.writeFileSync(path.join(scripts, 'dev-build.sh'), 'exit 0\n');
  fs.writeFileSync(path.join(dir, 'tools', 'ensure-env'), '#!/usr/bin/env bash\nexit 0\n', {
    mode: 0o755,
  });
  const long = (name) => `exec -a "$STACK/${name}" sleep 600`;
  stub(dir, 'supabase', [
    '[ "$1" = --workdir ] && shift 2',
    'echo "supabase $*" >>"$STACK/calls"',
    'case "$1" in',
    '  start) touch "$STACK/state/supabase" ;;',
    '  stop) rm -f "$STACK/state/supabase" ;;',
    '  status) echo \'PUBLISHABLE_KEY="key"\' ;;',
    'esac',
  ]);
  stub(dir, 'curl', [
    'url="${*: -1}"',
    'case "$url" in',
    '  *:54321/auth/*) [ -f "$STACK/state/supabase" ] ;;',
    '  *:54324/*) [ -f "$STACK/state/supabase" ] ;;',
    '  *:54321/functions/*) echo 204 ;;',
    '  *:8081/status) [ -f "$STACK/state/metro" ] && echo packager-status:running ;;',
    '  *) exit 7 ;;',
    'esac',
  ]);
  stub(dir, 'emulator', ['touch "$STACK/state/emulator"', long('emulator')]);
  stub(dir, 'adb', [
    'case "$*" in',
    '  devices) echo "List of devices attached"; [ -f "$STACK/state/emulator" ] && printf "emulator-5554\\tdevice\\n" ;;',
    '  *"emu avd name") echo eparadar_play ;;',
    '  *"getprop sys.boot_completed") echo 1 ;;',
    '  *"pm path com.tlxq.eparadar") exit 1 ;;',
    '  *"emu kill") echo "adb $*" >>"$STACK/calls"; rm -f "$STACK/state/emulator"; pkill -f "^$STACK/emulator" ;;',
    'esac',
    'exit 0',
  ]);
  stub(dir, 'docker', [
    '[ -f "$STACK/state/functions" ] && cat "$STACK/state/functions"',
    'exit 0',
  ]);
  stub(dir, 'npx', ['touch "$STACK/state/metro"', long('metro')]);
  stub(dir, 'maestro', ['touch "$STACK/state/maestro"', long('maestro')]);
  return dir;
};

const until = async (check, what) => {
  const deadline = Date.now() + 20000;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

const left = (dir) =>
  spawnSync('pgrep', ['-af', dir], { encoding: 'utf8' })
    .stdout.split('\n')
    .filter((l) => l && !l.includes('pgrep'));

for (const signal of ['SIGINT', 'SIGTERM']) {
  test(`cancelling e2e with ${signal} stops the Supabase, emulator and Metro it started`, async () => {
    const dir = stack();
    const run = spawn('bash', [path.join(dir, 'apps', 'mobile', 'scripts', 'e2e.sh')], {
      env: {
        ...process.env,
        STACK: dir,
        TMPDIR: dir,
        ANDROID_AVD_HOME: path.join(dir, 'avd'),
        PATH: `${dir}/bin:${process.env.PATH}`,
      },
      detached: true,
      stdio: 'ignore',
    });
    const ended = new Promise((r) => run.on('exit', r));
    await until(() => fs.existsSync(path.join(dir, 'state', 'maestro')), 'maestro to start');
    assert.ok(left(dir).length >= 3, 'emulator, Metro and Maestro run');
    process.kill(signal === 'SIGINT' ? -run.pid : run.pid, signal);
    await ended;
    await until(() => left(dir).length === 0, 'nothing left');
    const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8');
    assert.match(calls, /supabase stop/);
    assert.match(calls, /emu kill/);
    assert.ok(!fs.existsSync(path.join(dir, 'state', 'supabase')));
  });
}

test('e2e leaves a Supabase that already ran running', async () => {
  const dir = stack();
  fs.writeFileSync(path.join(dir, 'state', 'supabase'), '');
  const run = spawn('bash', [path.join(dir, 'apps', 'mobile', 'scripts', 'e2e.sh')], {
    env: {
      ...process.env,
      STACK: dir,
      TMPDIR: dir,
      ANDROID_AVD_HOME: path.join(dir, 'avd'),
      PATH: `${dir}/bin:${process.env.PATH}`,
    },
    stdio: 'ignore',
  });
  const ended = new Promise((r) => run.on('exit', r));
  await until(() => fs.existsSync(path.join(dir, 'state', 'maestro')), 'maestro to start');
  process.kill(run.pid, 'SIGTERM');
  await ended;
  await until(() => left(dir).length === 0, 'nothing left');
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'calls'), 'utf8'), /supabase stop/);
  assert.ok(fs.existsSync(path.join(dir, 'state', 'supabase')));
});

const runUntilMaestroThenCancel = async (dir) => {
  const run = spawn('bash', [path.join(dir, 'apps', 'mobile', 'scripts', 'e2e.sh')], {
    env: {
      ...process.env,
      STACK: dir,
      TMPDIR: dir,
      ANDROID_AVD_HOME: path.join(dir, 'avd'),
      PATH: `${dir}/bin:${process.env.PATH}`,
    },
    stdio: 'ignore',
  });
  const ended = new Promise((r) => run.on('exit', r));
  await until(() => fs.existsSync(path.join(dir, 'state', 'maestro')), 'maestro to start');
  process.kill(run.pid, 'SIGTERM');
  await ended;
  await until(() => left(dir).length === 0, 'nothing left');
};

test('e2e restarts a running Supabase that serves the Edge Functions of another checkout', async () => {
  const dir = stack();
  fs.writeFileSync(path.join(dir, 'state', 'supabase'), '');
  fs.writeFileSync(
    path.join(dir, 'state', 'functions'),
    '/home/someone/gone-checkout/supabase/functions\n/root/.cache/deno\n',
  );
  await runUntilMaestroThenCancel(dir);
  const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8');
  assert.match(calls, /supabase stop\nsupabase start/);
  assert.ok(fs.existsSync(path.join(dir, 'state', 'supabase')));
});

test('e2e keeps a running Supabase that serves the Edge Functions of this checkout', async () => {
  const dir = stack();
  fs.writeFileSync(path.join(dir, 'state', 'supabase'), '');
  fs.writeFileSync(path.join(dir, 'state', 'functions'), `${dir}/supabase/functions\n`);
  await runUntilMaestroThenCancel(dir);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'calls'), 'utf8'), /supabase (stop|start)/);
});

test('e2e starts Metro again when it stops between flows', () => {
  const dir = stack();
  stub(dir, 'npx', [
    'echo metro >>"$STACK/calls"',
    'touch "$STACK/state/metro"',
    `exec -a "$STACK/metro" sleep 600`,
  ]);
  stub(dir, 'maestro', ['echo "maestro ${*: -1}" >>"$STACK/calls"', 'rm -f "$STACK/state/metro"']);
  const result = spawnSync(
    'bash',
    [path.join(dir, 'apps', 'mobile', 'scripts', 'e2e.sh'), 'one.yaml', 'two.yaml'],
    {
      env: {
        ...process.env,
        STACK: dir,
        TMPDIR: dir,
        ANDROID_AVD_HOME: path.join(dir, 'avd'),
        PATH: `${dir}/bin:${process.env.PATH}`,
      },
      encoding: 'utf8',
      timeout: 30000,
    },
  );
  assert.strictEqual(result.status, 0, result.stdout + result.stderr);
  const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8');
  assert.match(calls, /metro\nmaestro one\.yaml\n(supabase status.*\n)?metro\nmaestro two\.yaml/);
  assert.deepStrictEqual(left(dir), []);
});

const runFlows = (dir, flows) =>
  spawnSync('bash', [path.join(dir, 'apps', 'mobile', 'scripts', 'e2e.sh'), ...flows], {
    env: {
      ...process.env,
      CI: '',
      STACK: dir,
      TMPDIR: dir,
      ANDROID_AVD_HOME: path.join(dir, 'avd'),
      PATH: `${dir}/bin:${process.env.PATH}`,
    },
    encoding: 'utf8',
    timeout: 60000,
  });

const flakyMaestro = (dir, message) => {
  stub(dir, 'emulator', [
    'echo emulator >>"$STACK/calls"',
    'touch "$STACK/state/emulator"',
    `exec -a "$STACK/emulator" sleep 600`,
  ]);
  stub(dir, 'maestro', [
    'echo "maestro ${*: -1}" >>"$STACK/calls"',
    'if [ "${*: -1}" = one.yaml ] && [ ! -f "$STACK/state/failed" ]; then',
    '  touch "$STACK/state/failed"',
    `  echo '${message}'`,
    '  exit 1',
    'fi',
  ]);
};

test('e2e restarts the emulator it started and retries the flow once when the Maestro driver does not start', () => {
  const dir = stack();
  flakyMaestro(dir, 'Maestro Android driver did not start up in time');
  const result = runFlows(dir, ['one.yaml', 'two.yaml']);
  assert.strictEqual(result.status, 0, result.stdout + result.stderr);
  const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8');
  assert.match(
    calls,
    /emulator\n.*\nmaestro one\.yaml\nadb -s emulator-5554 emu kill\nemulator\nmaestro one\.yaml\nmaestro two\.yaml/,
  );
  assert.match(result.stdout, /0 of 2 flows failed/);
  assert.deepStrictEqual(left(dir), []);
});

test('e2e does not restart the emulator when a flow fails for another reason', () => {
  const dir = stack();
  flakyMaestro(dir, 'Assertion is false: "Hej" is visible');
  const result = runFlows(dir, ['one.yaml', 'two.yaml']);
  assert.strictEqual(result.status, 1, result.stdout + result.stderr);
  const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8');
  assert.strictEqual(calls.match(/^emulator$/gm).length, 1);
  assert.strictEqual(calls.match(/maestro one\.yaml/g).length, 1);
  assert.match(result.stdout, /1 of 2 flows failed/);
});
