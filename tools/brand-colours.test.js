const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const templates = path.join(root, 'supabase/templates');

const tokens = async () => {
  const { Colors } = await import(path.join(root, 'packages/theme/src/colors.ts'));
  return Colors;
};

test('auth mails use only dark theme colours', async () => {
  const Colors = await tokens();
  const allowed = new Set(Object.values(Colors.dark).map((value) => value.toLowerCase()));
  for (const file of fs.readdirSync(templates).filter((name) => name.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(templates, file), 'utf8');
    for (const hex of html.match(/#[0-9a-fA-F]{6}\b/g) ?? []) {
      assert.ok(allowed.has(hex.toLowerCase()), `${file} uses ${hex}, not a dark theme colour`);
    }
  }
});

test('the notification colour is the brand colour', async () => {
  const Colors = await tokens();
  const app = JSON.parse(fs.readFileSync(path.join(root, 'apps/mobile/app.json'), 'utf8'));
  const [, options] = app.expo.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-notifications',
  );
  assert.strictEqual(options.color, Colors.dark.brand);
});
