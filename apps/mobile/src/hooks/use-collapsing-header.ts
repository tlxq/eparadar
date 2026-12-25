import type { LayoutChangeEvent } from 'react-native';
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

export function useCollapsingHeader() {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  return { scrollY, onScroll };
}

export function useHeaderMeasure() {
  const rowHeight = useSharedValue(0);
  const titleHeight = useSharedValue(0);
  const actionsHeight = useSharedValue(0);
  function measure(target: typeof rowHeight) {
    return (event: LayoutChangeEvent) => {
      target.value = event.nativeEvent.layout.height;
    };
  }
  return { rowHeight, titleHeight, actionsHeight, measure };
}
