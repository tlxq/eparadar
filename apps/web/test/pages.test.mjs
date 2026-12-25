import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const LEGAL = [
  '/integritetspolicy',
  '/anvandarvillkor',
  '/communityregler',
  '/sakerhet',
  '/radera-konto',
];

const htmlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });

const pages = htmlFiles(dist).map((file) => ({
  name: relative(dist, file),
  html: readFileSync(file, 'utf8'),
}));

test('every section is labelled by a heading that exists', () => {
  for (const page of pages) {
    for (const [, attrs] of page.html.matchAll(/<section\b([^>]*)>/g)) {
      const id = attrs.match(/aria-labelledby="([^"]+)"/)?.[1];
      assert.ok(id, `${page.name}: a section has no aria-labelledby`);
      assert.match(page.html, new RegExp(`id="${id}"`), `${page.name}: no element with id ${id}`);
    }
  }
});

test('the build has every page, the 404 page among them', () => {
  const names = pages.map((page) => page.name);
  for (const name of [
    'index.html',
    'en/index.html',
    'credits/index.html',
    'en/credits/index.html',
    '404.html',
    'bekrafta/index.html',
    'u/index.html',
  ]) {
    assert.ok(names.includes(name), `${name} is missing`);
  }
  for (const path of LEGAL)
    assert.ok(names.includes(`${path.slice(1)}/index.html`), `${path} is missing`);
});

test('/bekrafta moves focus to the heading of the section it switches to', () => {
  const html = pages.find((page) => page.name === 'bekrafta/index.html').html;
  for (const state of ['ready', 'done', 'broken'])
    assert.match(
      html,
      new RegExp(`id="h-${state}"[^>]*tabindex="-1"`),
      `h-${state} is not focusable`,
    );
  assert.match(html, /\.focus\(\)/, 'the script never calls focus()');
});

test('/u is noindex, out of the sitemap, and links to the app and the web app', () => {
  const html = pages.find((page) => page.name === 'u/index.html').html;
  assert.match(html, /<meta name="robots" content="noindex"/);
  assert.ok(html.includes('class="btn alt" href="https://app.eparadar.se"'));
  assert.ok(!readFileSync(join(dist, 'sitemap.xml'), 'utf8').includes('/u<'));
});

