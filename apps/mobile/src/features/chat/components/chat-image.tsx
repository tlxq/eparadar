import { useRef, type RefObject } from 'react';
import { StyleSheet, type HostInstance } from 'react-native';
import { Photo } from '@/components/photo';
import { PhotoFailed } from '@/components/photo-failed';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { useTaps } from '@/features/chat/components/use-taps';
import { t } from '@/i18n';
import { replyAccessibility } from '@/features/chat/reply';
import { QUICK_REACTION } from '@/constants/reactions';
import { Radius } from '@/constants/theme';
import { useSignedPhoto } from '@/hooks/use-signed-url';

const IMAGE_WIDTH = 220;

const IMAGE_HEIGHT = 165;

export function ChatImage({
  path,
  corners,
  onOpen,
  onDoubleTap,
  onLongPress,
  onReply,
}: {
  path: string;
  corners: object;
  onOpen: (url: string, from: RefObject<HostInstance | null>) => void;
  onDoubleTap?: () => void;
  onLongPress: () => void;
  onReply?: () => void;
}) {
  const image = useSignedPhoto('chat-images', path);
  const url = image.url;
  const ref = useRef<HostInstance>(null);

  const handleTap = useTaps(
    () => url && onOpen(url, ref),
    () => onDoubleTap?.(),
  );

  return (
    <Tappable
      ref={ref}
      accessibilityRole="imagebutton"
      accessibilityLabel={t('messageBubble.photo')}
      accessibilityHint={t('messageBubble.photoHint', { emoji: QUICK_REACTION })}
      onPress={onDoubleTap ? handleTap : () => url && onOpen(url, ref)}
      onLongPress={onLongPress}
      {...replyAccessibility(onReply)}
    >
      {url ? (
        <Photo
          url={url}
          cacheKey={path}
          failure="box"
          onRetry={image.retry}
          style={[chatImageStyle, corners]}
        />
      ) : image.state === 'failed' ? (
        <PhotoFailed onRetry={image.retry} style={[chatImageStyle, corners]} />
      ) : (
        <Skeleton width={IMAGE_WIDTH} height={IMAGE_HEIGHT} radius={Radius.xl} />
      )}
    </Tappable>
  );
}

export const chatImageStyle = StyleSheet.create({
  image: { width: IMAGE_WIDTH, height: IMAGE_HEIGHT, borderRadius: Radius.xl },
}).image;
