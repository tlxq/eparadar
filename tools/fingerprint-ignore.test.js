const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { normalizeOptionsAsync } = require('@expo/fingerprint/build/Options');
const { isIgnoredPathWithMatchObjects } = require('@expo/fingerprint/build/utils/Path');

const mobile = path.join(__dirname, '..', 'apps', 'mobile');
const pkg = '../../node_modules/@react-native-masked-view/masked-view/android';

const ignored = async (file) => {
  const { ignorePathMatchObjects } = await normalizeOptionsAsync(mobile, { silent: true });
  return isIgnoredPathWithMatchObjects(file, ignorePathMatchObjects);
};

test('library manifests a local Gradle build rewrites stay out of the fingerprint', async () => {
  assert.strictEqual(await ignored(`${pkg}/src/main/AndroidManifest.xml`), true);
});

test('library native code still counts in the fingerprint', async () => {
  assert.strictEqual(await ignored(`${pkg}/build.gradle`), false);
  assert.strictEqual(
    await ignored(`${pkg}/src/main/java/org/reactnative/maskedview/RNCMaskedView.java`),
    false,
  );
});
