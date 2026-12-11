export const PICTURE_RUN = process.env.EXPO_PUBLIC_PICTURE_RUN === '1';

const pictureNow = Number(process.env.EXPO_PUBLIC_PICTURE_NOW);
export const PICTURE_NOW: number | null =
  PICTURE_RUN && Number.isFinite(pictureNow) && pictureNow > 0 ? pictureNow : null;
