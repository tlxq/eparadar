import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing, Typography } from '@/constants/theme';
import { useTabItemHeight } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { tapHaptic } from '@/lib/haptics';

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const itemHeight = useTabItemHeight();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          backgroundColor: theme.tabBar,
          borderTopColor: theme.separator,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        if (StyleSheet.flatten(options.tabBarItemStyle)?.display === 'none') return null;
        const focused = state.index === index;
        const color = focused ? theme.brandOnSurface : theme.textSecondary;
        const label = typeof options.title === 'string' ? options.title : route.name;
        const badge = options.tabBarBadge;

        function onPress() {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            tapHaptic();
            navigation.navigate(route.name, route.params);
          }
        }

        return (
          <Pressable
            key={route.key}
            testID={`tab-${route.name}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            onPress={onPress}
            style={({ pressed }) => [
              styles.item,
              { height: itemHeight },
              pressed && Pressed.content,
            ]}
          >
            <View
              style={[styles.pill, { backgroundColor: focused ? theme.brandSoft : 'transparent' }]}
            >
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              {badge !== undefined ? (
                <View
                  importantForAccessibility="no-hide-descendants"
                  style={[
                    styles.badge,
                    { backgroundColor: theme.badge, borderColor: theme.tabBar },
                  ]}
                >
                  <ThemedText type="caption" style={[styles.badgeText, { color: theme.onBadge }]}>
                    {typeof badge === 'number' && badge > 99 ? '99+' : badge}
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <ThemedText type="caption" style={[styles.label, { color }]} numberOfLines={1}>
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const PILL_WIDTH = 56;
const PILL_HEIGHT = Spacing.five;
const BADGE = 18;

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  pill: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: Typography.tabLabel,
  badge: {
    position: 'absolute',
    top: -Spacing.one,
    right: Spacing.one,
    minWidth: BADGE,
    minHeight: BADGE,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: Typography.badge,
});
