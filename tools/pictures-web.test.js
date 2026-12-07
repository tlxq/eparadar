const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { listPages, slugOf, indexHtml } = require('./pictures-web');

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

test('listPages finds every index.html in the build, nested ones too', () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-web-'));
  made.push(dist);
  for (const f of ['index.html', 'integritetspolicy/index.html', 'en/index.html', 'sitemap.xml']) {
    fs.mkdirSync(path.dirname(path.join(dist, f)), { recursive: true });
    fs.writeFileSync(path.join(dist, f), '');
  }
  assert.deepStrictEqual(listPages(dist), ['/', '/en/', '/integritetspolicy/']);
});

test('slugOf makes a file name from a page path', () => {
  assert.strictEqual(slugOf('/'), 'index');
  assert.strictEqual(slugOf('/en/'), 'en');
  assert.strictEqual(slugOf('/a/b/'), 'a-b');
});

test('indexHtml lists both widths of every page', () => {
  const html = indexHtml('chore/x', [
    { page: '/en/', phone: 'en-phone.png', desktop: 'en-desktop.png' },
  ]);
  assert.match(html, /en-phone\.png/);
  assert.match(html, /en-desktop\.png/);
});
