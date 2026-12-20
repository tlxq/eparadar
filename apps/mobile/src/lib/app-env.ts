export type AppEnv = 'local' | 'production';

export function readAppEnv(value: string | undefined): AppEnv {
  return value === 'local' ? value : 'production';
}

export const APP_ENV: AppEnv = readAppEnv(process.env.EXPO_PUBLIC_APP_ENV);

const pictureNow = Number(process.env.EXPO_PUBLIC_PICTURE_NOW);

export const PICTURE_NOW: number | null = pictureNow > 0 ? pictureNow : null;

export const PICTURE_RUN = PICTURE_NOW !== null;

export const IMAGE_FADE_MS = PICTURE_RUN ? 0 : undefined;
