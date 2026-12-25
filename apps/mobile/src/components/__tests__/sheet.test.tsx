import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import { useState, type ReactElement } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Sheet } from '@/components/sheet';
import { YearPicker } from '@/features/cars/year-picker';
import { useMotion } from '@/hooks/use-motion';

type PanEvent = { translationY: number; velocityY: number };
type Pan = {
  enabled: boolean;
  onUpdate?: (event: PanEvent) => void;
  onEnd?: (event: PanEvent, success: boolean) => void;
  onFinalize?: (event: PanEvent, success: boolean) => void;
};
type Running = { animation: { kind: string; target: number; done?: (finished: boolean) => void } };
type Animations = {
  hold: boolean;
  running: Running[];
  finishAll: () => void;
  cancelAll: () => void;
  reset: () => void;
};

const pan = jest.requireMock<{ __pan: Pan }>('react-native-gesture-handler').__pan;
const animations = jest.requireMock<{ __animations: Animations }>(
  'react-native-reanimated',
).__animations;

const hidden = { includeHiddenElements: true };
const PAST = { translationY: 900, velocityY: 0 };
const SHORT = { translationY: 20, velocityY: 100 };

async function setMotion(reduced: boolean) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduced);
  const probe = await renderHook(() => useMotion());
  await waitFor(() => expect(probe.result.current.reduced).toBe(reduced));
}

function kinds() {
  return animations.running.map((entry) => entry.animation.kind);
}

beforeEach(() => {
  animations.reset();
});

afterEach(() => {
  jest.restoreAllMocks();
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
      pan.onEnd?.(PAST, true);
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
    await act(async () => pan.onEnd?.({ translationY: 20, velocityY: 2000 }, true));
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
      pan.onEnd?.(SHORT, true);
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
    await setMotion(true);
    const onClose = jest.fn();
    await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    await act(async () => pan.onEnd?.(PAST, true));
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

describe('Sheet motion', () => {
  function sheet(visible: boolean, onClose = () => {}) {
    return inSafeArea(
      <Sheet visible={visible} onClose={onClose}>
        <Text>Innehåll</Text>
      </Sheet>,
    );
  }

  it('slides up on the spring the first time it opens when motion is allowed', async () => {
    await setMotion(false);
    animations.hold = true;
    const view = await render(sheet(false));
    await view.rerender(sheet(true));
    expect(kinds()).toEqual(['spring']);
    expect(animations.running[0].animation.target).toBe(0);
  });

  it('only fades in under reduced motion', async () => {
    await setMotion(true);
    animations.hold = true;
    const view = await render(sheet(false));
    await view.rerender(sheet(true));
    expect(kinds()).toEqual(['timing']);
  });

  it('does not replay the entrance when motion changes while open', async () => {
    let change: (value: boolean) => void = () => {};
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_name, handler) => {
      change = handler as (value: boolean) => void;
      return { remove: () => {} };
    });
    await setMotion(false);
    await render(sheet(true));
    animations.hold = true;
    await act(async () => change(true));
    expect(animations.running).toHaveLength(0);
  });

  it('stays mounted until the close animation ends', async () => {
    await setMotion(false);
    const view = await render(sheet(true));
    animations.hold = true;
    await view.rerender(sheet(false));
    expect(view.getByText('Innehåll')).toBeTruthy();
    await act(async () => animations.finishAll());
    expect(view.toJSON()).toBeNull();
  });

  it('ignores a touch on the handle while it closes', async () => {
    await setMotion(false);
    const onClose = jest.fn();
    const view = await render(sheet(true, onClose));
    animations.hold = true;
    await view.rerender(sheet(false, onClose));
    expect(pan.enabled).toBe(false);
    await act(async () => {
      pan.onUpdate?.(PAST);
      pan.onEnd?.(SHORT, true);
      pan.onFinalize?.(SHORT, false);
    });
    expect(kinds()).toEqual(['timing']);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => animations.finishAll());
    expect(view.toJSON()).toBeNull();
  });

  it('takes no taps while it closes', async () => {
    await setMotion(false);
    const view = await render(sheet(true));
    expect(view.getByTestId('sheet-panel', hidden).props.pointerEvents).toBe('auto');
    animations.hold = true;
    await view.rerender(sheet(false));
    expect(view.getByTestId('sheet-panel', hidden).props.pointerEvents).toBe('none');
    expect(view.getByTestId('sheet-backdrop', hidden).props.pointerEvents).toBe('none');
  });

  it('does not unmount when the close finishes just as it opens again', async () => {
    await setMotion(false);
    const view = await render(sheet(true));
    animations.hold = true;
    await view.rerender(sheet(false));
    const stale = animations.running[0].animation;
    await view.rerender(sheet(true));
    await act(async () => stale.done?.(true));
    expect(view.getByText('Innehåll')).toBeTruthy();
    expect(view.getByTestId('sheet-panel', hidden).props.pointerEvents).toBe('auto');
  });

  it('springs back when the swipe is cancelled', async () => {
    await setMotion(false);
    const onClose = jest.fn();
    await render(sheet(true, onClose));
    animations.hold = true;
    await act(async () => pan.onEnd?.(PAST, false));
    await act(async () => pan.onFinalize?.(PAST, false));
    expect(onClose).not.toHaveBeenCalled();
    expect(kinds()).toEqual(['spring']);
  });

  it('springs back up when the parent ignores the close after a swipe', async () => {
    await setMotion(false);
    const onClose = jest.fn();
    await render(sheet(true, onClose));
    animations.hold = true;
    await act(async () => pan.onEnd?.(PAST, true));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(kinds()).toEqual(['spring']);
  });

  it('has a handle strip of at least 48 dp', async () => {
    const view = await render(sheet(true));
    const style = StyleSheet.flatten(view.getByTestId('sheet-handle').props.style);
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
  });
});

