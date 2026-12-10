import { useEffect, useRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ITEM_HEIGHT = 48;
const VISIBLE_ITEMS = 5;
const PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

type WheelPickerProps = {
  label: string;
  items: string[];
  index: number;
  onChange: (index: number) => void;
  testID?: string;
  flex?: number;
};

export function WheelPicker({ label, items, index, onChange, testID, flex = 1 }: WheelPickerProps) {
  const theme = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const shownIndex = useRef(index);

  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: true });
  }, [index]);

  function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.min(
      items.length - 1,
      Math.max(0, Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT)),
    );
    shownIndex.current = next;
    if (next !== index) onChange(next);
  }

  function pick(next: number) {
    shownIndex.current = next;
    scrollRef.current?.scrollTo({ y: next * ITEM_HEIGHT, animated: true });
    if (next !== index) onChange(next);
  }

  return (
    <View style={[styles.column, { flex }]}>
      <ThemedText
        type="smallBold"
        themeColor="textSecondary"
        style={styles.label}
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {label}
      </ThemedText>
      <View style={styles.wheel} accessibilityLabel={label} testID={testID}>
        <View
          pointerEvents="none"
          style={[styles.band, { backgroundColor: theme.backgroundSelected }]}
        />
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          nestedScrollEnabled
          contentOffset={{ x: 0, y: index * ITEM_HEIGHT }}
          contentContainerStyle={styles.content}
          onMomentumScrollEnd={settle}
          onScrollEndDrag={(event) => {
            if (!event.nativeEvent.velocity?.y) settle(event);
          }}
        >
          {items.map((item, itemIndex) => {
            const selected = itemIndex === index;
            return (
              <Pressable
                key={item}
                style={styles.item}
                accessibilityRole="button"
                accessibilityLabel={`${label} ${item}`}
                accessibilityState={{ selected }}
                onPress={() => pick(itemIndex)}
              >
                <ThemedText
                  type={selected ? 'subtitle' : 'default'}
                  themeColor={selected ? 'text' : 'textSecondary'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {item}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { gap: Spacing.one },
  label: { textAlign: 'center' },
  wheel: { height: ITEM_HEIGHT * VISIBLE_ITEMS },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: PADDING,
    height: ITEM_HEIGHT,
    borderRadius: Radius.md,
  },
  content: { paddingVertical: PADDING },
  item: { height: ITEM_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});
