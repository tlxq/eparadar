const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const lib = path.join(__dirname, 'lib', 'stack.sh');

const made = [];
const children = [];
after(() => {
  children.forEach((c) => c.kill());
  made.forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
});

const tmp = () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'metro-')));
  made.push(dir);
  return dir;
};

const listen = (dir) =>
  new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        '-e',
        "const s=require('net').createServer().listen(0,'127.0.0.1',()=>console.log(s.address().port))",
      ],
      { cwd: dir, stdio: ['ignore', 'pipe', 'inherit'] },
    );
    children.push(child);
    child.stdout.once('data', (d) => resolve(Number(String(d).trim())));
  });

const bash = (code) =>
  spawnSync('bash', ['-c', `set -euo pipefail; source "${lib}"; ${code}`], { encoding: 'utf8' });

test('a Metro that serves this folder is reused', async () => {
  const dir = tmp();
  const port = await listen(dir);
  const r = bash(`metro_serves_dir ${port} "${dir}"`);
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stderr, '');
});

test('a Metro that serves another folder is refused and the folder is named', async () => {
  const there = tmp();
  const here = tmp();
  const port = await listen(there);
  const r = bash(`metro_serves_dir ${port} "${here}"`);
  assert.notStrictEqual(r.status, 0);
  assert.match(r.stderr, new RegExp(`serves ${there}, not ${here}`));
  assert.match(r.stderr, /METRO_PORT/);
});

test('a port nobody listens on gives an empty pid, also under set -e', async () => {
  const port = await listen(tmp());
  children.pop().kill();
  await new Promise((r) => setTimeout(r, 200));
  const r = bash(`echo "[$(port_pid ${port})]"`);
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout.trim(), '[]');
});
