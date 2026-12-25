import { Image, StyleSheet } from 'react-native';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { useTaps } from '@/features/chat/components/use-taps';
import { t } from '@/i18n';
import { replyAccessibility } from '@/features/chat/reply';
import { QUICK_REACTION } from '@/constants/reactions';
import { Radius } from '@/constants/theme';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { IMAGE_FADE_MS } from '@/lib/app-env';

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
  onOpen: (url: string) => void;
  onDoubleTap?: () => void;
  onLongPress: () => void;
  onReply?: () => void;
}) {
  const { data: url } = useSignedUrl('chat-images', path);

  const handleTap = useTaps(
    () => url && onOpen(url),
    () => onDoubleTap?.(),
  );

  return (
    <Tappable
      accessibilityRole="imagebutton"
      accessibilityLabel={t('messageBubble.photo')}
      accessibilityHint={t('messageBubble.photoHint', { emoji: QUICK_REACTION })}
      onPress={onDoubleTap ? handleTap : () => url && onOpen(url)}
      onLongPress={onLongPress}
      {...replyAccessibility(onReply)}
    >
      {url ? (
        <Image
          fadeDuration={IMAGE_FADE_MS}
          source={{ uri: url }}
          style={[chatImageStyle, corners]}
        />
      ) : (
        <Skeleton width={IMAGE_WIDTH} height={IMAGE_HEIGHT} radius={Radius.xl} />
      )}
    </Tappable>
  );
}

export const chatImageStyle = StyleSheet.create({
  image: { width: IMAGE_WIDTH, height: IMAGE_HEIGHT, borderRadius: Radius.xl },
}).image;
