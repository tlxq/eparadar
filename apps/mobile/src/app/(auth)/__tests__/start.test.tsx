import { Colors } from '@eparadar/theme/colors';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';

import StartScreen from '@/app/(auth)/start';
import { t } from '@/i18n';

const mockPush = jest.fn();
let mockReduced = false;
let mockWide = false;
let mockFocused = true;
let mockDemo: string | null = null;

jest.mock('@/features/auth/demo-code', () => ({
  get DEMO_CODE() {
    return mockDemo;
  },
}));
jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{`redirect:${href}`}</Text>;
  },
  router: { push: (...args: unknown[]) => mockPush(...args) },
  useIsFocused: () => mockFocused,
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(effect, [effect]);
  },
}));
jest.mock('expo-video', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    useVideoPlayer: () => ({ play: () => {}, pause: () => {}, currentTime: 0 }),
    VideoView: () => <View testID="night-video" />,
  };
});
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/features/auth/use-wide-auth', () => ({ useWideAuth: () => mockWide }));
jest.mock('react-native-svg', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SvgXml: ({ color, xml }: { color: string; xml: string }) => (
      <View testID="wordmark-svg" accessibilityHint={xml} accessibilityValue={{ text: color }} />
    ),
  };
});
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/hooks/use-motion', () => ({ useMotion: () => ({ reduced: mockReduced }) }));

describe('StartScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockReduced = false;
    mockWide = false;
    mockFocused = true;
    mockDemo = null;
  });

  it('goes straight to the filled-in test login from a demo link', async () => {
    mockDemo = 'klass';
    await render(<StartScreen />);
    expect(screen.getByText('redirect:/(auth)/demo')).toBeTruthy();
  });

  it('flashes the headlights and opens sign-up', async () => {
    const sequence = jest.spyOn(Animated, 'sequence');
    await render(<StartScreen />);
    fireEvent.press(screen.getByText(t('auth.signUp')));
    expect(sequence).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/(auth)/sign-up');
  });

  it('opens one screen when a button is pressed twice fast', async () => {
    await render(<StartScreen />);
    await fireEvent.press(screen.getByText(t('auth.signUp')));
    await fireEvent.press(screen.getByText(t('auth.logIn')));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/(auth)/sign-up');
  });

  it('opens login from the second button', async () => {
    await render(<StartScreen />);
    fireEvent.press(screen.getByText(t('auth.logIn')));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login');
  });

  it('plays the clip when motion is on', async () => {
    await render(<StartScreen />);
    expect(screen.getByTestId('night-video')).toBeTruthy();
  });

  it('drops the clip while another screen is on top', async () => {
    mockFocused = false;
    await render(<StartScreen />);
    expect(screen.queryByTestId('night-video')).toBeNull();
  });

  it('shows the still and skips the flash under reduced motion', async () => {
    mockReduced = true;
    const sequence = jest.spyOn(Animated, 'sequence');
    await render(<StartScreen />);
    expect(screen.queryByTestId('night-video')).toBeNull();
    fireEvent.press(screen.getByText(t('auth.signUp')));
    expect(sequence).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/(auth)/sign-up');
  });

  it('keeps the night look on the phone even in light mode', async () => {
    await render(<StartScreen />);
    expect(screen.getByTestId('wordmark-svg').props.accessibilityValue.text).toBe(Colors.dark.text);
  });

  it('draws the wordmark in the page text colour on wide light web', async () => {
    mockWide = true;
    await render(<StartScreen />);
    expect(screen.getByTestId('wordmark-svg').props.accessibilityValue.text).toBe(
      Colors.light.text,
    );
    fireEvent.press(screen.getByText(t('auth.logIn')));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login');
  });
});
