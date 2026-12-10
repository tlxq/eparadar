import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, Typography } from '@/constants/theme';

export const TAB_BAR_HEIGHT = 64;

export function useTabItemHeight() {
  const { fontScale } = useWindowDimensions();
  return TAB_BAR_HEIGHT + Math.max(0, fontScale - 1) * Typography.tabLabel.lineHeight;
}

export function useTabBarHeight() {
  return useTabItemHeight() + useSafeAreaInsets().bottom;
}

export function useTabBarInset() {
  return useTabBarHeight() + Spacing.three;
}

export function useTabContentStyle({ fab = false }: { fab?: boolean } = {}) {
  const inset = useTabBarInset();
  return { paddingBottom: fab ? inset + Spacing.six : inset };
}
