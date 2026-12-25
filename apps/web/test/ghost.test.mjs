import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoplay, shut } from '../src/components/film/ghost.js';

const base = { calm: false, held: false, touched: false, played: false };

test('autoplay waits for the phone to be held, then plays once', () => {
  assert.equal(autoplay(base), 'none');
  assert.equal(autoplay({ ...base, held: true }), 'wait');
  assert.equal(autoplay({ ...base, held: true, played: true }), 'none');
});

test('a tap cancels autoplay for good', () => {
  assert.equal(autoplay({ ...base, held: true, touched: true }), 'none');
  assert.equal(autoplay({ ...base, calm: true, touched: true }), 'none');
});

test('reduced motion goes straight to the end state, once, and never after a tap', () => {
  assert.equal(autoplay({ ...base, calm: true }), 'now');
  assert.equal(autoplay({ ...base, calm: true, played: true }), 'none');
});

test('the button is shut while the phone zooms in, never in static or calm layouts', () => {
  assert.equal(shut({ live: true, calm: false, held: false }), true);
  assert.equal(shut({ live: true, calm: false, held: true }), false);
  assert.equal(shut({ live: false, calm: false, held: false }), false);
  assert.equal(shut({ live: true, calm: true, held: false }), false);
});
