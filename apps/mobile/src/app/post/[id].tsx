import { type ComponentRef, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { CommentComposer } from '@/features/feed/components/comment-composer';
import { CommentList } from '@/features/feed/components/comment-list';
import { PostActionsSheet } from '@/features/feed/components/post-actions-sheet';
import { PostReactors } from '@/features/feed/components/post-reactors';
import { PostItem } from '@/features/feed/components/post-item';
import { useAddComment, useComments, usePost, usePostLive } from '@/features/feed/hooks';
import { type Post } from '@/features/feed/api';
import { loadError, t } from '@/i18n';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [selected, setSelected] = useState<Post | null>(null);
  const { data: post, isLoading, isError, refetch } = usePost(id);
  const { data: comments, isError: commentsError, refetch: refetchComments } = useComments(id);
  usePostLive(id);
  const addComment = useAddComment(id);
  const [draft, setDraft] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const showNewComment = useRef(false);

  function send() {
    const body = draft.trim();
    if (!body) return;
    addComment.mutate(body, {
      onSuccess: () => {
        setDraft('');
        showNewComment.current = true;
      },
    });
  }

  function reply(name: string) {
    setDraft((current) => (current.startsWith(`@${name} `) ? current : `@${name} ${current}`));
    input.current?.focus();
  }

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
            icon="eye-slash"
            title={t('postDetail.missingTitle')}
            message={t('postDetail.missingMessage')}
            action={{ label: t('postDetail.toFeed'), onPress: () => router.navigate('/feed') }}
          />
        ) : (
          <KeyboardAvoider style={styles.container}>
            <ScrollView
              ref={scroll}
              keyboardShouldPersistTaps="handled"
              style={styles.container}
              onContentSizeChange={() => {
                if (!showNewComment.current) return;
                showNewComment.current = false;
                scroll.current?.scrollToEnd({ animated: true });
              }}
            >
              <PostItem post={post} onMore={() => setSelected(post)} inDetail />
              <PostReactors post={post} />
              {commentsError && !comments ? (
                <ErrorState message={loadError('comments')} onRetry={refetchComments} />
              ) : comments && comments.length === 0 ? (
                <ThemedText themeColor="textSecondary" style={styles.empty}>
                  {t('comments.empty')}
                </ThemedText>
              ) : comments ? (
                <CommentList post={post} comments={comments} onReply={reply} />
              ) : null}
            </ScrollView>
            <CommentComposer
              ref={input}
              value={draft}
              onChangeText={setDraft}
              onSend={send}
              sending={addComment.isPending}
            />
          </KeyboardAvoider>
        )}
      </SafeAreaView>
      <PostActionsSheet post={selected} onClose={() => setSelected(null)} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  empty: { padding: Spacing.three },
  skeleton: { padding: Spacing.three, gap: Spacing.three },
});
