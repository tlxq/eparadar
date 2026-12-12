import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ImageViewer } from '@/components/image-viewer';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('react-native-reanimated', () => {
  const { Image, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { Image, View },
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: () => ({}),
    withTiming: (value: number) => value,
  };
});

jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));

jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const chain = (): unknown =>
    new Proxy(() => undefined, { get: () => chain, apply: () => chain() });
  return {
    Gesture: new Proxy({}, { get: () => chain }),
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    GestureHandlerRootView: View,
  };
});

describe('ImageViewer', () => {
  it('shows the image with its label when a uri is given', async () => {
    const ui = await render(
      <ImageViewer uri="https://example.com/a.jpg" label="Bild i chatten" onClose={jest.fn()} />,
    );
    expect(ui.getByLabelText('Bild i chatten')).toBeTruthy();
  });

  it('shows nothing without a uri', async () => {
    const ui = await render(<ImageViewer uri={null} onClose={jest.fn()} />);
    expect(ui.queryByLabelText('Stäng')).toBeNull();
  });

  it('closes with the Stäng button', async () => {
    const onClose = jest.fn();
    const ui = await render(<ImageViewer uri="https://example.com/a.jpg" onClose={onClose} />);
    await fireEvent.press(ui.getByLabelText('Stäng'));
    expect(onClose).toHaveBeenCalled();
  });

  it('renders extra actions next to the close button', async () => {
    const ui = await render(
      <ImageViewer
        uri="https://example.com/a.jpg"
        onClose={jest.fn()}
        actions={<Text>Fler val</Text>}
      />,
    );
    expect(ui.getByText('Fler val')).toBeTruthy();
    expect(ui.getByLabelText('Stäng')).toBeTruthy();
  });
});
