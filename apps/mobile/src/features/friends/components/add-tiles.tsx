import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tile = {
  label: string;
  hint: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  href: Href;
};

const TILES: Tile[] = [
  {
    label: t('words.radar'),
    hint: t('addFriends.radarHint'),
    icon: 'radio-outline',
    href: '/friends/nearby',
  },
  {
    label: t('addFriends.scan'),
    hint: t('addFriends.scanHint'),
    icon: 'scan-outline',
    href: '/friends/scan',
  },
  {
    label: t('words.myCode'),
    hint: t('addFriends.myCodeHint'),
    icon: 'qr-code-outline',
    href: '/friends/code',
  },
  {
    label: t('words.enterCode'),
    hint: t('addFriends.enterCodeHint'),
    icon: 'keypad-outline',
    href: '/friends/enter-code',
  },
];

export function AddTiles() {
  const theme = useTheme();

  return (
    <View style={styles.grid}>
      {TILES.map((tile) => (
        <Pressable
          key={tile.label}
          accessibilityRole="button"
          accessibilityLabel={`${tile.label}. ${tile.hint}`}
          onPress={() => router.push(tile.href)}
          style={({ pressed }) => [
            styles.tile,
            { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
          ]}
        >
          <View style={[styles.icon, { backgroundColor: theme.brand }]}>
            <Ionicons name={tile.icon} size={24} color={theme.brandText} />
          </View>
          <View style={styles.text}>
            <ThemedText type="headline">{tile.label}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
              {tile.hint}
            </ThemedText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    minHeight: 128,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { gap: Spacing.half },
});
