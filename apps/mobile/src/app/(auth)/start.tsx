import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { NoAccountYet } from '@/components/app-only';
import { Button } from '@/components/button';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';

export default function StartScreen() {
  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container}>
        <View style={styles.hero}>
          {Platform.OS === 'web' ? null : (
            <Image
              source={require('@/assets/images/icon.png')}
              accessibilityRole="image"
              accessibilityLabel={t('common.appName')}
              style={styles.mark}
            />
          )}
          <ThemedText type="title" accessibilityRole="header" style={styles.center}>
            {t('common.appName')}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            {t('start.tagline')}
          </ThemedText>
        </View>
        <View style={styles.footer}>
          {Platform.OS === 'web' ? null : (
            <Button label={t('auth.signUp')} onPress={() => router.push('/(auth)/sign-up')} />
          )}
          <Button
            label={t('auth.logIn')}
            variant={Platform.OS === 'web' ? 'primary' : 'secondary'}
            onPress={() => router.push('/(auth)/login')}
          />
          <NoAccountYet />
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  mark: { width: 96, height: 96, borderRadius: Radius.lg, marginBottom: Spacing.two },
  center: { textAlign: 'center' },
  footer: { gap: Spacing.two, paddingHorizontal: Spacing.four, paddingBottom: Spacing.three },
});
