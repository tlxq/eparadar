import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Sheet } from '@/components/sheet';

type PanEvent = { translationY: number; velocityY: number };
type PanHandlers = { onUpdate?: (event: PanEvent) => void; onEnd?: (event: PanEvent) => void };

const pan: PanHandlers = {};

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args),
}));

jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const builder = {
    onUpdate(handler: PanHandlers['onUpdate']) {
      pan.onUpdate = handler;
      return builder;
    },
    onEnd(handler: PanHandlers['onEnd']) {
      pan.onEnd = handler;
      return builder;
    },
  };
  return {
    Gesture: { Pan: () => builder },
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    GestureHandlerRootView: View,
  };
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 34 },
};

function inSafeArea(ui: ReactElement) {
  return <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;
}

describe('Sheet', () => {
  it('closes when the dim background is tapped, which screen readers skip', async () => {
    const onClose = jest.fn();
    const view = await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    expect(view.getByText('Innehåll')).toBeTruthy();
    const backdrop = view.getByTestId('sheet-backdrop', { includeHiddenElements: true });
    expect(backdrop.props.accessible).toBe(false);
    expect(backdrop.props.importantForAccessibility).toBe('no');
    await fireEvent.press(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the handle is pressed, for screen readers', async () => {
    const onClose = jest.fn();
    const view = await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await fireEvent.press(view.getByLabelText('Stäng'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on the Android back button', async () => {
    const onClose = jest.fn();
    const view = await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await act(() => view.root?.props.onRequestClose());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on a swipe down past the threshold, once', async () => {
    const onClose = jest.fn();
    await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await act(async () => {
      pan.onUpdate?.({ translationY: 900, velocityY: 0 });
      pan.onEnd?.({ translationY: 900, velocityY: 0 });
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on a quick flick even over a short distance', async () => {
    const onClose = jest.fn();
    await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await act(async () => pan.onEnd?.({ translationY: 20, velocityY: 2000 }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open on a short slow drag', async () => {
    const onClose = jest.fn();
    await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await act(async () => {
      pan.onUpdate?.({ translationY: 20, velocityY: 0 });
      pan.onEnd?.({ translationY: 20, velocityY: 100 });
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('unmounts once the close animation is done', async () => {
    const view = await render(
      inSafeArea(
        <Sheet visible onClose={() => {}}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await view.rerender(
      inSafeArea(
        <Sheet visible={false} onClose={() => {}}>
          <Text>Annat</Text>
        </Sheet>,
      ),
    );
    expect(view.queryByText('Innehåll')).toBeNull();
    expect(view.toJSON()).toBeNull();
  });

  it('closes by swipe under reduced motion too', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const onClose = jest.fn();
    await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await act(async () => pan.onEnd?.({ translationY: 900, velocityY: 0 }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not call onClose again when the parent hides it', async () => {
    const onClose = jest.fn();
    const view = await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await view.rerender(
      inSafeArea(
        <Sheet visible={false} onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows nothing when hidden', async () => {
    const view = await render(
      inSafeArea(
        <Sheet visible={false} onClose={() => {}}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    expect(view.queryByText('Innehåll')).toBeNull();
  });
});

describe('ActionSheet', () => {
  it('closes before it runs the action', async () => {
    jest.useFakeTimers();
    const calls: string[] = [];
    const view = await render(
      inSafeArea(
        <ActionSheet
          visible
          onClose={() => calls.push('close')}
          actions={[{ label: 'Ta bild', icon: 'camera', onPress: () => calls.push('pick') }]}
        />,
      ),
    );
    await fireEvent.press(view.getByText('Ta bild'));
    await act(() => jest.runAllTimers());
    expect(calls).toEqual(['close', 'pick']);
    jest.useRealTimers();
  });

  it('names each action by its label alone, with the hint read after it', async () => {
    const view = await render(
      inSafeArea(
        <ActionSheet
          visible
          onClose={() => {}}
          actions={[
            {
              label: 'Varning',
              hint: 'Vägarbete, halka, gropar',
              icon: 'warning',
              onPress: () => {},
            },
          ]}
        />,
      ),
    );
    const action = view.getByLabelText('Varning', { exact: true });
    expect(action.props.accessibilityHint).toBe('Vägarbete, halka, gropar');
  });
});
