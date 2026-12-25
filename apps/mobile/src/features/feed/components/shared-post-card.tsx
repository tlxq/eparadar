import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { replyAccessibility } from '@/features/chat/reply';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { carLabel } from '@/features/feed/components/post-item';
import { SIGNED_URL_REFRESH_MS } from '@/lib/queryClient';
import { usePost } from '@/features/feed/hooks';
import { useTheme } from '@/hooks/use-theme';
import { IMAGE_FADE_MS } from '@/lib/app-env';

const CARD_WIDTH = 230;

export function SharedPostCard({
  postId,
  onLongPress,
  onReply,
}: {
  postId: string;
  onLongPress: () => void;
  onReply?: () => void;
}) {
  const theme = useTheme();
  const { data: post, isLoading } = usePost(postId, SIGNED_URL_REFRESH_MS);

  if (isLoading) {
    return <Skeleton width={CARD_WIDTH} height={190} radius={Radius.lg} />;
  }

  if (!post) {
    return (
      <Tappable
        accessibilityLabel={t('sharedPost.gone')}
        onLongPress={onLongPress}
        {...replyAccessibility(onReply)}
        style={[styles.card, styles.gone, { backgroundColor: theme.backgroundElement }]}
      >
        <Icon name="eye-slash" size={20} color={theme.textSecondary} />
        <ThemedText type="caption" themeColor="textSecondary" style={styles.goneText}>
          {t('sharedPost.gone')}
        </ThemedText>
      </Tappable>
    );
  }

  const name = post.author?.display_name ?? t('words.unknownUser');
  const car = carLabel(post.car);

  return (
    <Tappable
      accessibilityLabel={t('sharedPost.label', { name })}
      onPress={() => router.push(`/post/${post.id}`)}
      onLongPress={onLongPress}
      {...replyAccessibility(onReply)}
      style={[styles.card, { backgroundColor: theme.backgroundElement }]}
    >
      {post.image_signed_url ? (
        <Image
          fadeDuration={IMAGE_FADE_MS}
          source={{ uri: post.image_signed_url }}
          style={styles.image}
        />
      ) : null}
      <View style={styles.body}>
        <View style={styles.author}>
          <Avatar name={name} avatarPath={post.author?.avatar_url} size={20} />
          <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
            {name}
          </ThemedText>
        </View>
        {car ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {car}
          </ThemedText>
        ) : null}
        {post.body ? (
          <ThemedText type="small" numberOfLines={2}>
            {post.body}
          </ThemedText>
        ) : null}
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: { width: CARD_WIDTH, borderRadius: Radius.lg, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 4 / 3 },
  body: { padding: Spacing.two, gap: Spacing.half },
  author: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: { flex: 1 },
  gone: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three },
  goneText: { flex: 1 },
});
