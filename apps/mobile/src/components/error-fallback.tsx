import { useEffect } from 'react';
import { Icon } from '@/components/icon';
import * as SplashScreen from 'expo-splash-screen';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { reportError } from '@/lib/crash-reports';
import { reloadForNewVersion } from '@/lib/new-version';
import { signedInHome } from '@/lib/web-return';

type ErrorFallbackProps = {
  error: Error;
  retry: () => Promise<void>;
};

export function ErrorFallback({ error, retry }: ErrorFallbackProps) {
  const theme = useTheme();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!reloadForNewVersion(error)) reportError(error);
  }, [error]);

  const goHome = () => {
    router.replace(signedInHome());
    return retry();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.icon, { backgroundColor: `${theme.danger}1F` }]}>
        <Icon name="wrench" size={24} color={theme.danger} />
      </View>
      <ThemedText type="subtitle" style={styles.center}>
        {t('crash.title')}
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.center}>
        {t('crash.body')}
      </ThemedText>
      <View style={styles.button}>
        <Button label={t('common.retry')} icon="arrow-clockwise" onPress={() => retry()} />
        <Button label={t('crash.home')} variant="secondary" onPress={goHome} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch', gap: Spacing.two },
});
