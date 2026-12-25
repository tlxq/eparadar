import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, Text } from 'react-native';

import { ImageViewer, useImageViewer } from '@/components/image-viewer';
import type { ViewerState } from '@/components/image-viewer-types';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

const photos = [
  { id: 'a', url: 'https://example.com/a.jpg', cacheKey: 'me/a.jpg', label: 'Första bilden' },
  { id: 'b', url: 'https://example.com/b.jpg', cacheKey: 'me/b.jpg', label: 'Andra bilden' },
];

function stateOf(index = 0, list = photos): ViewerState {
  return { photos: list, index, origin: null };
}

type Handlers = Record<string, ((event: Record<string, number>) => void) | undefined>;
const gestures = jest.requireMock<{ __pan: Handlers; __pinch: Handlers; __tap: Handlers }>(
  'react-native-gesture-handler',
);
const pan = gestures.__pan;
const pinch = gestures.__pinch;
const tap = gestures.__tap;

const DOWN = { translationX: 0, translationY: 200, velocityY: 0 };
const SIDEWAYS = { translationX: -150, translationY: 0, velocityY: 0 };

async function zoomIn(scale = 2) {
  await act(async () => {
    pinch.onStart?.({});
    pinch.onChange?.({ scaleChange: scale, focalX: 100, focalY: 100 });
    pinch.onEnd?.({});
  });
}

