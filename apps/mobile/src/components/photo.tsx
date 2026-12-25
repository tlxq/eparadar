import { useState } from 'react';
import { Image, type ImageProps } from 'expo-image';

import { PhotoFailed } from '@/components/photo-failed';
import { PHOTO_FADE_MS } from '@/lib/app-env';

type PhotoProps = Omit<ImageProps, 'source' | 'transition' | 'cachePolicy'> & {
  url: string;
  cacheKey?: string | null;
  memoryOnly?: boolean;
  fade?: boolean;
  failure?: 'box' | 'compact';
  onRetry?: () => void;
};

export function Photo({
  url,
  cacheKey,
  memoryOnly = false,
  fade = true,
  contentFit = 'cover',
  failure,
  onRetry,
  onError,
  style,
  ...rest
}: PhotoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  if (failure && failedUrl === url) {
    return (
      <PhotoFailed
        compact={failure === 'compact'}
        style={style as never}
        onRetry={() => {
          setFailedUrl(null);
          setAttempt((count) => count + 1);
          onRetry?.();
        }}
      />
    );
  }

  return (
    <Image
      {...rest}
      key={attempt}
      style={style}
      source={{ uri: url, cacheKey: cacheKey ?? undefined }}
      contentFit={contentFit}
      transition={fade ? PHOTO_FADE_MS : 0}
      cachePolicy={memoryOnly ? 'memory' : 'disk'}
      onError={(event) => {
        setFailedUrl(url);
        onError?.(event);
      }}
    />
  );
}
