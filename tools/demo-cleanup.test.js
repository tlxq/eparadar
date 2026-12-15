const { test } = require('node:test');
const assert = require('node:assert');

const { isDemoEmail } = require('./demo-cleanup');

test('takes only demo accounts', () => {
  assert.ok(isDemoEmail('demo-ab12cd@demo.eparadar.se'));
  assert.ok(isDemoEmail('DEMO-AB12CD@demo.eparadar.se'));
});

test('leaves every other account alone', () => {
  for (const email of [
    'kim@example.com',
    'demo-ab12cd@eparadar.se',
    'kim@demo.eparadar.se',
    'demo-ab12cd@demo.eparadar.se.example.com',
    'demo-ab+cd@demo.eparadar.se',
    '',
    undefined,
    null,
  ]) {
    assert.equal(isDemoEmail(email), false, String(email));
  }
});
