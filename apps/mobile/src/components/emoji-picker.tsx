import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing, Typography } from '@/constants/theme';
import { REACTIONS } from '@/constants/reactions';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type EmojiPickerProps = {
  chosen: readonly string[];
  onPick: (emoji: string) => void;
};

export function EmojiPicker({ chosen, onPick }: EmojiPickerProps) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessibilityRole="toolbar">
      {REACTIONS.map((emoji) => {
        const isChosen = chosen.includes(emoji);
        return (
          <Pressable
            key={emoji}
            accessibilityRole="button"
            accessibilityLabel={t('reactions.reactWith', { emoji })}
            accessibilityState={{ selected: isChosen }}
            onPress={() => onPick(emoji)}
            style={({ pressed }) => [
              styles.pick,
              isChosen && { backgroundColor: theme.backgroundSelected },
              pressed && Pressed.content,
            ]}
          >
            <ThemedText style={Typography.emoji}>{emoji}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.two,
    paddingBottom: Spacing.two,
  },
  pick: {
    width: Spacing.fiveHalf,
    height: Spacing.fiveHalf,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