test('assetlinks.json is valid JSON for the app package', () => {
  const links = JSON.parse(readFileSync(join(dist, '.well-known/assetlinks.json'), 'utf8'));
  assert.equal(links[0].target.package_name, 'com.tlxq.eparadar');
  assert.deepEqual(links[0].relation, ['delegate_permission/common.handle_all_urls']);
  for (const print of links[0].target.sha256_cert_fingerprints) {
    assert.match(print, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  }
});

test('the icons a browser asks for by default exist', () => {
  for (const file of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) {
    assert.ok(existsSync(join(dist, file)), `${file} is missing`);
  }
});

for (const page of pages) {
  test(`${page.name} has share tags, icons and every legal link`, () => {
    for (const tag of [
      'property="og:title"',
      'property="og:description"',
      'property="og:image"',
      'property="og:url"',
      'name="twitter:card"',
      'href="/favicon.ico"',
      'rel="apple-touch-icon"',
    ]) {
      assert.ok(page.html.includes(tag), `no ${tag}`);
    }
    for (const path of LEGAL) assert.ok(page.html.includes(`href="${path}"`), `no link to ${path}`);
  });
}

const page = (name) => pages.find((p) => p.name === name).html;
const FAQ_COUNT = 6;

for (const [name, lang] of [
  ['index.html', 'sv'],
  ['en/index.html', 'en'],
]) {
  test(`${name} has FAQPage data that matches the questions on the page`, () => {
    const html = page(name);
    const ld = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1];
    assert.ok(ld, 'no JSON-LD');
    const data = JSON.parse(ld);
    assert.equal(data['@type'], 'FAQPage');
    assert.equal(data.mainEntity.length, FAQ_COUNT);
    const summaries = [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map((m) => m[1]);
    assert.deepEqual(
      data.mainEntity.map((q) => q.name),
      summaries,
    );
    for (const q of data.mainEntity) {
      assert.ok(q.acceptedAnswer.text.length > 0);
      assert.ok(
        html.includes(`<p>${q.acceptedAnswer.text}</p>`),
        `${q.name}: answer not in the DOM`,
      );
    }
    assert.match(html, new RegExp(`<html lang="${lang}"`));
  });

  test(`${name} points at both languages and x-default, and is its own canonical`, () => {
    const html = page(name);
    assert.ok(html.includes('hreflang="sv" href="https://www.eparadar.se"'));
    assert.ok(html.includes('hreflang="en" href="https://www.eparadar.se/en"'));
    assert.ok(html.includes('hreflang="x-default" href="https://www.eparadar.se"'));
    const canonical = lang === 'en' ? 'https://www.eparadar.se/en' : 'https://www.eparadar.se';
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}"`));
  });

  test(`${name} keeps three out of the page, has one login link and no link to /testa`, () => {
    const html = page(name);
    assert.ok(
      !/three|scene\./.test(
        html.replace(/<script type="application\/ld\+json">.*?<\/script>/s, ''),
      ),
    );
    assert.ok(html.includes('href="https://app.eparadar.se/start"'));
    assert.equal(html.match(/class="cta" href="https:\/\/app\.eparadar\.se\/sign-up"/g)?.length, 2);
    assert.ok(!html.includes('href="/testa"'));
    assert.match(html, /<canvas aria-hidden="true">/);
    assert.ok(html.includes(lang === 'en' ? 'href="/en/credits"' : 'href="/credits"'));
  });

  test(`${name} loads nothing from other hosts`, () => {
    const html = page(name).replace(/<script type="application\/ld\+json">.*?<\/script>/s, '');
    const external = [...html.matchAll(/\b(?:src|srcset|href)="(https?:\/\/[^"]+)"/g)]
      .map((m) => m[1])
      .filter((url) => !/^https:\/\/(www\.eparadar\.se|app\.eparadar\.se)/.test(url));
    const loaders = [...html.matchAll(/<(?:link|script|img|source)\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => external.some((url) => tag.includes(url)) && !/<a\b/.test(tag));
    assert.deepEqual(loaders, []);
  });
}

test('the credits pages hold the exact credits text and the licence links', () => {
  const sv = page('credits/index.html');
  assert.ok(sv.includes('Bilarna är 3D-modeller från Sketchfab som vi har ändrat.'));
  assert.ok(sv.includes('Bilderna på kartan kommer från Unsplash.'));
  for (const href of [
    'https://sketchfab.com/3d-models/volvo-240-d90d42c494104fcdb174c4f28a523562',
    'https://sketchfab.com/3d-models/volvo-740-pickup-7f14689fede4412fb715ae3df0c380ca',
    'https://sketchfab.com/3d-models/low-poly-volvo-740-kombi-19ceff9e81af47c09e2efc8120341f58',
    'https://creativecommons.org/licenses/by/4.0/deed.sv',
  ]) {
    assert.ok(sv.includes(`href="${href}"`), `no link to ${href}`);
  }
  for (const author of ['realwallon', 'axelwickm', 'sebbelon']) assert.ok(sv.includes(author));
  const en = page('en/credits/index.html');
  assert.ok(en.includes('The cars are 3D models from Sketchfab'));
  assert.ok(en.includes('href="https://creativecommons.org/licenses/by/4.0/deed.en"'));
});

test('the home page shows its text without JS: only the js class on <html> hides it', () => {
  const dir = join(dist, '_astro');
  const css = readdirSync(dir)
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('');
  const rules = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].flatMap(([, sels, body]) =>
    sels.split(',').map((sel) => ({ sel: sel.trim(), body })),
  );
  const shown = ['.say', '.d', '.feedwrap', '.msgs li', '.crew', '.slogan', '.abc', '.tri', '.cta'];
  for (const { sel, body } of rules) {
    if (!/(^|;)(opacity:0|display:none|visibility:hidden)(;|$)/.test(body)) continue;
    const bare = sel.replace(/:not\([^)]*\)/g, '');
    if (shown.some((s) => bare.endsWith(s)))
      assert.ok(sel.startsWith('.js '), `${sel} is hidden without JS`);
  }
  const intro = rules.filter((r) => r.sel === '.intro').map((r) => r.body);
  assert.ok(
    intro.some((b) => /(^|;)display:none/.test(b)),
    'the intro shows without JS',
  );
  assert.ok(rules.some((r) => r.sel === '.js .intro' && /display:block/.test(r.body)));
  for (const name of ['index.html', 'en/index.html']) {
    const html = page(name);
    assert.ok(html.includes("classList.add('js')"), `${name} never adds the js class`);
    assert.ok(html.includes("contains('run')"), `${name} keeps the js class if page.js fails`);
  }
});

