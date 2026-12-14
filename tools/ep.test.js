const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { APP_URL, TESTS, main, plan, usage } = require('./lib/ep.js');

const ep = (...args) =>
  spawnSync(path.join(__dirname, 'ep'), args, { encoding: 'utf8', stdin: 'ignore' });

test('no command opens the menu', () => {
  assert.deepStrictEqual(plan([]), { menu: true });
});

test('commands run the existing tools', () => {
  assert.deepStrictEqual(plan(['start']), { run: ['mise', 'run', 'dev'] });
  assert.deepStrictEqual(plan(['status']), { run: ['tools/stack', 'status'] });
  assert.deepStrictEqual(plan(['stop']), { run: ['tools/stack', 'stop'] });
});

test('phone passes its own arguments on', () => {
  assert.deepStrictEqual(plan(['phone', '--env', 'production']), {
    run: ['mise', 'run', 'phone', '--env', 'production'],
  });
});

test('test without a part opens the test menu, with a part runs it', () => {
  assert.deepStrictEqual(plan(['test']), { menu: 'test' });
  assert.deepStrictEqual(plan(['test', 'all']), { run: ['mise', 'run', 'check'] });
  assert.deepStrictEqual(plan(['test', 'db']), { run: TESTS.db.run });
});

test('qr points at the live web app unless given a URL', () => {
  assert.deepStrictEqual(plan(['qr']), { qr: APP_URL });
  assert.deepStrictEqual(plan(['qr', 'https://example.com']), { qr: 'https://example.com' });
});

test('unknown commands and parts are errors', () => {
  assert.match(plan(['deploy']).error, /unknown command "deploy"/);
  assert.match(plan(['test', 'e2e']).error, /test takes one of: mobile, web, db, tools, all/);
  assert.match(plan(['qr', 'a', 'b']).error, /at most one URL/);
});

test('help lists every command', () => {
  for (const name of ['start', 'phone', 'status', 'qr', 'test', 'stop'])
    assert.match(usage(), new RegExp(`^  ${name} `, 'm'));
});

test('the CLI prints a QR code with the URL under it', () => {
  const out = ep('qr', 'https://example.com');
  assert.strictEqual(out.status, 0);
  assert.match(out.stdout, /█/);
  assert.match(out.stdout, /https:\/\/example\.com\n$/);
});

test('the CLI exits 1 with the usage on a wrong command', () => {
  const out = ep('nope');
  assert.strictEqual(out.status, 1);
  assert.match(out.stderr, /ep: unknown command "nope"/);
  assert.match(out.stderr, /Usage: mise run ep/);
});

test('the menu without a terminal prints the usage instead of waiting', () => {
  const out = ep();
  assert.strictEqual(out.status, 1);
  assert.match(out.stderr, /Usage: mise run ep/);
});

test('main returns 0 for help and 1 for a wrong command', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'error', () => {});
  assert.strictEqual(await main(['help']), 0);
  assert.strictEqual(await main(['nope']), 1);
});
