import type { ReactElement } from 'react';
import { router } from 'expo-router';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { GET_APP_URL } from '@/lib/app-version';
import { onWeb, type WebNavigator } from '@/lib/web-routes';
import { useAuthStore } from '@/store/auth';

function openStore() {
  Linking.openURL(GET_APP_URL);
}

function AppOnly() {
  const signedIn = useAuthStore((state) => !!state.session);

  return (
    <ScreenBackground style={styles.container}>
      <EmptyState
        icon="phone-portrait-outline"
        title={t('web.appOnlyTitle')}
        message={t('web.appOnlyMessage')}
        action={{ label: t('web.getApp'), icon: 'download-outline', onPress: openStore }}
      />
      <View style={styles.back}>
        <Button
          label={signedIn ? t('web.home') : t('web.toStart')}
          icon="arrow-back"
          variant="ghost"
          onPress={() => router.navigate(signedIn ? '/profile' : '/')}
        />
      </View>
    </ScreenBackground>
  );
}

export function NoAccountYet() {
  if (Platform.OS !== 'web') return null;
  return (
    <ThemedText
      type="small"
      themeColor="textSecondary"
      style={styles.noAccount}
      accessibilityRole="link"
      onPress={openStore}
    >
      {t('web.noAccount')}{' '}
      <ThemedText type="smallBold" themeColor="brandOnSurface">
        {t('web.getApp')}
      </ThemedText>
    </ThemedText>
  );
}

type ScreenLayout = (props: { route: { name: string }; children: ReactElement }) => ReactElement;

export function webScreenLayout(navigator: WebNavigator): ScreenLayout | undefined {
  if (Platform.OS !== 'web') return undefined;
  return function WebScreen({ route, children }) {
    return onWeb(navigator, route.name) ? children : <AppOnly />;
  };
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  back: { alignItems: 'center' },
  noAccount: { alignSelf: 'center', textAlign: 'center', paddingVertical: Spacing.twoHalf },
});