test('the sitemap lists both credits pages', () => {
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  for (const path of ['/credits', '/en/credits'])
    assert.ok(sitemap.includes(`<loc>https://www.eparadar.se${path}</loc>`), `${path} missing`);
});

const served = (path) => {
  const file = join(dist, decodeURIComponent(path));
  return [file, join(file, 'index.html'), `${file}.html`].some(
    (f) => existsSync(f) && !f.endsWith('/'),
  );
};

for (const p of pages) {
  test(`${p.name} links and loads only what the build has`, () => {
    for (const [, url] of p.html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
      if (url.startsWith('#')) {
        assert.ok(p.html.includes(`id="${url.slice(1)}"`), `no element for ${url}`);
      } else if (url.startsWith('/') && !url.startsWith('//')) {
        assert.ok(served(url.split(/[?#]/)[0]), `${url} is not in the build`);
      }
    }
  });
}

test('security.txt names the contact and expires within a year', () => {
  const txt = readFileSync(join(dist, '.well-known/security.txt'), 'utf8');
  assert.match(txt, /^Contact: mailto:contact@eparadar\.se$/m);
  const expires = Date.parse(txt.match(/^Expires: (.+)$/m)[1]);
  assert.ok(expires > Date.now() && expires <= Date.now() + 366 * 24 * 3600 * 1000);
});

test('the web manifest parses and its icons exist', () => {
  const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'epaRadar');
  for (const icon of manifest.icons) assert.ok(served(icon.src), `${icon.src} is missing`);
});

test('every page carries a content security policy that blocks plugins and other hosts', () => {
  for (const p of pages) {
    const csp = p.html.match(/<meta http-equiv="content-security-policy" content="([^"]+)"/)?.[1];
    assert.ok(csp, `${p.name} has no CSP`);
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  }
});

test('/u shares its own picture', () => {
  assert.ok(page('u/index.html').includes('content="https://www.eparadar.se/og-image-u.jpg"'));
});

test('vercel.json sends Permissions-Policy and frame-ancestors on every page', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const all = Object.fromEntries(
    config.headers.find((h) => h.source === '/(.*)').headers.map((h) => [h.key, h.value]),
  );
  assert.match(all['Permissions-Policy'], /geolocation=\(\)/);
  assert.match(all['Permissions-Policy'], /camera=\(\)/);
  assert.match(all['Content-Security-Policy'], /^frame-ancestors /);
});

test('every inline script that runs has its hash in the page CSP', () => {
  for (const p of pages) {
    const csp = p.html.match(/<meta http-equiv="content-security-policy" content="([^"]+)"/)[1];
    for (const [, attrs, body] of p.html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/\bsrc=|type="application\/ld\+json"/.test(attrs) || !body.trim()) continue;
      const hash = createHash('sha256').update(body).digest('base64');
      assert.ok(csp.includes(`'sha256-${hash}'`), `${p.name}: an inline script is not in the CSP`);
    }
  }
});

test('/u sends an iPhone user on to the same polare in the web app', () => {
  const html = pages.find((page) => page.name === 'u/index.html').html;
  assert.match(html, /id="web"/);
  assert.ok(html.includes('/u/${'));
});

test('the ghost button in the phone is a real button and the old switcher is gone', () => {
  for (const [name, label] of [
    ['index.html', 'Göm dig'],
    ['en/index.html', 'Hide yourself'],
  ]) {
    const html = pages.find((page) => page.name === name).html;
    assert.match(html, new RegExp(`<button[^>]*class="ctl ghost"[^>]*aria-pressed="false"`));
    assert.ok(html.includes(`aria-label="${label}"`), `${name}: no "${label}" on the ghost button`);
    assert.doesNotMatch(html, /class="vis"/, `${name}: the switcher is still there`);
    assert.doesNotMatch(
      html,
      /<div class="phone" aria-hidden/,
      `${name}: the phone hides its button`,
    );
  }
});
