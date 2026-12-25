import { useState } from 'react';
import { Icon } from '@/components/icon';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Photo } from '@/components/photo';
import { PhotoFailed } from '@/components/photo-failed';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { PostItem } from '@/features/feed/components/post-item';
import { usePostActions } from '@/features/feed/components/post-actions-sheet';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import type { Post } from '@/features/feed/api';
import { useSignedPhoto } from '@/hooks/use-signed-url';

const COLUMNS = 3;
const GAP = Spacing.one;

function useTileSize() {
  const { width } = useWindowDimensions();
  return Math.floor((width - Spacing.three * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
}

export function PostGrid({ posts }: { posts: Post[] }) {
  const theme = useTheme();
  const size = useTileSize();
  const [open, setOpen] = useState<Post | null>(null);

  return (
    <>
      <View style={styles.grid}>
        {posts.map((post) => (
          <Tappable
            key={post.id}
            accessibilityLabel={
              post.body ? t('postGrid.post', { body: post.body }) : t('postGrid.photoPost')
            }
            onPress={() => setOpen(post)}
            style={[
              styles.tile,
              { width: size, height: size, backgroundColor: theme.backgroundElement },
            ]}
          >
            <TileContent post={post} />
            {post.car ? (
              <View style={[styles.carBadge, { backgroundColor: theme.scrimSurface }]}>
                <Icon name="car-profile" size={16} color={theme.onScrim} />
              </View>
            ) : null}
          </Tappable>
        ))}
      </View>
      <PostSheet post={open} onClose={() => setOpen(null)} />
    </>
  );
}

function TileContent({ post }: { post: Post }) {
  const image = useSignedPhoto('post-images', post.image_url);
  if (image.state === 'ready') {
    return (
      <Photo
        url={image.url}
        cacheKey={post.image_url}
        failure="compact"
        onRetry={image.retry}
        style={StyleSheet.absoluteFill}
      />
    );
  }
  if (post.image_url && !post.body && image.state === 'failed') {
    return <PhotoFailed compact onRetry={image.retry} style={StyleSheet.absoluteFill} />;
  }
  if (post.image_url && image.state === 'pending') return null;
  return (
    <ThemedText type="caption" numberOfLines={5} style={styles.tileText}>
      {post.body}
    </ThemedText>
  );
}

export function PostGridSkeleton() {
  const size = useTileSize();
  return (
    <View style={styles.grid}>
      {Array.from({ length: COLUMNS * 2 }, (_, index) => (
        <Skeleton key={index} width={size} height={size} radius={Radius.md} />
      ))}
    </View>
  );
}

function PostSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const userId = useUserId();
  const actionsFor = usePostActions();
  return (
    <ActionSheet
      visible={!!post}
      onClose={onClose}
      header={post ? <PostItem post={post} /> : null}
      title={post && post.author_id === userId ? t('postActions.mine') : undefined}
      actions={post ? actionsFor(post) : []}
    />
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    paddingHorizontal: Spacing.three,
  },
  tile: { borderRadius: Radius.md, overflow: 'hidden', padding: Spacing.two },
  tileText: { flexShrink: 1 },
  carBadge: {
    position: 'absolute',
    right: Spacing.one,
    bottom: Spacing.one,
    width: 18,
    height: 18,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
