import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type HangRowProps = {
  title: string;
  subtitle: string;
  icon: string;
  trailing?: string | null;
  onPress: () => void;
};

export function HangRow({ title, subtitle, icon, trailing, onPress }: HangRowProps) {
  const theme = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={subtitle || null}
      accessibilityLabel={[title, subtitle].filter(Boolean).join(' · ')}
      leading={
        <View style={[styles.icon, { backgroundColor: theme.backgroundElement }]}>
          <SvgXml xml={icon} width={24} height={24} />
        </View>
      }
      trailing={
        trailing ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {trailing}
          </ThemedText>
        ) : null
      }
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  icon: {
    width: Spacing.fiveHalf,
    height: Spacing.fiveHalf,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
