import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { confirmSignOut } from '@/features/auth/confirm-sign-out';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { WEBSITE_URL } from '@/lib/app-version';
import { useAuthStore } from '@/store/auth';

const COLUMN_WIDTH = 600;

export function WebFrame({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const signedIn = useAuthStore((state) => !!state.session);

  return (
    <LinearGradient colors={[theme.gradientTop, theme.background]} style={styles.page}>
      <View style={[styles.bar, { borderBottomColor: theme.separator }]}>
        <View style={styles.barInner}>
          <Link href={signedIn ? '/profile' : WEBSITE_URL} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={signedIn ? t('web.home') : t('web.toWebsite')}
              style={styles.brand}
            >
              <Image source={require('@/assets/images/icon.png')} style={styles.mark} />
              <ThemedText type="headline">{t('common.appName')}</ThemedText>
            </Pressable>
          </Link>
          {signedIn ? (
            <Button
              label={t('auth.logOut')}
              icon="log-out-outline"
              variant="ghost"
              onPress={confirmSignOut}
            />
          ) : null}
        </View>
      </View>
      <View style={styles.column}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  barInner: {
    width: '100%',
    maxWidth: COLUMN_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 56,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 48 },
  mark: { width: 28, height: 28, borderRadius: Radius.sm },
  column: { flex: 1, width: '100%', maxWidth: COLUMN_WIDTH, alignSelf: 'center' },
});
