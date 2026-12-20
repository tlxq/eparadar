import type { IconName } from '@eparadar/icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconTileTone = 'neutral' | 'raised' | 'brand' | 'brandSolid' | 'danger' | 'success';
type IconTileSize = 44 | 56 | 64;

type IconTileProps = {
  icon: IconName;
  tone?: IconTileTone;
  size?: IconTileSize;
  style?: StyleProp<ViewStyle>;
};

const RADIUS = { 44: Radius.md, 56: Radius.lg, 64: Radius.xl } as const;

export function IconTile({ icon, tone = 'neutral', size = 64, style }: IconTileProps) {
  const theme = useTheme();
  const colors = {
    neutral: { fill: theme.backgroundElement, ink: theme.brandOnSurface },
    raised: { fill: theme.backgroundSelected, ink: theme.brandOnSurface },
    brand: { fill: theme.brandSoft, ink: theme.brandOnSurface },
    brandSolid: { fill: theme.brand, ink: theme.brandText },
    danger: { fill: theme.dangerSoft, ink: theme.danger },
    success: { fill: theme.successSoft, ink: theme.success },
  }[tone];

  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: RADIUS[size], backgroundColor: colors.fill },
        style,
      ]}
    >
      <Icon name={icon} size={24} color={colors.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
