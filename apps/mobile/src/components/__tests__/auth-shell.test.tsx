import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Keyboard, StyleSheet, Text } from 'react-native';

jest.mock('react-native-svg', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SvgXml: () => <View testID="wordmark-svg" /> };
});
jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

import { AuthShell } from '@/components/auth-shell';

type Node = { type: unknown; parent: Node | null } | null;

function insideScroll(node: Node) {
  let current = node?.parent ?? null;
  while (current) {
    if (current.type === 'RCTScrollView') return true;
    current = current.parent;
  }
  return false;
}

function captureKeyboard() {
  const listeners: Record<string, () => void> = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
    listeners[event] = listener as () => void;
    return { remove: () => {} } as ReturnType<typeof Keyboard.addListener>;
  });
  return listeners;
}

const shell = (
  <AuthShell title="Titel" subtitle="Under" top={<Text>Tillbaka</Text>} footer={<Text>Nästa</Text>}>
    <Text>Fält</Text>
  </AuthShell>
);

describe('AuthShell', () => {
  it('keeps the footer outside the scrolling content so it stays above the keyboard', async () => {
    const screen = await render(shell);

    expect(insideScroll(screen.getByText('Fält'))).toBe(true);
    expect(insideScroll(screen.getByText('Nästa'))).toBe(false);
  });

  it('shrinks the photo band and drops the wordmark while the keyboard is open', async () => {
    const listeners = captureKeyboard();
    const screen = await render(shell);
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

  it('pins the back row above the scrolling content while the keyboard is open', async () => {
    const listeners = captureKeyboard();
    const screen = await render(shell);
    expect(insideScroll(screen.getByText('Tillbaka'))).toBe(true);

    await act(() => listeners.keyboardDidShow());
    expect(insideScroll(screen.getByText('Tillbaka'))).toBe(false);
  });

  it('draws a line above the footer only while content is hidden below it', async () => {
    const screen = await render(shell);
    const scroll = screen.getByTestId('auth-scroll');
    const line = () =>
      StyleSheet.flatten(screen.getByTestId('auth-footer').props.style).borderTopColor;
    const scrollTo = (y: number) =>
      fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { y } } });

    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { height: 500 } } });
    await fireEvent(scroll, 'contentSizeChange', 390, 800);
    const hinted = line();

    await scrollTo(300);
    const atEnd = line();
    expect(atEnd).not.toBe(hinted);

    await scrollTo(100);
    expect(line()).toBe(hinted);
  });
});
