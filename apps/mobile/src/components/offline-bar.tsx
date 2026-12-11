import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useIsOnline } from '@/hooks/use-is-online';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export function OfflineBar() {
  const theme = useTheme();
  const online = useIsOnline();

  useEffect(() => {
    if (!online && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(t('offline.label'));
    }
  }, [online]);

  if (online) return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel={t('offline.label')}
      accessibilityLiveRegion="polite"
      style={[styles.pill, { backgroundColor: theme.backgroundSelected }]}
    >
      <Ionicons name="cloud-offline-outline" size={18} color={theme.text} />
      <ThemedText type="small">{t('offline.bar')}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    boxShadow: Shadow.md,
  },
});
