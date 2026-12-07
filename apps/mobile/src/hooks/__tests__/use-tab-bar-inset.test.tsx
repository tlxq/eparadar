import { describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

import { Spacing } from '@/constants/theme';

let mockBottom = 0;
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: mockBottom }),
}));

import { TAB_BAR_HEIGHT, useTabBarInset, useTabContentStyle } from '../use-tab-bar-inset';

describe('tab bar inset', () => {
  it('clears the bar, its offset and a gap on a phone with a home indicator', async () => {
    mockBottom = 34;
    const { result } = await renderHook(() => useTabBarInset());
    expect(result.current).toBe(34 + TAB_BAR_HEIGHT + Spacing.three);
  });

  it('keeps a minimum offset without a home indicator', async () => {
    mockBottom = 0;
    const { result } = await renderHook(() => useTabBarInset());
    expect(result.current).toBe(Spacing.three + TAB_BAR_HEIGHT + Spacing.three);
  });

  it('pads list content by the inset, and further when a button floats above the bar', async () => {
    mockBottom = 0;
    const plain = await renderHook(() => useTabContentStyle());
    const fab = await renderHook(() => useTabContentStyle({ fab: true }));
    expect(plain.result.current.paddingBottom).toBe(Spacing.three * 2 + TAB_BAR_HEIGHT);
    expect(fab.result.current.paddingBottom).toBe(plain.result.current.paddingBottom + Spacing.six);
  });
});
