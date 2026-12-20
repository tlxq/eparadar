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
  const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

  afterEach(() => {
    delete process.env.GOOGLE_SERVICES_JSON;
    delete process.env.APP_VARIANT;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    process.env.EXPO_PUBLIC_SUPABASE_KEY = key;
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

  it('refuses a legacy anon key, which the edge functions answer with 401', () => {
    process.env.EXPO_PUBLIC_SUPABASE_KEY = 'legacy-anon-key';

    expect(() => build('./missing-google-services.json')).toThrow('publishable key');
  });

  it('refuses the old variable name so a stale EAS or Vercel value cannot ship', () => {
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'legacy-anon-key';

    expect(() => build('./missing-google-services.json')).toThrow('EXPO_PUBLIC_SUPABASE_KEY');
  });

  it('signs updates only in the store build, since Metro cannot sign a dev manifest', () => {
    const dev = build('./missing-google-services.json');
    process.env.APP_VARIANT = 'store';
    const store = build('./missing-google-services.json');

    expect(dev.updates).toEqual({ url: appJson.expo.updates.url });
    expect(store.updates).toEqual(appJson.expo.updates);
  });

  it('builds a store config without a key, as the OTA fingerprint does', () => {
    process.env.APP_VARIANT = 'store';
    delete process.env.EXPO_PUBLIC_SUPABASE_KEY;

    expect(() => build('./missing-google-services.json')).not.toThrow();
  });
});
