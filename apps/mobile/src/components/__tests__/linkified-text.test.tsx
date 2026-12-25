import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, StyleSheet } from 'react-native';

import { LinkifiedText } from '@/components/linkified-text';
import { Colors } from '@/constants/theme';
import { useToastStore } from '@/store/toast';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));

function ratio(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, b2] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('LinkifiedText', () => {
  it('renders a text without a link as plain text', async () => {
    await render(<LinkifiedText text="Hej alla" />);
    expect(screen.getByText('Hej alla')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows exactly what was written and opens the address on tap', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<LinkifiedText text="Se (www.exempel.se)." />);
    const link = screen.getByRole('link');
    expect(link.props.children).toBe('www.exempel.se');
    expect(StyleSheet.flatten(link.props.style).textDecorationLine).toBe('underline');
    await fireEvent.press(link);
    expect(open).toHaveBeenCalledWith('https://www.exempel.se');
  });

  it('shows a toast when the address cannot be opened', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('x'));
    await render(<LinkifiedText text="https://example.com" />);
    await fireEvent.press(screen.getByRole('link'));
    await screen.findByRole('link');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(useToastStore.getState().toast?.message).toMatch(/öppna länken/);
  });

  it('passes a long press on the link to the caller', async () => {
    const onLongPress = jest.fn();
    await render(<LinkifiedText text="www.exempel.se" onLongPress={onLongPress} />);
    await fireEvent(screen.getByRole('link'), 'longPress');
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it.each(['light', 'dark'] as const)('has enough contrast on both bubbles in %s', (mode) => {
    const c = Colors[mode];
    expect(ratio(c.info, c.backgroundElement)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(c.info, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(c.brandText, c.brand)).toBeGreaterThanOrEqual(4.5);
  });
});
