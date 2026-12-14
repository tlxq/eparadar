import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ScreenBackground } from '@/components/screen-background';
import { t } from '@/i18n';

export default function NotFoundScreen() {
  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.center} edges={['top', 'bottom']}>
        <EmptyState
          icon="map-pin"
          title={t('notFound.title')}
          message={t('notFound.message')}
          action={{ label: t('notFound.toStart'), onPress: () => router.replace('/') }}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
});