describe('YearPicker', () => {
  it('keeps its content while it closes and starts from the value again when reopened', async () => {
    await setMotion(false);
    const ui = (visible: boolean, value: number | null) =>
      inSafeArea(
        <YearPicker visible={visible} value={value} onClose={() => {}} onChange={() => {}} />,
      );
    const view = await render(ui(true, 2001));
    animations.hold = true;
    await view.rerender(ui(false, 2001));
    expect(view.getAllByText('Årsmodell', hidden)[0]).toBeTruthy();
    await act(async () => animations.finishAll());
    expect(view.toJSON()).toBeNull();
  });
});

describe('ActionSheet', () => {
  let platform = Platform.OS;
  beforeEach(() => {
    platform = Platform.OS;
    Platform.OS = 'android';
  });
  afterEach(() => {
    Platform.OS = platform;
  });

  function Harness({ onPress, unmountOnClose }: { onPress: () => void; unmountOnClose?: boolean }) {
    const [open, setOpen] = useState(true);
    if (unmountOnClose && !open) return null;
    return (
      <ActionSheet
        visible={open}
        onClose={() => setOpen(false)}
        actions={[{ label: 'Ta bild', icon: 'camera', onPress }]}
      />
    );
  }

  it('runs the action once the sheet has closed, not on a timer', async () => {
    jest.useFakeTimers();
    await setMotion(false);
    const onPress = jest.fn();
    const view = await render(inSafeArea(<Harness onPress={onPress} />));
    animations.hold = true;
    await fireEvent.press(view.getByText('Ta bild'));
    await act(() => jest.advanceTimersByTime(2000));
    expect(onPress).not.toHaveBeenCalled();
    await act(async () => animations.finishAll());
    await act(async () => animations.finishAll());
    expect(onPress).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('runs the action under reduced motion too', async () => {
    await setMotion(true);
    const onPress = jest.fn();
    const view = await render(inSafeArea(<Harness onPress={onPress} />));
    animations.hold = true;
    await fireEvent.press(view.getByText('Ta bild'));
    expect(onPress).not.toHaveBeenCalled();
    await act(async () => animations.finishAll());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('runs the action once when the parent unmounts the sheet at once', async () => {
    await setMotion(false);
    const onPress = jest.fn();
    const view = await render(inSafeArea(<Harness onPress={onPress} unmountOnClose />));
    await fireEvent.press(view.getByText('Ta bild'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  function Ignoring({ onPress, onCancel }: { onPress: () => void; onCancel?: () => void }) {
    return (
      <ActionSheet
        visible
        onClose={() => {}}
        onCancel={onCancel}
        actions={[{ label: 'Ta bort', icon: 'camera', onPress }]}
      />
    );
  }

  it('never runs a choice the parent ignored when the sheet is cancelled later', async () => {
    const paths: [string, (view: Awaited<ReturnType<typeof render>>) => Promise<void>][] = [
      [
        'tap outside',
        async (v) => void (await fireEvent.press(v.getByTestId('sheet-backdrop', hidden))),
      ],
      ['handle', async (v) => void (await fireEvent.press(v.getByTestId('sheet-handle', hidden)))],
      ['back button', async (v) => void (await act(async () => v.root?.props.onRequestClose()))],
      ['unmount', async (v) => void (await v.unmount())],
    ];
    for (const [, cancel] of paths) {
      await setMotion(false);
      const onPress = jest.fn();
      const view = await render(inSafeArea(<Ignoring onPress={onPress} />));
      await fireEvent.press(view.getByText('Ta bort'));
      await cancel(view);
      await act(async () => animations.finishAll());
      expect(onPress).not.toHaveBeenCalled();
      await view.unmount();
    }
  });

  it('a back press while the sheet closes neither drops nor repeats the choice', async () => {
    await setMotion(false);
    const onPress = jest.fn();
    const view = await render(inSafeArea(<Harness onPress={onPress} />));
    animations.hold = true;
    await fireEvent.press(view.getByText('Ta bild'));
    await act(async () => view.root?.props.onRequestClose());
    await act(async () => animations.finishAll());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('on iOS the action waits for the Modal to be dismissed', async () => {
    Platform.OS = 'ios';
    await setMotion(false);
    const onPress = jest.fn();
    const view = await render(inSafeArea(<Harness onPress={onPress} />));
    animations.hold = true;
    await fireEvent.press(view.getByText('Ta bild'));
    const dismiss = view.root?.props.onDismiss;
    await act(async () => animations.finishAll());
    expect(onPress).not.toHaveBeenCalled();
    await act(async () => dismiss());
    await act(async () => dismiss());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('on Android the action runs only after the Modal has left', async () => {
    await setMotion(false);
    let modalGoneAtRun: boolean | undefined;
    let view: Awaited<ReturnType<typeof render>> | undefined;
    const onPress = jest.fn(() => {
      modalGoneAtRun = view?.toJSON() === null;
    });
    view = await render(inSafeArea(<Harness onPress={onPress} />));
    animations.hold = true;
    await fireEvent.press(view.getByText('Ta bild'));
    await act(async () => animations.finishAll());
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(modalGoneAtRun).toBe(true);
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
