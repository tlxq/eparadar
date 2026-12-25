import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SwipeToReply } from '@/features/chat/components/swipe-to-reply';
import { REPLY_THRESHOLD } from '@/features/chat/reply';
import { haptic } from '@/lib/haptics';

type Handlers = {
  enabled: boolean;
  hitSlop?: unknown;
  update?: (event: { translationX: number }) => void;
  end?: (event: unknown, success: boolean) => void;
  finalize?: () => void;
};

const mockPan: Handlers = { enabled: true };
const mockMotion = { reduced: false };

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/hooks/use-motion', () => ({
  useMotion: () => ({ reduced: mockMotion.reduced, spring: {} }),
}));
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args),
}));
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { View },
    Extrapolation: { CLAMP: 'clamp' },
    interpolate: (value: number, [fromA, fromB]: number[], [toA, toB]: number[]) =>
      toA + (toB - toA) * Math.min(1, Math.max(0, (value - fromA) / (fromB - fromA))),
    useSharedValue: (value: unknown) =>
      jest.requireActual<typeof import('react')>('react').useRef({ value }).current,
    useAnimatedStyle: (factory: () => unknown) => factory(),
    withSpring: (value: number) => value,
  };
});
jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  Object.assign(builder, {
    enabled: (value: boolean) => {
      mockPan.enabled = value;
      return builder;
    },
    hitSlop: (value: unknown) => {
      mockPan.hitSlop = value;
      return builder;
    },
    activeOffsetX: chain,
    failOffsetX: chain,
    failOffsetY: chain,
    onUpdate: (fn: Handlers['update']) => {
      mockPan.update = fn;
      return builder;
    },
    onEnd: (fn: Handlers['end']) => {
      mockPan.end = fn;
      return builder;
    },
    onFinalize: (fn: Handlers['finalize']) => {
      mockPan.finalize = fn;
      return builder;
    },
  });
  return {
    Gesture: { Pan: () => builder },
    GestureDetector: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

function pull(translationX: number) {
  mockPan.update?.({ translationX });
  mockPan.end?.({}, true);
  mockPan.finalize?.();
}

describe('SwipeToReply', () => {
  beforeEach(() => {
    jest.mocked(haptic).mockClear();
    mockMotion.reduced = false;
  });

  it('replies when pulled left past the threshold, with a tick when it arms', async () => {
    const onReply = jest.fn();
    await render(
      <SwipeToReply onReply={onReply}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    pull(-REPLY_THRESHOLD - 4);
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(haptic).toHaveBeenCalledTimes(1);
    expect(haptic).toHaveBeenCalledWith('replyReady');
  });

  it('ignores a swipe that starts in the right screen edge', async () => {
    await render(
      <SwipeToReply onReply={jest.fn()}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    expect(mockPan.hitSlop).toEqual({ right: -28 });
  });

  function flatten(style: unknown): Record<string, unknown> {
    return Object.assign({}, ...[style].flat(Infinity).filter(Boolean)) as Record<string, unknown>;
  }

  it('moves the row and the hint while pulling', async () => {
    const ui = await render(
      <SwipeToReply onReply={jest.fn()}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    mockPan.update?.({ translationX: -REPLY_THRESHOLD });
    await ui.rerender(
      <SwipeToReply onReply={jest.fn()}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    expect(flatten(ui.getByTestId('swipe-row').props.style).transform).toEqual([
      { translateX: -REPLY_THRESHOLD },
    ]);
    expect(flatten(ui.getByTestId('swipe-hint').props.style).opacity).toBe(1);
  });

  it('under reduced motion fades the hint in without moving the row', async () => {
    mockMotion.reduced = true;
    const ui = await render(
      <SwipeToReply onReply={jest.fn()}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    mockPan.update?.({ translationX: -REPLY_THRESHOLD });
    await ui.rerender(
      <SwipeToReply onReply={jest.fn()}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    expect(flatten(ui.getByTestId('swipe-row').props.style).transform).toEqual([{ translateX: 0 }]);
    const hint = flatten(ui.getByTestId('swipe-hint').props.style);
    expect(hint.opacity).toBe(1);
    expect(hint.transform).toEqual([{ scale: 1 }]);
  });

  it('does nothing when released before the threshold', async () => {
    const onReply = jest.fn();
    await render(
      <SwipeToReply onReply={onReply}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    pull(-REPLY_THRESHOLD + 10);
    expect(onReply).not.toHaveBeenCalled();
    expect(haptic).not.toHaveBeenCalled();
  });

  it('does nothing when the gesture is cancelled after arming', async () => {
    const onReply = jest.fn();
    await render(
      <SwipeToReply onReply={onReply}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    mockPan.update?.({ translationX: -REPLY_THRESHOLD - 4 });
    mockPan.end?.({}, false);
    mockPan.finalize?.();
    expect(onReply).not.toHaveBeenCalled();
  });

  it('ignores a swipe to the right', async () => {
    const onReply = jest.fn();
    await render(
      <SwipeToReply onReply={onReply}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    pull(REPLY_THRESHOLD + 20);
    expect(onReply).not.toHaveBeenCalled();
  });

  it('turns the gesture off when disabled', async () => {
    await render(
      <SwipeToReply enabled={false} onReply={jest.fn()}>
        <Text>Hej</Text>
      </SwipeToReply>,
    );
    expect(mockPan.enabled).toBe(false);
  });
});
