import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { APP_ENV, type AppEnv } from '@/lib/app-env';

const LABELS = {
  local: { text: 'Lokal', icon: 'laptop-outline' },
  staging: { text: 'Staging', icon: 'flask-outline' },
} as const;

export function EnvBadge({ env = APP_ENV }: { env?: AppEnv }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  if (env === 'production') return null;
  const label = LABELS[env];

  return (
    <View pointerEvents="none" style={[styles.layer, { height: insets.top }]}>
      <View
        accessibilityLabel={`Databas: ${label.text}`}
        style={[styles.pill, { backgroundColor: theme.backgroundSelected }]}
      >
        <Ionicons name={label.icon} size={12} color={theme.textSecondary} />
        <ThemedText type="small" themeColor="textSecondary">
          {label.text}
        </ThemedText>
      </View>
    </View>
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
