import type { ReactElement } from 'react';
import { router } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ScreenBackground } from '@/components/screen-background';
import { t } from '@/i18n';
import { WEBSITE_URL } from '@/lib/app-version';
import { onWeb, type WebNavigator } from '@/lib/web-routes';
import { useAuthStore } from '@/store/auth';
import { ON_WEB } from '@/lib/platform';

function openWebsite() {
  Linking.openURL(WEBSITE_URL);
}

export function AppOnly() {
  const signedIn = useAuthStore((state) => !!state.session);

  return (
    <ScreenBackground style={styles.container}>
      <EmptyState
        icon="device-mobile"
        title={t('web.appOnlyTitle')}
        message={t('web.appOnlyMessage')}
        action={{ label: t('web.getApp'), icon: 'download-simple', onPress: openWebsite }}
      />
      <View style={styles.back}>
        <Button
          label={signedIn ? t('web.home') : t('web.toWebsite')}
          icon="arrow-left"
          variant="ghost"
          onPress={() => (signedIn ? router.navigate('/profile') : openWebsite())}
        />
      </View>
    </ScreenBackground>
  );
}

type ScreenLayout = (props: { route: { name: string }; children: ReactElement }) => ReactElement;

export function webScreenLayout(navigator: WebNavigator): ScreenLayout | undefined {
  if (!ON_WEB) return undefined;
  return function WebScreen({ route, children }) {
    return onWeb(navigator, route.name) ? children : <AppOnly />;
  };
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  back: { alignItems: 'center' },
});
