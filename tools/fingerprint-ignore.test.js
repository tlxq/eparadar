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

test('native folders stay out of the fingerprint without git, as on the EAS build server', async () => {
  const gitDir = process.env.GIT_DIR;
  process.env.GIT_DIR = path.join(mobile, 'no-git');
  try {
    const { useCNGForPlatforms } = await normalizeOptionsAsync(mobile, { silent: true });
    assert.deepStrictEqual(useCNGForPlatforms, { android: true, ios: true });
  } finally {
    if (gitDir === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = gitDir;
  }
});
