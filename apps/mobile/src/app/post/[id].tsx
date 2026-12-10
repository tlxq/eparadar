import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton } from '@/components/skeleton';
import { Radius, Spacing } from '@/constants/theme';
import { PostActionsSheet } from '@/features/feed/components/post-actions-sheet';
import { PostReactors } from '@/features/feed/components/post-reactors';
import { PostItem } from '@/features/feed/components/post-item';
import { usePost } from '@/features/feed/hooks';
import { type Post } from '@/features/feed/api';
import { loadError, t } from '@/i18n';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [selected, setSelected] = useState<Post | null>(null);
  const { data: post, isLoading, isError, refetch } = usePost(id);

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('postDetail.title')} />
        {isLoading ? (
          <View style={styles.skeleton}>
            <Skeleton width="50%" />
            <Skeleton height={260} radius={Radius.lg} />
            <Skeleton width="80%" />
          </View>
        ) : isError && !post ? (
          <ErrorState message={loadError('post')} onRetry={refetch} />
        ) : !post ? (
          <EmptyState
            icon="eye-off-outline"
            title={t('postDetail.missingTitle')}
            message={t('postDetail.missingMessage')}
            action={{ label: t('postDetail.toFeed'), onPress: () => router.navigate('/feed') }}
          />
        ) : (
          <ScrollView>
            <PostItem post={post} onMore={() => setSelected(post)} />
            <PostReactors post={post} />
          </ScrollView>
        )}
      </SafeAreaView>
      <PostActionsSheet post={selected} onClose={() => setSelected(null)} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  skeleton: { padding: Spacing.three, gap: Spacing.three },
});
