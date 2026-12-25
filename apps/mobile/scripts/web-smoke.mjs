import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const [dist, supabaseUrl, serviceKey, mailpitUrl] = process.argv.slice(2);
if (!dist || !supabaseUrl || !serviceKey || !mailpitUrl) {
  console.error('Usage: web-smoke.mjs <dist> <supabase url> <service role key> <mailpit url>');
  process.exit(2);
}

const vercel = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '..', 'vercel.json'), 'utf8'),
);
const svFile = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '..', 'src', 'i18n', 'sv.json'), 'utf8'),
);
const strict = (node, trail) =>
  new Proxy(node, {
    get(target, key) {
      if (typeof key !== 'string') return target[key];
      const at = `${trail}.${key}`;
      if (!(key in target)) throw new Error(`sv.json has no key ${at.slice(1)}`);
      const value = target[key];
      return value && typeof value === 'object' ? strict(value, at) : value;
    },
  });
const sv = strict(svFile, '');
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

const mailedCode = async (email) => {
  for (let tries = 0; tries < 20; tries += 1) {
    const found = await fetch(
      `${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    ).then((r) => r.json());
    if (found.messages?.length) {
      const message = await fetch(`${mailpitUrl}/api/v1/message/${found.messages[0].ID}`).then(
        (r) => r.json(),
      );
      const code = /\b(\d{6}|\d{8})\b/.exec(message.Text);
      if (code) return code[1];
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`no code mailed to ${email}`);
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
  page
    .getByRole('heading', { name: 'Profil' })
    .or(page.getByText('Profil').first())
    .first()
    .waitFor();

const PLAY_INTERRUPTED = 'The play() request was interrupted by a call to pause()';

const retriedByApp = (res) =>
  res.headers()['www-authenticate']?.includes('error_description="JWT issued at future"');

const STALE_CHUNK = 'a screen file gone after a deploy reloads the page once';

const watch = async (page, gone = () => false) => {
  const note = (text) => problems.push(`${text} (during "${step}")`);
  page.on('console', (msg) => {
    if (msg.type() !== 'error' || msg.text().startsWith('Failed to load resource')) return;
    if (step === STALE_CHUNK && msg.text().startsWith('AsyncRequireError')) return;
    note(`console: ${msg.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() < 400 || (gone() && [401, 403].includes(res.status()))) return;
    if (res.status() === 401 && retriedByApp(res)) return;
    note(`${res.status()} ${res.request().method()} ${res.url().split('?')[0]}`);
  });
  page.on('pageerror', (err) => {
    if (!err.message.startsWith(PLAY_INTERRUPTED)) note(`page: ${err.message}`);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`),
    );
  });
};

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  'base64',
);

const pickPng = async (page, opener) => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), opener.click()]);
  await chooser.setFiles({ name: 'bild.png', mimeType: 'image/png', buffer: PNG });
};

const rest = async (query) => {
  const res = await fetch(`${supabaseUrl}/rest/v1/${query}`, {
    headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
  });
  if (!res.ok) throw new Error(`${query}: ${res.status} ${await res.text()}`);
  return res.json();
};

const isStoredPng = async (bucket, stored) => {
  const file = stored?.split('?')[0].split(`/${bucket}/`).pop();
  if (!file?.endsWith('.png')) throw new Error(`stored as ${stored}`);
  const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${file}`, {
    headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
  });
  const type = res.headers.get('content-type');
  if (!res.ok || type !== 'image/png') throw new Error(`${bucket}/${file}: ${res.status} ${type}`);
};

const problems = [];
const throwawayEmail = `webbtest-${Date.now()}@test.se`;
const signUpEmail = `webbny-${Date.now()}@test.se`;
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

  await check('Inställningar has Plats and no Aviseringar', async () => {
    await page.goto(`${base}/settings`);
    await page.getByText('Ladda ner mina uppgifter').waitFor();
    await page.getByText('Plats', { exact: true }).waitFor();
    if (await page.getByText('Aviseringar', { exact: true }).count())
      throw new Error('Aviseringar is showing');
  });

  await check(STALE_CHUNK, async () => {
    const gone = await fetch(`${base}/_expo/static/js/web/settings-gone.js`);
    if (gone.status !== 404) throw new Error(`a missing screen file answers ${gone.status}`);
    await page.goto(`${base}/profile`);
    await landsOnProfil(page);
    let dropped = false;
    await page.route('**/_expo/static/js/web/settings-*.js', (route) => {
      if (dropped) return route.continue();
      dropped = true;
      return route.abort();
    });
    await page.getByRole('button', { name: 'Inställningar' }).first().click();
    await page.getByText('Ladda ner mina uppgifter').waitFor();
    await page.unroute('**/_expo/static/js/web/settings-*.js');
    if (!dropped) throw new Error('the settings file was never asked for');
  });

  await check('Dela plats on the web reaches a friend while the tab is open', async () => {
    const sharer = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ['geolocation'],
      geolocation: { latitude: 59.3293, longitude: 18.0686 },
    });
    const tab = await sharer.newPage();
    await watch(tab);
    try {
      await fetch(
        `${supabaseUrl}/rest/v1/locations?user_id=eq.00000000-0000-4000-a000-000000000001`,
        {
          method: 'PATCH',
          headers: {
            apikey: serviceKey,
            authorization: `Bearer ${serviceKey}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ sharing_enabled: false, sharing_until: null }),
        },
      ).then((r) => {
        if (!r.ok) throw new Error(`could not hide test@test.se: ${r.status}`);
      });
      await signIn(tab, base, 'test@test.se');
      await landsOnProfil(tab);
      await tab.goto(`${base}/settings`);
      await tab.getByTestId('visibility-link').click();
      await tab.getByText('Gömd · ingen ser var du är').waitFor();
      await tab.getByLabel('Visa dig').last().click();
      await tab
        .getByText('Dina polare ser dig. Din plats uppdateras medan fliken är öppen.')
        .waitFor();
      const token = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: serviceKey, 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'ella@test.se', password: 'testtest' }),
      }).then((r) => r.json());
      const seen = await fetch(
        `${supabaseUrl}/rest/v1/locations?select=lat,lng,sharing_enabled&user_id=eq.00000000-0000-4000-a000-000000000001`,
        { headers: { apikey: serviceKey, authorization: `Bearer ${token.access_token}` } },
      ).then((r) => r.json());
      const row = seen[0];
      if (!row?.sharing_enabled || Math.abs(row.lat - 59.3293) > 0.001)
        throw new Error(`Ella sees ${JSON.stringify(seen)}`);
    } finally {
      await sharer.close();
    }
  });

  await check('Ladda ner mina uppgifter downloads a file', async () => {
    const download = page.waitForEvent('download');
    await page.getByText('Ladda ner mina uppgifter').click();
    const file = await download;
    if (file.suggestedFilename() !== 'eparadar-mina-uppgifter.json')
      throw new Error(`downloaded ${file.suggestedFilename()}`);
  });

  await check('Lägg till polare works on the web, without Skanna kod', async () => {
    await page.goto(`${base}/friends/add`);
    await page.getByLabel('Användarnamn').waitFor();
    if (await page.getByText('Skanna kod').count()) throw new Error('Skanna kod is showing');
    await page.goto(`${base}/friends/scan`);
    await page.getByLabel('Användarnamn').waitFor();
    await page.waitForURL(`${base}/friends/add`);
  });

  await check('a shared polare link opens that person for a signed-in visitor', async () => {
    await page.goto(`${base}/u/saga`);
    await page.getByText('Saga Lind').first().waitFor();
  });

  await check('a signed-out visitor to a polare link signs in and comes back to it', async () => {
    const out = await browser.newContext({ viewport: { width: 390, height: 844 } });
    try {
      const visitor = await out.newPage();
      await signIn(visitor, base, 'ella@test.se', '/u/saga');
      await visitor.getByText('Saga Lind').first().waitFor();
      await visitor.waitForURL(/\/person\//);
    } finally {
      await out.close();
    }
  });

  await check('the web page is Swedish, titled and noindex', async () => {
    const lang = await page.locator('html').getAttribute('lang');
    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    if (lang !== 'sv' || robots !== 'noindex' || (await page.title()) !== 'epaRadar')
      throw new Error(`${lang} ${robots} ${await page.title()}`);
  });

  await check('Karta draws the map inside the web frame', async () => {
    await page.goto(`${base}/karta`);
    await page.getByTestId('map-idle').waitFor({ timeout: 30000 });
    await page.frameLocator('iframe[title="Karta"]').locator('canvas.maplibregl-canvas').waitFor();
  });

  await check('the web frame links Flöde, Chatt, Karta, Häng and Profil', async () => {
    await page.goto(`${base}/profile`);
    for (const name of ['Flöde', 'Chatt', 'Karta', 'Häng', 'Profil'])
      await page.getByRole('link', { name }).first().waitFor();
  });

  await check('Flöde shows posts with block and report', async () => {
    await page.getByRole('link', { name: 'Flöde' }).first().click();
    await page.getByText('Kvällsrunda runt Söder, vem hänger på?').first().waitFor();
    const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const tab = await other.newPage();
    try {
      await signIn(tab, base, 'test@test.se', '/start');
      await tab.getByRole('link', { name: 'Flöde' }).first().click();
      await tab.getByText('Ny avgas på Saaben!').waitFor();
      await tab.getByLabel('Fler val för inlägget').first().click();
      await tab
        .getByText(/Rapportera/)
        .first()
        .waitFor();
      await tab
        .getByText(/Blockera/)
        .first()
        .waitFor();
    } finally {
      await other.close();
    }
  });

  await check('a new post with a PNG picture is stored as a PNG', async () => {
    const text = `Webbinlägg ${Date.now()}`;
    await page.goto(`${base}/feed`);
    await page.getByRole('button', { name: sv.words.newPost }).first().click();
    await page.getByRole('textbox', { name: sv.composer.textLabel }).fill(text);
    await pickPng(page, page.getByLabel(sv.composer.addPhoto).first());
    await page.getByLabel(sv.composer.chosenPhoto).waitFor();
    await page.getByRole('button', { name: sv.words.publishPost, exact: true }).click();
    await page.getByText(sv.composer.posted).first().waitFor();
    const [post] = await rest(`posts?body=eq.${encodeURIComponent(text)}&select=image_url`);
    await isStoredPng('post-images', post?.image_url);
  });

  await check('a car with a PNG photo can be added from Profil', async () => {
    const model = `Webbmodell ${Date.now()}`;
    await page.goto(`${base}/profile`);
    await page.getByRole('button', { name: sv.words.add, exact: true }).first().click();
    await page.getByRole('textbox', { name: sv.car.make }).fill('Volvo');
    await page.getByRole('textbox', { name: sv.car.model }).fill(model);
    await page.getByLabel(sv.composer.addPhoto).first().click();
    await pickPng(page, page.getByText(sv.photo.library).first());
    await page.getByRole('button', { name: sv.carForm.save, exact: true }).click();
    await page.getByText(sv.carForm.added).first().waitFor();
    const [car] = await rest(`cars?model=eq.${encodeURIComponent(model)}&select=photo_url`);
    await isStoredPng('car-photos', car?.photo_url);
  });

  await check('Häng lists meetups and Jag vill med works', async () => {
    await page.goto(`${base}/meetups`);
    await page.getByText('Söndagsrunda').first().click();
    await page.getByLabel('Fler val för hänget').waitFor();
    const { imInterested: join, youAreInterested: joined } = sv.meetup;
    const button = page.getByRole('button', { name: new RegExp(`${join}|${joined}`) }).first();
    const before = await button.textContent();
    await button.click();
    await page
      .getByRole('button', { name: before.includes(join) ? joined : join })
      .first()
      .waitFor();
    for (const hidden of ['Visa på kartan', 'Här nu'])
      if (await page.getByText(hidden, { exact: true }).count())
        throw new Error(`${hidden} is showing`);
  });

  await check('a friend opens with block, report and Chatta', async () => {
    await page.goto(`${base}/person/00000000-0000-4000-a000-000000000001`);
    await page.getByText('Alva Sund').first().waitFor();
    await page
      .getByLabel(/^Fler val för/)
      .first()
      .click();
    await page.getByText('Blockera').first().waitFor();
    await page
      .getByText(/Rapportera/)
      .first()
      .waitFor();
    await page.getByRole('button', { name: 'Stäng' }).first().click();
    await page.getByRole('button', { name: 'Stäng' }).waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Chatta' }).first().waitFor();
  });

  await check('Chatta on a friend starts a chat and a message is sent', async () => {
    const text = `Hej från webben ${Date.now() % 100000}`;
    await page.getByRole('button', { name: 'Chatta' }).first().click();
    await page.waitForURL(/\/chat\/[0-9a-f-]{36}$/);
    await page.getByLabel('Meddelande', { exact: true }).fill(text);
    await page.getByRole('button', { name: 'Skicka', exact: true }).click();
    await page.getByText(text).first().waitFor();
    const stored = await rest(`messages?body=eq.${encodeURIComponent(text)}&select=id`);
    if (stored.length !== 1) throw new Error(`${stored.length} stored messages`);
  });

  await check('Chatt lists the group and it opens', async () => {
    await page.getByRole('link', { name: 'Chatt' }).first().click();
    await page.getByText('Södergänget').first().click();
    await page.getByText('Ja! Jag tankar först.').first().waitFor();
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
    const last = await page.getByRole('link', { name: 'Profil' }).first().boundingBox();
    if (last.x + last.width > 390) throw new Error(`the nav ends at ${last.x + last.width} px`);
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
    await tab.getByText(sv.deleteAccount.delete, { exact: true }).click();
    deleted = true;
    await tab.getByRole('button', { name: sv.common.delete, exact: true }).click();
    await tab.getByText(sv.deleteAccount.deleted).waitFor();
    const left = await fetch(`${supabaseUrl}/auth/v1/admin/users/${throwawayId}`, {
      headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}` },
    });
    if (left.status !== 404) throw new Error(`the account is still there (${left.status})`);
    throwawayId = undefined;
  });
  await second.close();

  const third = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const fresh = await third.newPage();
  await watch(fresh);
  await check('a new account can sign up on the web', async () => {
    await fresh.goto(`${base}/start`);
    await fresh.getByRole('button', { name: 'Skapa konto' }).click();
    await fresh.getByText('Födelsedatum').first().waitFor();
    const wheel = await fresh.getByTestId('birth-year').boundingBox();
    const shown = await fresh
      .getByRole('button', { name: `År ${new Date().getFullYear()}` })
      .boundingBox();
    if (Math.abs(shown.y + shown.height / 2 - (wheel.y + wheel.height / 2)) > 4)
      throw new Error('the year wheel does not start on the current year');
    await fresh.getByRole('button', { name: 'År 2009' }).click();
    await fresh.getByText(/^\d+ år$/).waitFor();
    await fresh.getByRole('button', { name: 'Nästa' }).click();
    await fresh.getByLabel('E-post', { exact: true }).fill(signUpEmail);
    await fresh.getByLabel('Lösenord', { exact: true }).fill('hemligt123');
    await fresh.getByRole('button', { name: 'Skapa konto' }).click();
    await fresh.getByText('Kolla mejlen').first().waitFor();
    await fresh.getByTestId('sign-up-code').fill(await mailedCode(signUpEmail));
    await fresh.getByLabel('Visningsnamn', { exact: true }).fill('Kim Webb');
    await fresh.getByLabel('Användarnamn', { exact: true }).fill(`webbny${Date.now() % 100000}`);
    await fresh.getByRole('button', { name: 'Nästa' }).click();
    await landsOnProfil(fresh);
  });
  await third.close();
} catch (err) {
  problems.push(
    `failed after "${checks.at(-1) ?? 'start'}": ${err.message.split('\n').slice(0, 12).join(' | ')}`,
  );
  if (process.env.SMOKE_SHOTS)
    for (const [i, open] of browser
      .contexts()
      .flatMap((c) => c.pages())
      .entries())
      await open.screenshot({ path: path.join(process.env.SMOKE_SHOTS, `fail-${i}.png`) });
} finally {
  if (throwawayId) await admin('DELETE', `users/${throwawayId}`).catch(() => {});
  const signedUp = await admin('GET', 'users?per_page=1000').catch(() => ({ users: [] }));
  for (const user of signedUp.users.filter((u) => u.email === signUpEmail))
    await admin('DELETE', `users/${user.id}`).catch(() => {});
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} checks passed.`);
