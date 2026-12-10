import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const [dist, supabaseUrl, serviceKey] = process.argv.slice(2);
if (!dist || !supabaseUrl || !serviceKey) {
  console.error('Usage: web-smoke.mjs <dist> <supabase url> <service role key>');
  process.exit(2);
}

const vercel = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '..', 'vercel.json'), 'utf8'),
);
const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

const headers = () => {
  const out = {};
  for (const { key, value } of vercel.headers[0].headers) out[key] = value;
  const csp = out['Content-Security-Policy'];
  out['Content-Security-Policy'] = csp
    .replace('connect-src ', `connect-src ${supabaseUrl} ${supabaseUrl.replace(/^http/, 'ws')} `)
    .replace('img-src ', `img-src ${supabaseUrl} `);
  return out;
};

const rewrite = (url) => {
  for (const { source, destination } of vercel.rewrites) {
    const pattern = new RegExp(`^${source.replace(/:\w+\*/g, '.*').replace(/:\w+/g, '[^/]+')}$`);
    if (pattern.test(url)) return destination;
  }
  return url;
};

const find = (url) => {
  const candidates = [url, `${url}.html`, path.join(url, 'index.html')];
  for (const candidate of candidates) {
    const file = path.join(dist, candidate);
    if (!file.startsWith(dist)) return null;
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return null;
};

const serve = () =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const file = find(url) ?? find(rewrite(url));
      if (!file) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        ...headers(),
        'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });

const admin = async (method, route, body) => {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/${route}`, {
    method,
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${route}: ${res.status} ${await res.text()}`);
  return res.json();
};

const checks = [];
let step = 'start';
const check = async (name, run) => {
  step = name;
  await run();
  checks.push(name);
  console.log(`ok  ${name}`);
};

const signIn = async (page, base, email, from = '/start') => {
  await page.goto(`${base}${from}`);
  await page.getByRole('button', { name: 'Logga in' }).click();
  await page.getByLabel('E-post', { exact: true }).fill(email);
  await page.getByLabel('Lösenord', { exact: true }).fill('testtest');
  await page.getByRole('button', { name: 'Logga in' }).last().click();
};

const landsOnProfil = (page) =>
  page.getByRole('heading', { name: 'Profil' }).or(page.getByText('Profil').first()).waitFor();

const watch = async (page, gone = () => false) => {
  const note = (text) => problems.push(`${text} (during "${step}")`);
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource'))
      note(`console: ${msg.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !(gone() && [401, 403].includes(res.status())))
      note(`${res.status()} ${res.request().method()} ${res.url().split('?')[0]}`);
  });
  page.on('pageerror', (err) => note(`page: ${err.message}`));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`),
    );
  });
};

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
const throwawayEmail = `webbtest-${Date.now()}@test.se`;
let throwawayId;

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await watch(page);

  await check('signing in lands on Profil', async () => {
    await signIn(page, base, 'ella@test.se');
    await landsOnProfil(page);
  });

  await check('the web frame has Logga ut and no tab bar', async () => {
    await page.getByRole('button', { name: 'Logga ut' }).first().waitFor();
    if (await page.getByRole('tab', { name: 'Karta' }).count())
      throw new Error('the tab bar is showing');
  });

  await check('Inställningar has no Plats or Aviseringar', async () => {
    await page.goto(`${base}/settings`);
    await page.getByText('Ladda ner mina uppgifter').waitFor();
    for (const section of ['Plats', 'Aviseringar'])
      if (await page.getByText(section, { exact: true }).count())
        throw new Error(`${section} is showing`);
  });

  await check('Ladda ner mina uppgifter downloads a file', async () => {
    const download = page.waitForEvent('download');
    await page.getByText('Ladda ner mina uppgifter').click();
    const file = await download;
    if (file.suggestedFilename() !== 'eparadar-mina-uppgifter.json')
      throw new Error(`downloaded ${file.suggestedFilename()}`);
  });

  await check('a screen only in the app says Finns i appen', async () => {
    await page.goto(`${base}/chat`);
    await page.getByText('Finns i appen').waitFor();
    await page.getByText('Hämta appen').waitFor();
  });

  await check('a car page loads from its rewrite', async () => {
    await page.goto(`${base}/cars/00000000-0000-4000-c000-000000000002`);
    await page.getByText('Kombin').first().waitFor();
  });

  await check('no sideways scroll at 390 px', async () => {
    await page.goto(`${base}/profile`);
    await page.getByText('Profil').first().waitFor();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    if (wide) throw new Error('the page scrolls sideways');
  });

  await context.close();

  const created = await admin('POST', 'users', {
    email: throwawayEmail,
    password: 'testtest',
    email_confirm: true,
    user_metadata: {
      username: `webbtest${Date.now() % 100000}`,
      display_name: 'Webbtest',
      birth_date: '2008-06-15',
    },
  });
  throwawayId = created.id;

  const second = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const tab = await second.newPage();
  let deleted = false;
  await watch(tab, () => deleted);
  await check("a new account can delete itself from the site's link", async () => {
    await signIn(tab, base, throwawayEmail, '/delete-account');
    await tab.waitForURL(`${base}/delete-account`);
    await tab.getByLabel('Lösenord', { exact: true }).fill('testtest');
    await tab.getByText('Radera mitt konto').click();
    deleted = true;
    await tab.getByRole('button', { name: 'Radera', exact: true }).click();
    await tab.getByText('Ditt konto är raderat.').waitFor();
    const left = await fetch(`${supabaseUrl}/auth/v1/admin/users/${throwawayId}`, {
      headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
    });
    if (left.status !== 404) throw new Error(`the account is still there (${left.status})`);
    throwawayId = undefined;
  });
  await second.close();
} catch (err) {
  problems.push(`failed after "${checks.at(-1) ?? 'start'}": ${err.message.split('\n')[0]}`);
  if (process.env.SMOKE_SHOTS)
    for (const [i, open] of browser
      .contexts()
      .flatMap((c) => c.pages())
      .entries())
      await open.screenshot({ path: path.join(process.env.SMOKE_SHOTS, `fail-${i}.png`) });
} finally {
  if (throwawayId) await admin('DELETE', `users/${throwawayId}`).catch(() => {});
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} checks passed.`);
