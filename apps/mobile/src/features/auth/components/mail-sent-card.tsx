import { Icon } from '@/components/icon';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button } from '@/components/button';
import { showToast } from '@/store/toast';
import { openMailApp } from '@/features/auth/open-mail-app';
import { ON_WEB } from '@/lib/platform';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function MailSentCard({ email, action }: { email: string; action: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.icon, { backgroundColor: theme.brand }]}>
        <Icon name="envelope-simple" size={24} color={theme.brandText} />
      </View>
      <View style={styles.text}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('auth.mailSentTo')}
        </ThemedText>
        <ThemedText type="headline" selectable numberOfLines={1} adjustsFontSizeToFit>
          {email}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('auth.checkSpam', { action })}
        </ThemedText>
        {ON_WEB ? null : (
          <Button
            label={t('auth.openMailApp')}
            variant="secondary"
            onPress={async () => {
              if (!(await openMailApp())) showToast({ message: t('auth.noMailApp') });
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: Spacing.one },
});
