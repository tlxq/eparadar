import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Shadow, Spacing } from '@/constants/theme';
import { MAP_BUTTON } from '@/features/map/components/map-layers-button';
import { useScreenReader } from '@/hooks/use-screen-reader';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type MapListButtonProps = {
  bottom: number;
  onPress: () => void;
};

export function MapListButton({ bottom, onPress }: MapListButtonProps) {
  const theme = useTheme();
  const screenReader = useScreenReader();

  if (!screenReader) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('mapList.open')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { bottom, backgroundColor: theme.backgroundElement, borderColor: theme.border },
        pressed && Pressed.control,
      ]}
    >
      <Ionicons name="list" size={22} color={theme.text} />
      <ThemedText type="smallBold">{t('mapList.open')}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    left: Spacing.three,
    minHeight: MAP_BUTTON,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: Shadow.sm,
  },
});
