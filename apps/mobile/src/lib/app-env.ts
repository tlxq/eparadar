export type AppEnv = 'local' | 'staging' | 'production';

export function readAppEnv(value: string | undefined): AppEnv {
  return value === 'local' || value === 'staging' ? value : 'production';
}

export const APP_ENV: AppEnv = readAppEnv(process.env.EXPO_PUBLIC_APP_ENV);
