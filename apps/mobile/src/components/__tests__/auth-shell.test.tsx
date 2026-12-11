import { describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { Keyboard, StyleSheet, Text } from 'react-native';

jest.mock('react-native-svg', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SvgXml: () => <View testID="wordmark-svg" /> };
});
jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

import { AuthShell } from '@/components/auth-shell';

describe('AuthShell', () => {
  it('keeps the footer outside the scrolling content so it stays above the keyboard', async () => {
    const screen = await render(
      <AuthShell title="Titel" subtitle="Under" footer={<Text>Nästa</Text>}>
        <Text>Fält</Text>
      </AuthShell>,
    );

    const insideScroll = (text: string) => {
      let node = screen.getByText(text).parent;
      while (node) {
        if (node.type === 'RCTScrollView') return true;
        node = node.parent;
      }
      return false;
    };

    expect(insideScroll('Fält')).toBe(true);
    expect(insideScroll('Nästa')).toBe(false);
  });

  it('shrinks the photo band and drops the wordmark while the keyboard is open', async () => {
    const listeners: Record<string, () => void> = {};
    jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
      listeners[event] = listener as () => void;
      return { remove: () => {} } as ReturnType<typeof Keyboard.addListener>;
    });
    const screen = await render(
      <AuthShell title="Titel" subtitle="Under" footer={<Text>Nästa</Text>}>
        <Text>Fält</Text>
      </AuthShell>,
    );
    const bandHeight = () =>
      StyleSheet.flatten(screen.getByTestId('photo-header').props.style).minHeight as number;
    const open = bandHeight();
    expect(screen.getByTestId('wordmark-svg', { includeHiddenElements: true })).toBeTruthy();

    await act(() => listeners.keyboardDidShow());
    expect(bandHeight()).toBeLessThan(open);
    expect(screen.queryByTestId('wordmark-svg', { includeHiddenElements: true })).toBeNull();

    await act(() => listeners.keyboardDidHide());
    expect(bandHeight()).toBe(open);
  });
});
