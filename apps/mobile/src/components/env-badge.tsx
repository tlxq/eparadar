import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { ActionSheet } from '@/components/action-sheet';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  canSwitchTestUser,
  TEST_USER_PASSWORD,
  TEST_USERS,
  type TestUser,
} from '@/features/dev/test-users';
import { useTheme } from '@/hooks/use-theme';
import { signIn } from '@/features/auth/api';
import { APP_ENV, type AppEnv } from '@/lib/app-env';
import { isCaptchaCancelled } from '@/lib/captcha';
import { getErrorMessage } from '@/lib/errors';
import { stopLocationSharingQuietly } from '@/lib/location-task';
import { useAuthStore } from '@/store/auth';
import { showToast } from '@/store/toast';

type EnvBadgeProps = { env?: AppEnv; dev?: boolean };

export function EnvBadge({ env = APP_ENV, dev = __DEV__ }: EnvBadgeProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const email = useAuthStore((state) => state.session?.user.email);
  const [open, setOpen] = useState(false);

  if (env === 'production') return null;

  const switcher = canSwitchTestUser(env, dev);

  async function switchTo(user: TestUser) {
    try {
      await stopLocationSharingQuietly();
      await signIn(user.email, TEST_USER_PASSWORD);
    } catch (err) {
      if (isCaptchaCancelled(err)) return;
      showToast({
        message: t('testUsers.signInFailed', {
          name: user.displayName,
          error: getErrorMessage(err),
        }),
        tone: 'error',
      });
    }
  }

  return (
    <>
      <View
        pointerEvents={switcher ? 'box-none' : 'none'}
        style={[styles.layer, { height: insets.top }]}
      >
        <Pressable
          accessibilityRole="button"
          disabled={!switcher}
          onLongPress={() => setOpen(true)}
          accessibilityLabel={t('testUsers.badge')}
          accessibilityHint={switcher ? t('testUsers.hint') : undefined}
          style={[styles.pill, { backgroundColor: theme.backgroundSelected }]}
        >
          <Ionicons name="laptop-outline" size={12} color={theme.textSecondary} />
          <ThemedText type="small" themeColor="textSecondary">
            {t('testUsers.badgeText')}
          </ThemedText>
        </Pressable>
      </View>
      {switcher ? (
        <ActionSheet
          visible={open}
          title={t('testUsers.title')}
          onClose={() => setOpen(false)}
          actions={TEST_USERS.map((user) => ({
            label: user.displayName,
            icon: 'person-outline',
            disabled: user.email === email,
            hint: user.email === email ? t('testUsers.current') : `@${user.username}`,
            onPress: () => switchTo(user),
          }))}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: '50%',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: Spacing.four,
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.pill,
    opacity: 0.9,
  },
});
