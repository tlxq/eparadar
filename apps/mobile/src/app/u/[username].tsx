import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Loader } from '@/components/loader';
import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { findPolare } from '@/features/friends/api';
import { isUsername, normalizeUsername } from '@/features/friends/polare-link';
import { dismissOr } from '@/lib/navigation';
import { t } from '@/i18n';
import { getErrorMessage } from '@/lib/errors';

export default function PolareLinkScreen() {
  const params = useLocalSearchParams<{ username: string }>();
  const username = normalizeUsername(params.username ?? '');
  const valid = isUsername(username);
  const query = useQuery({
    queryKey: ['findPolare', username],
    queryFn: () => findPolare(username),
    enabled: valid,
    retry: false,
  });

  if (query.data) return <Redirect href={`/person/${query.data.id}`} />;

  let body;
  if (valid && query.isPending) body = <Loader size={32} />;
  else if (query.isError)
    body = <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch} />;
  else
    body = (
      <EmptyState
        icon="user"
        title={t('addFriend.notFound', { username })}
        message={t('addFriend.notFoundMessage')}
        action={{
          label: t('addFriend.searchAgain'),
          onPress: () => router.replace('/friends/add'),
        }}
      />
    );

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ModalHeader
          title={t('words.addFriend')}
          leading="close"
          onClose={() => dismissOr('/friends')}
        />
        <View style={styles.body}>{body}</View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
