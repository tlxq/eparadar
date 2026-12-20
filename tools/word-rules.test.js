const { test } = require('node:test');
const assert = require('node:assert');
const { ESLint } = require('eslint');
const json = require('@eslint/json').default;
const { jsonText, restrictedSyntax } = require('./word-rules.cjs');

const lint = async (value) => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ['**/*.json'],
        plugins: { json },
        language: 'json/json',
        rules: { 'no-restricted-syntax': ['error', ...restrictedSyntax(jsonText)] },
      },
    ],
  });
  const [result] = await eslint.lintText(JSON.stringify({ key: value, position: 'plats' }), {
    filePath: 'sv.json',
  });
  return result.messages.map((m) => m.message);
};

const banned = [
  'Din position',
  'Positionen visas',
  'Spökläge',
  'Dela min plats nu',
  'Slå på Gömd',
  'Spärra honom',
  'Godkänn',
  'Avvisa',
  'Notifikationer',
  'Sekretess',
  'Skicka mail',
  'Din email',
  'Din avatar',
  'Lägg ner mobilen',
  'Enheten är ny',
  'Försök igen',
  'Kärran',
  'Dina kompisar',
  'Posta något',
  'Ditt post',
  'Placera pinnen',
  'Släpp här',
  'En spot',
  'Ett bygge',
  'Vi pingar dig',
  'Hej!',
  'Gör det just nu',
  'När du vill',
  'När som helst',
  'Kolla "hej"',
  'Sparar …',
  'Sparar...',
  'Inte ännu',
  'Håll inne',
  'Det funkar',
  'Det gick inte att spara',
  'Pinnen ligger här',
  'OK',
  'Ja',
  'nej',
];

const fine = [
  'Du behöver bekräfta din e-post',
  'Skickar ett mejl',
  'Skräpposten',
  'Genom att skapa ett konto godkänner du',
  'Vi skickar {{email}}',
  'Bilden på {{post}}',
  'Sparar…',
  'Inlägget är borta',
  'Ställe',
  'Kunde inte spara',
  'Fungerar',
  'Postnummer',
  'Posttid',
  'Ja, tack du',
  'Telefonen',
  'Bygger på',
  'Mobilnummer',
  'Spotify',
  'Polare',
  'Beställ',
];

test('each banned word is caught with its replacement', async () => {
  for (const text of banned) {
    assert.ok((await lint(text)).length > 0, `not caught: ${text}`);
  }
});

test('words that are fine in their own sense are left alone', async () => {
  for (const text of fine) {
    assert.deepStrictEqual(await lint(text), [], `false hit: ${text}`);
  }
});

test('a key is not text', async () => {
  assert.deepStrictEqual(await lint('plats'), []);
});

test('the message names the right word', async () => {
  assert.deepStrictEqual(await lint('Din position'), [
    'Use "plats", not "position" (docs/ux.md › Words)',
  ]);
});
