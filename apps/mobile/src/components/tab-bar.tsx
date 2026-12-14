import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/badge';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Spacing, Typography } from '@/constants/theme';
import { useTabItemHeight } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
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
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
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
            <View style={styles.icon}>
              {options.tabBarIcon?.({ focused, color, size: 24 })}
              {badge !== undefined ? (
                <Badge
                  label={typeof badge === 'number' && badge > 99 ? '99+' : badge}
                  borderColor={theme.tabBar}
                  style={styles.badge}
                />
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

const ICON_WIDTH = 56;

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
  icon: {
    width: ICON_WIDTH,
    height: Spacing.five,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: Typography.tabLabel,
  badge: {
    position: 'absolute',
    top: -Spacing.one,
    right: Spacing.one,
  },
});
