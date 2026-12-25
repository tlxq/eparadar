import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook } from '@testing-library/react-native';
import { Text } from 'react-native';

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

describe('ImageViewer', () => {
  it('shows the photo with its label', async () => {
    const ui = await render(<ImageViewer state={stateOf()} onClose={jest.fn()} />);
    expect(ui.getByLabelText('Första bilden')).toBeTruthy();
  });

  it('shows nothing without a state or without photos', async () => {
    const none = await render(<ImageViewer state={null} onClose={jest.fn()} />);
    expect(none.queryByLabelText('Stäng')).toBeNull();
    const empty = await render(<ImageViewer state={stateOf(0, [])} onClose={jest.fn()} />);
    expect(empty.queryByLabelText('Stäng')).toBeNull();
  });

  it('starts on the photo that was tapped and counts the pages', async () => {
    const ui = await render(<ImageViewer state={stateOf(1)} onClose={jest.fn()} />);
    expect(ui.getByLabelText('Andra bilden')).toBeTruthy();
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
    const { __pan } = jest.requireMock<{
      __pan: { onEnd: (e: Record<string, number>) => void };
    }>('react-native-gesture-handler');
    __pan.onEnd({ translationX: 0, translationY: 200, velocityY: 0 });
    expect(onClose).toHaveBeenCalled();
  });

  it('pages on a sideways swipe and keeps the viewer open', async () => {
    const onClose = jest.fn();
    const ui = await render(<ImageViewer state={stateOf()} onClose={onClose} />);
    const { __pan } = jest.requireMock<{
      __pan: { onEnd: (e: Record<string, number>) => void };
    }>('react-native-gesture-handler');
    await act(async () => __pan.onEnd({ translationX: -150, translationY: 0, velocityY: 0 }));
    expect(ui.getByLabelText('Andra bilden')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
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

  it('falls back to a plain open when the place has no size', async () => {
    const { result } = await renderHook(() => useImageViewer());
    const from = {
      current: { measureInWindow: (done: (...n: number[]) => void) => done(0, 0, 0, 0) },
    };
    await act(async () => result.current.show(photos, 0, from as never, 12));
    expect(result.current.state?.origin).toBeNull();
  });
});
