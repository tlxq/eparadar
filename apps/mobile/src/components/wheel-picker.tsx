import { useEffect, useRef } from 'react';
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ON_WEB } from '@/lib/platform';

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
  const scrollRef = useRef<ScrollViewInstance>(null);
  const shownIndex = useRef(index);
  const webSettle = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(webSettle.current), []);

  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: true });
  }, [index]);

  function settleAt(offset: number) {
    const next = Math.min(items.length - 1, Math.max(0, Math.round(offset / ITEM_HEIGHT)));
    shownIndex.current = next;
    if (next !== index) onChange(next);
    return next;
  }

  function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
    settleAt(event.nativeEvent.contentOffset.y);
  }

  function settleOnWeb(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const offset = event.nativeEvent.contentOffset.y;
    clearTimeout(webSettle.current);
    webSettle.current = setTimeout(() => {
      const next = settleAt(offset);
      if (offset !== next * ITEM_HEIGHT)
        scrollRef.current?.scrollTo({ y: next * ITEM_HEIGHT, animated: true });
    }, 150);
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
          onLayout={() =>
            scrollRef.current?.scrollTo({ y: shownIndex.current * ITEM_HEIGHT, animated: false })
          }
          scrollEventThrottle={50}
          onScroll={ON_WEB ? settleOnWeb : undefined}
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
