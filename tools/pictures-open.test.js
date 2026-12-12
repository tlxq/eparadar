const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { tempDir: temp, tempRepo, withGitEnv } = require('./lib/temp-repo');

const tool = path.join(__dirname, 'pictures-open');

const page = (expired = false) => ({ name: 'picture-page', expired });
const other = { name: 'pictures-dark', expired: false };

const run = (
  args,
  { withPage = true, artifacts = { 30: [other], 20: [page()] }, branchRuns } = {},
) => {
  const { dir, git } = tempRepo('pictures-open-');
  git('commit', '-q', '--allow-empty', '-m', 'init');
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  const bin = temp('pictures-open-bin-');
  const root = temp('pictures-open-root-');
  const opened = path.join(bin, 'opened');
  const runs = branchRuns ?? {
    [branch]: Object.keys(artifacts).sort((x, y) => y - x),
  };
  fs.writeFileSync(path.join(bin, 'runs.json'), JSON.stringify(runs));
  fs.writeFileSync(path.join(bin, 'artifacts.json'), JSON.stringify(artifacts));
  fs.writeFileSync(
    path.join(bin, 'gh'),
    `#!/usr/bin/env bash
here=$(dirname "$0")
case "$1" in
  run)
    if [ "$2" = list ]; then
      while [ $# -gt 0 ]; do [ "$1" = --branch ] && br=$2; shift; done
      jq -r --arg b "$br" '.[$b] // [] | .[]' "$here/runs.json"
      exit 0
    fi
    dest=""
    while [ $# -gt 0 ]; do [ "$1" = -D ] && dest=$2; shift; done
    ${withPage ? 'echo page > "$dest/index.html"' : ':'}
    ;;
  api)
    id=$(basename "$(dirname "$2")")
    while [ $# -gt 0 ]; do [ "$1" = --jq ] && filter=$2; shift; done
    jq --arg id "$id" '{artifacts: (.[$id] // [])}' "$here/artifacts.json" | jq -r "$filter"
    ;;
esac
`,
    { mode: 0o755 },
  );
  fs.writeFileSync(path.join(bin, 'opener'), `#!/usr/bin/env bash\necho "$1" > ${opened}\n`, {
    mode: 0o755,
  });
  const result = spawnSync(tool, args, {
    cwd: dir,
    encoding: 'utf8',
    env: withGitEnv({
      PATH: `${bin}:${process.env.PATH}`,
      PICTURES_DIR: root,
      OPEN_CMD: path.join(bin, 'opener'),
    }),
  });
  return { ...result, root, opened };
};

const waitFor = (file) => {
  const end = Date.now() + 2000;
  while (!fs.existsSync(file) && Date.now() < end) spawnSync('sleep', ['0.05']);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '';
};

test('downloads the picture page of the given run and opens it', () => {
  const result = run(['123']);
  const file = path.join(result.root, 'ci-123', 'index.html');
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(result.stdout.trim(), file);
  assert.ok(fs.existsSync(file));
  assert.strictEqual(waitFor(result.opened), file);
});

test('without a run id takes the newest run of the branch that has a picture page', () => {
  const result = run([]);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(result.stdout.trim(), path.join(result.root, 'ci-20', 'index.html'));
});

test('skips a newer run whose picture page has expired', () => {
  const result = run([], { artifacts: { 40: [page(true)], 30: [other], 20: [page()] } });
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(result.stdout.trim(), path.join(result.root, 'ci-20', 'index.html'));
});

test('ignores runs of other branches', () => {
  const result = run([], {
    artifacts: { 50: [page()] },
    branchRuns: { elsewhere: ['50'] },
  });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /no e2e run/);
});

test('says so when no run has a live picture page', () => {
  const result = run([], { artifacts: { 30: [other], 20: [page(true)] } });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /no e2e run/);
});

test('refuses an argument that is not a run id', () => {
  const result = run(['../x']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /not a run id/);
});

test('fails when the artifact has no index.html', () => {
  const result = run(['5'], { withPage: false });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /no index.html/);
});
