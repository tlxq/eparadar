export type AppEnv = 'local' | 'production';

export function readAppEnv(value: string | undefined): AppEnv {
  return value === 'local' ? value : 'production';
}

export const APP_ENV: AppEnv = readAppEnv(process.env.EXPO_PUBLIC_APP_ENV);
