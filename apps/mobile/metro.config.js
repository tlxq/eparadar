const { getDefaultConfig } = require('expo/metro-config');

const shipsToUsers =
  process.env.APP_VARIANT === 'store' && process.env.EXPO_PUBLIC_APP_ENV === 'production';

if (shipsToUsers && !/^0x/.test(process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '')) {
  throw new Error(
    'EXPO_PUBLIC_TURNSTILE_SITE_KEY is missing or a Cloudflare test key; set the real one in the EAS environment production. Without it the app sends no valid captcha token and sign-up, login and account deletion fail for every user.',
  );
}

module.exports = getDefaultConfig(__dirname);
