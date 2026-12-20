import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { HeaderBar } from '@/components/header-bar';
import { ModalHeader } from '@/components/modal-header';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));

describe('HeaderBar', () => {
  it('keeps the room around the left and right controls at least 48 dp tall, so their tap area is not cut off', async () => {
    const { getByText } = await render(
      <HeaderBar left={<Text>left</Text>} right={<Text>right</Text>} />,
    );
    for (const label of ['left', 'right']) {
      const side = getByText(label).parent;
      expect(StyleSheet.flatten(side?.props.style).minHeight).toBeGreaterThanOrEqual(48);
    }
  });
});

describe('ModalHeader close control', () => {
  it('is a filled round button with a 48 dp tap area', async () => {
    const { getByLabelText } = await render(
      <ModalHeader title="" leading="close" onClose={jest.fn()} />,
    );
    const button = getByLabelText('Stäng');
    const style = StyleSheet.flatten(
      typeof button.props.style === 'function'
        ? button.props.style({ pressed: false })
        : button.props.style,
    );
    expect(style.backgroundColor).toBeTruthy();
    expect(style.backgroundColor).not.toBe('transparent');
    expect(style.width + 2 * button.props.hitSlop).toBeGreaterThanOrEqual(48);
  });
});
