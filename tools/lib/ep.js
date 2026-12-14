const { spawnSync } = require('node:child_process');
const { renderUnicodeCompact } = require('uqr');

const APP_URL = 'https://app.eparadar.se';

const TESTS = {
  mobile: {
    label: 'Mobile app',
    hint: 'lint, types, Jest',
    run: ['npx', 'turbo', 'run', 'lint', 'typecheck', 'test:ci', '--filter=mobile'],
  },
  web: {
    label: 'Website',
    hint: 'types, tests, build',
    run: ['npx', 'turbo', 'run', 'typecheck', 'test:ci', 'build', '--filter=web'],
  },
  db: { label: 'Database', hint: 'pgTAP on the local stack', run: ['npm', 'run', 'test:db'] },
  tools: { label: 'Tools', hint: 'tools/*.test.js', run: ['npm', 'run', 'test:tools'] },
  all: { label: 'Everything', hint: 'mise run check, what CI runs', run: ['mise', 'run', 'check'] },
};

const ACTIONS = {
  start: {
    label: 'Start everything',
    hint: 'Supabase, Edge Functions, Metro and the website with logs',
    run: ['mise', 'run', 'dev'],
  },
  phone: {
    label: 'Phone or emulator',
    hint: 'the dev app against the local database',
    run: ['mise', 'run', 'phone'],
  },
  status: { label: 'Status', hint: 'what the local stack runs', run: ['tools/stack', 'status'] },
  qr: { label: 'QR code', hint: APP_URL },
  test: { label: 'Tests', hint: 'pick a part' },
  stop: { label: 'Stop', hint: 'everything the local stack runs', run: ['tools/stack', 'stop'] },
};

const usage = () =>
  [
    'Usage: mise run ep [command]',
    '',
    'Without a command it opens a menu.',
    '',
    ...Object.entries(ACTIONS).map(([name, a]) => `  ${name.padEnd(8)}${a.label}: ${a.hint}`),
    '',
    `  test takes one of: ${Object.keys(TESTS).join(', ')}`,
    `  qr takes a URL (default ${APP_URL})`,
  ].join('\n');

const plan = (args) => {
  const [name, ...rest] = args;
  if (name === undefined) return { menu: true };
  if (name === 'help' || name === '--help' || name === '-h') return { help: true };
  const action = ACTIONS[name];
  if (!action) return { error: `unknown command "${name}"` };
  if (name === 'qr') {
    if (rest.length > 1) return { error: 'qr takes at most one URL' };
    return { qr: rest[0] ?? APP_URL };
  }
  if (name === 'test') {
    if (rest.length === 0) return { menu: 'test' };
    const part = TESTS[rest[0]];
    if (!part || rest.length > 1)
      return { error: `test takes one of: ${Object.keys(TESTS).join(', ')}` };
    return { run: part.run };
  }
  return { run: [...action.run, ...rest] };
};

const run = ([cmd, ...args]) => {
  const result = spawnSync(cmd, args, { stdio: 'inherit' });
  if (result.error) {
    console.error(`ep: ${cmd}: ${result.error.message}`);
    return 1;
  }
  return result.status ?? 1;
};

const qr = (url) => {
  console.log(renderUnicodeCompact(url));
  console.log(url);
  return 0;
};

const options = (table) =>
  Object.entries(table).map(([value, { label, hint }]) => ({ value, label, hint }));

const menu = async (start) => {
  const p = await import('@clack/prompts');
  if (!p.isTTY(process.stdout)) {
    console.error(usage());
    return 1;
  }
  p.intro('epaRadar');
  let name = start;
  if (!name) {
    name = await p.select({ message: 'What do you want to do?', options: options(ACTIONS) });
    if (p.isCancel(name)) return (p.cancel('Nothing done.'), 0);
  }
  const args = [name];
  if (name === 'test') {
    const part = await p.select({ message: 'Which tests?', options: options(TESTS) });
    if (p.isCancel(part)) return (p.cancel('Nothing done.'), 0);
    args.push(part);
  }
  const step = plan(args);
  p.outro(step.run ? step.run.join(' ') : 'QR code');
  return step.qr ? qr(step.qr) : run(step.run);
};

const main = async (args) => {
  const step = plan(args);
  if (step.error) {
    console.error(`ep: ${step.error}\n\n${usage()}`);
    return 1;
  }
  if (step.help) return (console.log(usage()), 0);
  if (step.menu) return menu(step.menu === true ? undefined : step.menu);
  if (step.qr) return qr(step.qr);
  return run(step.run);
};

module.exports = { APP_URL, TESTS, main, plan, usage };
