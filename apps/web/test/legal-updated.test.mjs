import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const fixturePath = fileURLToPath(new URL('./legal-updated.json', import.meta.url));
const PAGES = [
  'integritetspolicy',
  'anvandarvillkor',
  'communityregler',
  'sakerhet',
  'radera-konto',
];

const read = (name) => {
  const html = readFileSync(`${dist}${name}/index.html`, 'utf8');
  const main = html.match(/<main[\s\S]*?<\/main>/)[0];
  const updated = main.match(/<p[^>]*>Senast uppdaterad: ([^<]+)<\/p>/)[1];
  const text = main
    .replace(/<p[^>]*>Senast uppdaterad:[^<]*<\/p>/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { updated, hash: createHash('sha256').update(text).digest('hex') };
};

const TODAY = new Intl.DateTimeFormat('sv-SE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Stockholm',
}).format(new Date());

const current = Object.fromEntries(PAGES.map((name) => [name, read(name)]));

if (process.env.UPDATE_LEGAL_UPDATED === '1') {
  writeFileSync(fixturePath, `${JSON.stringify(current, null, 2)}\n`);
}

const recorded = JSON.parse(readFileSync(fixturePath, 'utf8'));

for (const name of PAGES) {
  test(`/${name}: a changed text comes with a new "Senast uppdaterad" date`, () => {
    const now = current[name];
    const before = recorded[name];
    assert.ok(before, `/${name} is not in legal-updated.json`);
    if (now.hash !== before.hash && now.updated !== TODAY) {
      assert.notEqual(
        now.updated,
        before.updated,
        `the text of /${name} changed but its date is still "${now.updated}": update "updated" in the document, then run UPDATE_LEGAL_UPDATED=1 npm run test:ci --workspace apps/web`,
      );
    }
    assert.deepEqual(
      now,
      before,
      `legal-updated.json is out of date for /${name}: run UPDATE_LEGAL_UPDATED=1 npm run test:ci --workspace apps/web`,
    );
  });
}
