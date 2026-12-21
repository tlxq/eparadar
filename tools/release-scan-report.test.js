const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { tempDir } = require('./lib/temp-repo');
const { speed, security, lateShares } = require('./release-scan-report');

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
const dump = (total, late) =>
  `** Graphics info for pid 4242 [com.tlxq.eparadar.dev] **\n\nStats since: 1ns\nTotal frames rendered: ${total}\nJanky frames: ${late} (${((late / total) * 100).toFixed(2)}%)\n`;
const gfx = (...pairs) => pairs.map(([total, late]) => dump(total, late)).join('\n');
const smooth = gfx([1000, 30], [1000, 28], [1000, 32]);
const scorecard = (high = [], warning = []) => ({ security_score: 40, high, warning, info: [] });
const finding = (section, title) => ({ section, title });

test('passes a smooth run that stays under the RAM cap', () => {
  const result = speed(
    flashlight(iteration(115, 300), iteration(110, 320), iteration(118, 310)),
    120,
    smooth,
  );
  assert.deepStrictEqual(result.problems, []);
  assert.match(result.lines.join('\n'), /Late frames: median 3.0 % of 3 runs, worst 3.2 %/);
  assert.match(result.lines.join('\n'), /FPS: median 110 of 120 Hz, lowest 100/);
  assert.match(result.lines.join('\n'), /CPU: median 30 %/);
});

test('a low Flashlight FPS alone does not fail, since idle screens count as slow', () => {
  const result = speed(flashlight(iteration(40, 300), iteration(45, 300)), 120, smooth);
  assert.deepStrictEqual(result.problems, []);
});

test('fails when the median late-frame share is over 5 %', () => {
  const result = speed(
    flashlight(iteration(115, 300)),
    120,
    gfx([1000, 80], [1000, 60], [1000, 10]),
  );
  assert.match(result.problems.join('\n'), /median late frames 6.0 % is over 5.0 %/);
});

test('fails when gfxinfo has no frame counts', () => {
  const result = speed(flashlight(iteration(115, 300)), 120, 'No process found for: x\n');
  assert.match(result.problems.join('\n'), /gfxinfo gave no frame counts/);
});

test('reads one share per gfxinfo dump and skips a dump with no frames', () => {
  assert.deepStrictEqual(lateShares(gfx([200, 10], [0, 0], [400, 4])), [0.05, 0.01]);
});

test('shows the last release next to this run', () => {
  const history = '# version\tcommit\n0.6.0\tabc1234\t3.1\t70\t400\n0.7.0\tdef5678\t2.8\t72\t410\n';
  const result = speed(flashlight(iteration(115, 300)), 120, smooth, history);
  assert.match(result.lines[0], /\(0.7.0: 2.8 %\)$/);
});

test('fails when RAM peaks over the cap', () => {
  const result = speed(flashlight(iteration(115, 300), iteration(115, 590)), 120, smooth);
  assert.match(result.problems.join('\n'), /peak RAM 610 MB is over 600 MB/);
});

test('fails when a Flashlight run fails', () => {
  const result = speed(
    flashlight(iteration(115, 300), iteration(115, 300, 'FAILURE')),
    120,
    smooth,
  );
  assert.match(result.problems.join('\n'), /1 of 2 Flashlight runs failed/);
});

test('fails when no Flashlight run passes', () => {
  const result = speed(flashlight(iteration(115, 300, 'FAILURE')), 120, smooth);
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

test('the command exits 1 on a problem and 0 when clean, and keeps a clean run per release', () => {
  const dir = tempDir('release-scan-report-');
  const write = (name, data) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
    return file;
  };
  const results = write('results.json', flashlight(iteration(115, 300)));
  const frames = write('gfxinfo.txt', smooth);
  const known = write('known', 'code: MD5\n');
  const history = write('history', '# version\n0.7.0\told\t9.9\t1\t1\n');
  const clean = write('clean.json', scorecard([], [finding('code', 'MD5')]));
  const dirty = write('dirty.json', scorecard([finding('code', 'eval')]));
  const run = (card, version) =>
    spawnSync(tool, [results, '120', frames, card, known, history, version, 'abc1234'], {
      encoding: 'utf8',
    });

  assert.strictEqual(run(clean, '0.7.0').status, 0);
  assert.strictEqual(run(clean, '0.8.0').status, 0);
  assert.strictEqual(
    fs.readFileSync(history, 'utf8'),
    '# version\n0.7.0\tabc1234\t3.0\t110\t320\n0.8.0\tabc1234\t3.0\t110\t320\n',
  );
  const failed = run(dirty, '0.9.0');
  assert.strictEqual(failed.status, 1);
  assert.match(failed.stderr, /new MobSF high: code: eval/);
  assert.doesNotMatch(fs.readFileSync(history, 'utf8'), /0.9.0/);
  assert.strictEqual(spawnSync(tool, [], { encoding: 'utf8' }).status, 2);
});
