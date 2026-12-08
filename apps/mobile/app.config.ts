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

export default ({ config }: ConfigContext): ExpoConfig => {
  const isStore = process.env.APP_VARIANT === 'store';
  const shipsToUsers =
    process.env.EAS_BUILD === 'true' || process.env.EXPO_PUBLIC_APP_ENV === 'production';
  const siteKey = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';
  if (isStore && shipsToUsers && !/^0x/.test(siteKey)) {
    throw new Error(
      'EXPO_PUBLIC_TURNSTILE_SITE_KEY is missing or a Cloudflare test key; set the real one in the EAS environment production. Without it the app sends no valid captcha token and sign-up, login and account deletion fail for every user.',
    );
  }
  const packageName = isStore ? STORE_PACKAGE : DEV_PACKAGE;
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile;

  return {
    ...config,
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
      adaptiveIcon: isStore
        ? config.android?.adaptiveIcon
        : {
            ...config.android?.adaptiveIcon,
            backgroundColor: '#0B2A14',
            backgroundImage: './assets/images/dev/android-icon-background.png',
          },
      googleServicesFile: hasAndroidClient(googleServicesFile, packageName)
        ? googleServicesFile
        : undefined,
    },
  } as ExpoConfig;
};
