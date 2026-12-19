import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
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
    '404.html',
    'bekrafta/index.html',
    'testa/index.html',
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

test('/testa links to the tester group, the Play opt-in and the web app', () => {
  const html = pages.find((page) => page.name === 'testa/index.html').html;
  for (const href of [
    'https://groups.google.com/g/eparadar-testare',
    'https://play.google.com/apps/testing/com.tlxq.eparadar',
    'https://app.eparadar.se',
  ])
    assert.ok(html.includes(`href="${href}"`), `no link to ${href}`);
});

test('/u is noindex, out of the sitemap, and links to the app and /testa', () => {
  const html = pages.find((page) => page.name === 'u/index.html').html;
  assert.match(html, /<meta name="robots" content="noindex"/);
  assert.ok(html.includes('href="/testa"'));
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
