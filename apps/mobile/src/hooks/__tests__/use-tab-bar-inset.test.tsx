import { describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

import { Spacing, Typography } from '@/constants/theme';

let mockBottom = 0;
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: mockBottom }),
}));

let mockFontScale = 1;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 390, height: 844, scale: 3, fontScale: mockFontScale }),
}));

import {
  TAB_BAR_HEIGHT,
  useTabBarHeight,
  useTabBarInset,
  useTabContentStyle,
} from '../use-tab-bar-inset';

describe('tab bar inset', () => {
  it('grows the bar by the home indicator so its items stay above it', async () => {
    mockBottom = 34;
    mockFontScale = 1;
    const { result } = await renderHook(() => useTabBarHeight());
    expect(result.current).toBe(TAB_BAR_HEIGHT + 34);
  });

  it('grows the bar with the label at a larger font', async () => {
    mockBottom = 0;
    mockFontScale = 2;
    const { result } = await renderHook(() => useTabBarHeight());
    expect(result.current).toBe(TAB_BAR_HEIGHT + Typography.tabLabel.lineHeight);
  });

  it('clears the bar and a gap', async () => {
    mockBottom = 0;
    mockFontScale = 1;
    const { result } = await renderHook(() => useTabBarInset());
    expect(result.current).toBe(TAB_BAR_HEIGHT + Spacing.three);
  });

  it('pads list content by the inset, and further when a button floats above the bar', async () => {
    mockBottom = 0;
    mockFontScale = 1;
    const plain = await renderHook(() => useTabContentStyle());
    const fab = await renderHook(() => useTabContentStyle({ fab: true }));
    expect(plain.result.current.paddingBottom).toBe(TAB_BAR_HEIGHT + Spacing.three);
    expect(fab.result.current.paddingBottom).toBe(plain.result.current.paddingBottom + Spacing.six);
  });
});