describe('ImageViewer', () => {
  it('shows the photo with its label', async () => {
    const ui = await render(<ImageViewer state={stateOf()} onClose={jest.fn()} />);
    expect(ui.getByLabelText('Första bilden, 1 av 2')).toBeTruthy();
  });

  it('shows nothing without a state or without photos', async () => {
    const none = await render(<ImageViewer state={null} onClose={jest.fn()} />);
    expect(none.queryByLabelText('Stäng')).toBeNull();
    const empty = await render(<ImageViewer state={stateOf(0, [])} onClose={jest.fn()} />);
    expect(empty.queryByLabelText('Stäng')).toBeNull();
  });

  it('starts on the photo that was tapped and counts the pages', async () => {
    const ui = await render(<ImageViewer state={stateOf(1)} onClose={jest.fn()} />);
    expect(ui.getByLabelText('Andra bilden, 2 av 2')).toBeTruthy();
    expect(ui.getByText('2 av 2')).toBeTruthy();
  });

  it('shows no counter for a single photo', async () => {
    const ui = await render(
      <ImageViewer state={stateOf(0, photos.slice(0, 1))} onClose={jest.fn()} />,
    );
    expect(ui.queryByText(/ av /)).toBeNull();
  });

  it('closes with the Stäng button', async () => {
    const onClose = jest.fn();
    const ui = await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await fireEvent.press(ui.getByLabelText('Stäng'));
    expect(onClose).toHaveBeenCalled();
  });

  it('closes when the photo is swiped down', async () => {
    const onClose = jest.fn();
    await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    pan.onBegin?.({});
    pan.onEnd?.(DOWN);
    expect(onClose).toHaveBeenCalled();
  });

  it('pages on a sideways swipe and keeps the viewer open', async () => {
    const onClose = jest.fn();
    const ui = await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await act(async () => {
      pan.onBegin?.({});
      pan.onEnd?.(SIDEWAYS);
    });
    expect(ui.getByLabelText('Andra bilden, 2 av 2')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not close or page when a two-finger pinch at normal size drifts', async () => {
    const onClose = jest.fn();
    const ui = await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await act(async () => {
      pan.onBegin?.({});
      pinch.onStart?.({});
      pan.onChange?.({ numberOfPointers: 2, changeX: -150, changeY: 200 });
      pan.onEnd?.(DOWN);
    });
    await act(async () => {
      pan.onBegin?.({});
      pinch.onStart?.({});
      pan.onChange?.({ numberOfPointers: 2, changeX: -150, changeY: 0 });
      pan.onEnd?.(SIDEWAYS);
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(ui.getByLabelText('Första bilden, 1 av 2')).toBeTruthy();
  });

  it('does not close when a pinch is noticed only through the second finger', async () => {
    const onClose = jest.fn();
    await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await act(async () => {
      pan.onBegin?.({});
      pan.onChange?.({ numberOfPointers: 2, changeX: 0, changeY: 200 });
      pan.onEnd?.(DOWN);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not close when a zoomed pinch ends before the pan has read the new scale', async () => {
    const onClose = jest.fn();
    await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await act(async () => {
      pan.onBegin?.({});
      pinch.onStart?.({});
      pinch.onChange?.({ scaleChange: 2, focalX: 100, focalY: 100 });
      pan.onChange?.({ numberOfPointers: 2, changeX: 0, changeY: 200 });
      pan.onEnd?.(DOWN);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps a zoomed photo open when it is panned down with one finger', async () => {
    const onClose = jest.fn();
    await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await zoomIn();
    await act(async () => {
      pan.onBegin?.({});
      pan.onChange?.({ numberOfPointers: 1, changeX: 0, changeY: 200 });
      pan.onEnd?.(DOWN);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes again after a zoomed photo is zoomed back out', async () => {
    const onClose = jest.fn();
    await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await zoomIn();
    await act(async () => tap.onEnd?.({ x: 100, y: 100 }));
    await act(async () => {
      pan.onBegin?.({});
      pan.onChange?.({ numberOfPointers: 1, changeX: 0, changeY: 200 });
      pan.onEnd?.(DOWN);
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('zooms in on a double tap and out on the next', async () => {
    const onClose = jest.fn();
    await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await act(async () => tap.onEnd?.({ x: 100, y: 100 }));
    await act(async () => {
      pan.onBegin?.({});
      pan.onEnd?.(DOWN);
    });
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => tap.onEnd?.({ x: 100, y: 100 }));
    await act(async () => {
      pan.onBegin?.({});
      pan.onEnd?.(DOWN);
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('a pinch in the last gesture does not follow to the next photo', async () => {
    const onClose = jest.fn();
    const ui = await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    await act(async () => {
      pan.onBegin?.({});
      pinch.onStart?.({});
      pan.onEnd?.(SIDEWAYS);
    });
    expect(ui.getByLabelText('Första bilden, 1 av 2')).toBeTruthy();
    await act(async () => {
      pan.onBegin?.({});
      pan.onEnd?.(SIDEWAYS);
    });
    expect(ui.getByLabelText('Andra bilden, 2 av 2')).toBeTruthy();
    await act(async () => {
      pan.onBegin?.({});
      pan.onEnd?.(DOWN);
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('offers next and previous as screen reader actions and announces the page', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const ui = await render(<ImageViewer state={stateOf()} onClose={jest.fn()} />);
    const photo = ui.getByLabelText('Första bilden, 1 av 2');
    expect(photo.props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual([
      'next',
      'previous',
    ]);
    expect(photo.props.accessibilityHint).toBeUndefined();
    await act(async () =>
      photo.props.onAccessibilityAction({ nativeEvent: { actionName: 'next' } }),
    );
    expect(announce).toHaveBeenCalledWith('2 av 2');
    const second = ui.getByLabelText('Andra bilden, 2 av 2');
    await act(async () =>
      second.props.onAccessibilityAction({ nativeEvent: { actionName: 'previous' } }),
    );
    expect(announce).toHaveBeenLastCalledWith('1 av 2');
    expect(ui.getByLabelText('Första bilden, 1 av 2')).toBeTruthy();
    announce.mockRestore();
  });

  it('has no page actions for a single photo', async () => {
    const ui = await render(
      <ImageViewer state={stateOf(0, photos.slice(0, 1))} onClose={jest.fn()} />,
    );
    expect(ui.getByLabelText('Första bilden').props.accessibilityActions).toBeUndefined();
  });

  it('hands the shown photo to the actions', async () => {
    const actions = jest.fn((photo: { id: string }) => <Text>{`Val för ${photo.id}`}</Text>);
    const ui = await render(
      <ImageViewer state={stateOf(1)} onClose={jest.fn()} actions={actions} />,
    );
    expect(ui.getByText('Val för b')).toBeTruthy();
    expect(ui.getByLabelText('Stäng')).toBeTruthy();
  });
});

describe('useImageViewer', () => {
  it('opens without a place to grow from, and closes', async () => {
    const { result } = await renderHook(() => useImageViewer());
    expect(result.current.state).toBeNull();
    await act(async () => result.current.show(photos, 1));
    expect(result.current.state).toEqual({ photos, index: 1, origin: null });
    await act(async () => result.current.close());
    expect(result.current.state).toBeNull();
  });

  it('measures the place the photo grows from, with its radius', async () => {
    const { result } = await renderHook(() => useImageViewer());
    const from = {
      current: {
        measureInWindow: (done: (x: number, y: number, w: number, h: number) => void) =>
          done(10, 20, 100, 75),
      },
    };
    await act(async () => result.current.show(photos, 0, from as never, 12));
    expect(result.current.state?.origin).toEqual({
      x: 10,
      y: 20,
      width: 100,
      height: 75,
      radius: 12,
    });
  });

  it('opens without a place when the measure never answers', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useImageViewer());
    const from = { current: { measureInWindow: () => {} } };
    await act(async () => result.current.show(photos, 0, from as never, 12));
    expect(result.current.state).toBeNull();
    await act(async () => jest.advanceTimersByTime(149));
    expect(result.current.state).toBeNull();
    await act(async () => jest.advanceTimersByTime(2));
    expect(result.current.state).toEqual({ photos, index: 0, origin: null });
    jest.useRealTimers();
  });

  it('drops a late answer once the timer has opened it', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useImageViewer());
    let answer: (x: number, y: number, w: number, h: number) => void = () => {};
    const from = { current: { measureInWindow: (done: typeof answer) => (answer = done) } };
    await act(async () => result.current.show(photos, 0, from as never, 12));
    await act(async () => jest.advanceTimersByTime(200));
    await act(async () => answer(1, 2, 30, 40));
    expect(result.current.state?.origin).toBeNull();
    jest.useRealTimers();
  });

  it('drops a late answer after a close or a newer show', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useImageViewer());
    const answers: ((x: number, y: number, w: number, h: number) => void)[] = [];
    const from = {
      current: { measureInWindow: (done: (typeof answers)[number]) => answers.push(done) },
    };
    await act(async () => result.current.show(photos, 0, from as never, 12));
    await act(async () => result.current.close());
    await act(async () => answers[0](1, 2, 30, 40));
    expect(result.current.state).toBeNull();
    await act(async () => jest.advanceTimersByTime(300));
    expect(result.current.state).toBeNull();

    await act(async () => result.current.show(photos, 0, from as never, 12));
    await act(async () => result.current.show(photos, 1, from as never, 12));
    await act(async () => answers[1](1, 2, 30, 40));
    expect(result.current.state).toBeNull();
    await act(async () => answers[2](5, 6, 70, 80));
    expect(result.current.state).toEqual({
      photos,
      index: 1,
      origin: { x: 5, y: 6, width: 70, height: 80, radius: 12 },
    });
    jest.useRealTimers();
  });

  it('falls back to a plain open when the place has no size', async () => {
    const { result } = await renderHook(() => useImageViewer());
    const from = {
      current: { measureInWindow: (done: (...n: number[]) => void) => done(0, 0, 0, 0) },
    };
    await act(async () => result.current.show(photos, 0, from as never, 12));
    expect(result.current.state?.origin).toBeNull();
  });
});
