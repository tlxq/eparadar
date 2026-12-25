import { Image, type ImageProps } from 'expo-image';

import { PHOTO_FADE_MS } from '@/lib/app-env';

type PhotoProps = Omit<ImageProps, 'source' | 'transition' | 'cachePolicy'> & {
  url: string;
  cacheKey?: string | null;
};

export function Photo({ url, cacheKey, contentFit = 'cover', ...rest }: PhotoProps) {
  return (
    <Image
      {...rest}
      source={{ uri: url, cacheKey: cacheKey ?? undefined }}
      contentFit={contentFit}
      transition={PHOTO_FADE_MS}
      cachePolicy="disk"
    />
  );
}
