import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

const STORE_PACKAGE = 'com.tlxq.eparadar';
const DEV_PACKAGE = `${STORE_PACKAGE}.dev`;

function hasAndroidClient(file: string | undefined, packageName: string): boolean {
  if (!file) return false;
  const path = resolve(__dirname, file);
  if (!existsSync(path)) return false;
  const json = JSON.parse(readFileSync(path, 'utf8')) as {
    client?: { client_info?: { android_client_info?: { package_name?: string } } }[];
  };
  return (json.client ?? []).some(
    (client) => client.client_info?.android_client_info?.package_name === packageName,
  );
}

function checkSupabaseKey() {
  if (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error(
      'EXPO_PUBLIC_SUPABASE_ANON_KEY is no longer read: put the publishable key (sb_publishable_...) in EXPO_PUBLIC_SUPABASE_KEY instead',
    );
  }
  const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
  if (key && !key.startsWith('sb_publishable_')) {
    throw new Error(
      'EXPO_PUBLIC_SUPABASE_KEY must be a publishable key (sb_publishable_...): the edge functions refuse the legacy anon key',
    );
  }
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const isStore = process.env.APP_VARIANT === 'store';
  checkSupabaseKey();
  const packageName = isStore ? STORE_PACKAGE : DEV_PACKAGE;
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile;
  const hasFirebase = hasAndroidClient(googleServicesFile, packageName);
  const {
    codeSigningCertificate: _cert,
    codeSigningMetadata: _meta,
    ...unsignedUpdates
  } = config.updates ?? {};

  return {
    ...config,
    updates: isStore ? config.updates : unsignedUpdates,
    name: isStore ? config.name : `${config.name} Dev`,
    icon: isStore ? config.icon : './assets/images/dev/icon.png',
    ios: {
      ...config.ios,
      bundleIdentifier: packageName,
      icon: isStore ? config.ios?.icon : './assets/images/dev/icon.png',
    },
    android: {
      ...config.android,
      package: packageName,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            { scheme: 'https', host: 'www.eparadar.se', pathPrefix: '/u/' },
            { scheme: 'https', host: 'www.eparadar.se', path: '/bekrafta' },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
      adaptiveIcon: isStore
        ? config.android?.adaptiveIcon
        : {
            ...config.android?.adaptiveIcon,
            backgroundColor: '#0B2A14',
            backgroundImage: './assets/images/dev/android-icon-background.png',
          },
      googleServicesFile: hasFirebase ? googleServicesFile : undefined,
    },
    plugins: hasFirebase
      ? [
          ...(config.plugins ?? []),
          '@react-native-firebase/app',
          '@react-native-firebase/crashlytics',
        ]
      : config.plugins,
  } as ExpoConfig;
};
