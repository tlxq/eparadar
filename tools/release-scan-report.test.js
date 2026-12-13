const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { tempDir } = require('./lib/temp-repo');
const { speed, security } = require('./release-scan-report');

const tool = path.join(__dirname, 'release-scan-report');

const measure = (fps, ram, cpu = { mqt_js: 20, RenderThread: 10 }) => ({
  fps,
  ram,
  cpu: { perName: cpu },
});
const iteration = (fps, ram, status = 'SUCCESS') => ({
  status,
  measures: [measure(fps, ram), measure(fps - 10, ram + 20)],
});
const flashlight = (...iterations) => ({ name: 'scan', iterations });
const scorecard = (high = [], warning = []) => ({ security_score: 40, high, warning, info: [] });
const finding = (section, title) => ({ section, title });

test('passes a smooth run that stays under the RAM cap', () => {
  const result = speed(
    flashlight(iteration(115, 300), iteration(110, 320), iteration(118, 310)),
    120,
  );
  assert.deepStrictEqual(result.problems, []);
  assert.match(result.lines.join('\n'), /FPS: median 110 of 120 Hz, lowest 100/);
  assert.match(result.lines.join('\n'), /CPU: median 30 %/);
});

test('fails when the median FPS drops under 70 % of the refresh rate', () => {
  const result = speed(
    flashlight(iteration(70, 300), iteration(75, 300), iteration(119, 300)),
    120,
  );
  assert.match(result.problems.join('\n'), /median FPS 70 is under 84/);
});

test('fails when RAM peaks over the cap', () => {
  const result = speed(flashlight(iteration(115, 300), iteration(115, 590)), 120);
  assert.match(result.problems.join('\n'), /peak RAM 610 MB is over 600 MB/);
});

test('fails when a Flashlight run fails', () => {
  const result = speed(flashlight(iteration(115, 300), iteration(115, 300, 'FAILURE')), 120);
  assert.match(result.problems.join('\n'), /1 of 2 Flashlight runs failed/);
});

test('fails when no Flashlight run passes', () => {
  const result = speed(flashlight(iteration(115, 300, 'FAILURE')), 120);
  assert.match(result.problems.join('\n'), /no Flashlight run passed/);
});

test('accepts known MobSF findings and skips comments', () => {
  const card = scorecard([finding('manifest', 'Clear text')], [finding('code', 'MD5')]);
  const result = security(card, '# accepted\nmanifest: Clear text\ncode: MD5\n');
  assert.deepStrictEqual(result.problems, []);
  assert.match(result.lines[0], /2 high or warning findings, 2 known/);
});

test('fails on a new MobSF high or warning finding', () => {
  const card = scorecard([finding('manifest', 'Debuggable')], [finding('code', 'MD5')]);
  const result = security(card, 'code: MD5\n');
  assert.deepStrictEqual(result.problems, ['new MobSF high: manifest: Debuggable']);
});

test('names known findings MobSF no longer reports', () => {
  const result = security(scorecard(), 'code: MD5\n');
  assert.deepStrictEqual(result.problems, []);
  assert.match(result.lines.join('\n'), /no longer finds .*code: MD5/);
});

test('the command exits 1 on a problem and 0 when clean', () => {
  const dir = tempDir('release-scan-report-');
  const write = (name, data) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
    return file;
  };
  const results = write('results.json', flashlight(iteration(115, 300)));
  const known = write('known', 'code: MD5\n');
  const clean = write('clean.json', scorecard([], [finding('code', 'MD5')]));
  const dirty = write('dirty.json', scorecard([finding('code', 'eval')]));
  const run = (card) => spawnSync(tool, [results, '120', card, known], { encoding: 'utf8' });

  assert.strictEqual(run(clean).status, 0);
  const failed = run(dirty);
  assert.strictEqual(failed.status, 1);
  assert.match(failed.stderr, /new MobSF high: code: eval/);
  assert.strictEqual(spawnSync(tool, [], { encoding: 'utf8' }).status, 2);
});
