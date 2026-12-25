import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { BackHandler, Platform } from 'react-native';

import { MapActionBar } from '@/features/map/components/map-action-bar';

Platform.OS = 'android';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

type BackHandlerFn = Parameters<typeof BackHandler.addEventListener>[1];
const backHandlers: BackHandlerFn[] = [];
jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
  backHandlers.push(handler);
  return {
    remove: () => {
      backHandlers.splice(backHandlers.indexOf(handler), 1);
    },
  };
});

jest.mock('@/hooks/use-signed-url', () => ({
  useSignedUrl: () => ({ data: null }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

async function renderBar() {
  const onLocate = jest.fn();
  const onPlaceMeet = jest.fn();
  const onPlaceWarning = jest.fn();
  const view = await render(
    <MapActionBar
      bottom={0}
      onPlaceRagga={jest.fn()}
      onPlaceWarning={onPlaceWarning}
      onPlaceMeet={onPlaceMeet}
      onLocate={onLocate}
      following={false}
      locating={false}
    />,
  );
  return { view, onLocate, onPlaceMeet, onPlaceWarning };
}

describe('MapActionBar', () => {
  it('has a round plus that opens the dial with Ställe, Varning and Häng', async () => {
    const { view } = await renderBar();
    const place = view.getByLabelText('Sätt ut på kartan');
    expect(place.props.accessibilityRole).toBe('button');
    expect(view.queryByTestId('place-dial')).toBeNull();
    await fireEvent.press(place);
    expect(view.getByTestId('place-dial')).toBeTruthy();
    expect(view.getByText('Ställe')).toBeTruthy();
    expect(view.getByText('Varning')).toBeTruthy();
    expect(view.getByText('Häng')).toBeTruthy();
    expect(view.getByLabelText('Stäng').props.accessibilityState.expanded).toBe(true);
  });

  it('closes the dial on an outside tap and on back', async () => {
    const { view } = await renderBar();
    await fireEvent.press(view.getByLabelText('Sätt ut på kartan'));
    await fireEvent.press(view.getByTestId('dial-scrim'));
    expect(view.queryByTestId('place-dial')).toBeNull();
    await fireEvent.press(view.getByLabelText('Sätt ut på kartan'));
    await act(async () => {
      backHandlers.at(-1)?.(undefined as never);
    });
    expect(view.queryByTestId('place-dial')).toBeNull();
  });

  it('places a ställe straight from the dial', async () => {
    const onPlaceRagga = jest.fn();
    const view = await render(
      <MapActionBar
        bottom={0}
        onPlaceRagga={onPlaceRagga}
        onPlaceWarning={jest.fn()}
        onPlaceMeet={jest.fn()}
        onLocate={jest.fn()}
        following={false}
        locating={false}
      />,
    );
    await fireEvent.press(view.getByLabelText('Sätt ut på kartan'));
    await fireEvent.press(view.getByLabelText('Ställe'));
    expect(onPlaceRagga).toHaveBeenCalledTimes(1);
    expect(view.queryByTestId('place-dial')).toBeNull();
  });

  it('asks which kind of häng in a second step and passes the pick on', async () => {
    jest.useFakeTimers();
    const { view, onPlaceMeet } = await renderBar();
    await fireEvent.press(view.getByLabelText('Sätt ut på kartan'));
    await fireEvent.press(view.getByLabelText('Häng'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300);
    });
    expect(view.getByText('Vad för häng?')).toBeTruthy();
    await fireEvent.press(view.getByLabelText('Snack'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300);
    });
    expect(onPlaceMeet).toHaveBeenCalledWith('hang');
    jest.useRealTimers();
  });

  it('asks which warning in a second step and passes the pick on', async () => {
    jest.useFakeTimers();
    const { view, onPlaceWarning } = await renderBar();
    await fireEvent.press(view.getByLabelText('Sätt ut på kartan'));
    await fireEvent.press(view.getByLabelText('Varning'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300);
    });
    expect(view.getByText('Vad varnar du för?')).toBeTruthy();
    await fireEvent.press(view.getByLabelText('Halka'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300);
    });
    expect(onPlaceWarning).toHaveBeenCalledWith('halka');
    jest.useRealTimers();
  });

  it('follows me on the map with one tap', async () => {
    const { view, onLocate } = await renderBar();
    await fireEvent.press(view.getByLabelText('Följ mig på kartan'));
    expect(onLocate).toHaveBeenCalledTimes(1);
  });
});
