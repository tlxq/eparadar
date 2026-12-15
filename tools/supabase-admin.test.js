const { test } = require('node:test');
const assert = require('node:assert');
const { target, client, allUsers } = require('./lib/supabase-admin');

const fakeFetch = (responses) => {
  const seen = [];
  global.fetch = async (url, init) => {
    seen.push({ url, init });
    const { status = 200, body = '' } = responses.shift();
    return { ok: status < 400, status, text: async () => body };
  };
  return seen;
};

test('sends the key and JSON, and parses the answer', async () => {
  const seen = fakeFetch([{ body: '{"a":1}' }]);
  const call = client({ url: 'http://x', key: 'k' });
  assert.deepStrictEqual(await call('POST', '/rest/v1/t', { b: 2 }), { a: 1 });
  assert.strictEqual(seen[0].url, 'http://x/rest/v1/t');
  assert.strictEqual(seen[0].init.headers.authorization, 'Bearer k');
  assert.strictEqual(seen[0].init.body, '{"b":2}');
});

test('sends bytes as a JPEG', async () => {
  const seen = fakeFetch([{}]);
  await client({ url: 'http://x', key: 'k' })('POST', '/storage', new Uint8Array([1]));
  assert.strictEqual(seen[0].init.headers['content-type'], 'image/jpeg');
});

test('throws on an error status', async () => {
  fakeFetch([{ status: 403, body: 'nope' }]);
  await assert.rejects(client({ url: 'http://x', key: 'k' })('GET', '/r'), /403 nope/);
});

test('pages through all users', async () => {
  const page = Array.from({ length: 1000 }, (_, i) => ({ id: i }));
  fakeFetch([{ body: JSON.stringify({ users: page }) }, { body: '{"users":[{"id":"last"}]}' }]);
  const users = await allUsers(client({ url: 'http://x', key: 'k' }));
  assert.strictEqual(users.length, 1001);
});

test('uses the live target only when both env values are set', () => {
  process.env.SUPABASE_URL = 'https://live';
  process.env.SUPABASE_SECRET_KEY = 's';
  assert.deepStrictEqual(target(), { url: 'https://live', key: 's' });
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
});
