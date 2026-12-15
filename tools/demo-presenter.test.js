const { test } = require('node:test');
const assert = require('node:assert');
const { isDemoEmail } = require('./demo-cleanup');
const { PEOPLE, MESSAGES, UNREAD, parseNear, parseMeetupAt, plan } = require('./demo-presenter');

test('every account is removed by demo-cleanup', () => {
  for (const p of PEOPLE) assert.ok(isDemoEmail(p.email), p.email);
});

test('usernames follow the app rules', () => {
  for (const p of PEOPLE) assert.match(p.username, /^[a-z0-9._]{3,20}$/);
});

test('near defaults to the neutral seed place and rejects junk', () => {
  assert.deepStrictEqual(parseNear([]), [59.3109, 18.0581]);
  assert.deepStrictEqual(parseNear(['--near', '59.5,17.9']), [59.5, 17.9]);
  assert.throws(() => parseNear(['--near', 'here']));
});

test('times are relative to now', () => {
  const now = new Date('2026-12-17T08:00:00Z');
  const content = plan(now, [59, 18]);
  for (const m of content.messages) assert.ok(new Date(m.created_at) < now);
  assert.ok(new Date(content.meetup.starts_at) > now);
  for (const l of content.locations) assert.strictEqual(l.updated_at, now.toISOString());
  const unread = content.messages.filter((m) => m.created_at > content.presenterReadAt);
  assert.strictEqual(unread.length, UNREAD);
  assert.strictEqual(content.messages.length, MESSAGES.length);
});

test('pins stay within a kilometre of the place', () => {
  for (const l of plan(new Date(), [59, 18]).locations) {
    assert.ok(Math.abs(l.lat - 59) < 0.01);
    assert.ok(Math.abs(l.lng - 18) < 0.01);
  }
});

test('the meetup can be set to a time ahead', () => {
  const now = new Date('2026-12-15T18:00:00Z');
  assert.strictEqual(parseMeetupAt([], now), null);
  const at = parseMeetupAt(['--meetup-at', '2026-12-17T18:00:00Z'], now);
  assert.strictEqual(plan(now, [59, 18], at).meetup.starts_at, '2026-12-17T18:00:00.000Z');
  assert.throws(() => parseMeetupAt(['--meetup-at', 'soon'], now));
  assert.throws(() => parseMeetupAt(['--meetup-at', '2026-12-14T18:00:00Z'], now));
});

test('class accounts never get a car the seeded accounts drive', () => {
  const pool = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'supabase', 'functions', 'demo-account', 'cars.ts'),
    'utf8',
  );
  for (const p of PEOPLE) {
    assert.ok(!pool.includes(`'${p.car}'`), p.car);
    assert.ok(!pool.includes(`'${p.nickname}'`), p.nickname);
  }
});
