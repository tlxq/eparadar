import { afterEach, describe, expect, it } from '@jest/globals';
import type { ConfigContext, ExpoConfig } from 'expo/config';

import appConfig from '../../../app.config';
import appJson from '../../../app.json';

const FIREBASE = ['@react-native-firebase/app', '@react-native-firebase/crashlytics'];

function build(googleServicesFile: string): ExpoConfig {
  process.env.GOOGLE_SERVICES_JSON = googleServicesFile;
  return appConfig({ config: appJson.expo } as unknown as ConfigContext);
}

describe('app config', () => {
  afterEach(() => {
    delete process.env.GOOGLE_SERVICES_JSON;
  });

  it('adds Firebase to a build whose package is in the Firebase file', () => {
    const config = build('./src/lib/__tests__/fixtures/firebase-android.json');

    expect(config.android?.googleServicesFile).toBeDefined();
    expect(config.plugins).toEqual(expect.arrayContaining(FIREBASE));
  });

  it('leaves Firebase out of a build without the file', () => {
    const config = build('./missing-google-services.json');

    expect(config.android?.googleServicesFile).toBeUndefined();
    expect(config.plugins).toEqual(appJson.expo.plugins);
  });
});
