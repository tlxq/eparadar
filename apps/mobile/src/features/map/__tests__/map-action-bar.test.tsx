import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';

import { MapActionBar } from '@/features/map/components/map-action-bar';
import { MapTopBar } from '@/features/map/components/map-top-bar';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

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

async function renderTop(ghost: boolean, sharingEndsAt: string | null = null) {
  const onOpenMe = jest.fn();
  const view = await render(
    <MapTopBar
      top={0}
      name="Demo Förare"
      ghost={ghost}
      sharingEndsAt={sharingEndsAt}
      onOpenMe={onOpenMe}
    />,
  );
  return { view, onOpenMe };
}

describe('MapActionBar', () => {
  it('has Sätt ut as one button that opens the place menu', async () => {
    const { view } = await renderBar();
    const place = view.getByLabelText('Sätt ut på kartan');
    expect(place.props.accessibilityRole).toBe('button');
    expect(view.getByText('Sätt ut')).toBeTruthy();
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

describe('MapTopBar', () => {
  it('opens my sheet from the avatar', async () => {
    const { view, onOpenMe } = await renderTop(false);
    await fireEvent.press(view.getByLabelText('Du, Delar din plats. Öppna din plats och status'));
    expect(onOpenMe).toHaveBeenCalledTimes(1);
  });

  it('says ghost mode is on in words', async () => {
    const { view } = await renderTop(true);
    expect(view.getByText('Gömd')).toBeTruthy();
    expect(view.getByLabelText('Du, Gömd. Öppna din plats och status')).toBeTruthy();
  });

  it('shows when timed sharing ends', async () => {
    const { view } = await renderTop(false, '14:20');
    expect(view.getByText('Delar till 14:20')).toBeTruthy();
  });

  it('shows no pill when sharing has no end', async () => {
    const { view } = await renderTop(false);
    expect(view.queryByText(/Gömd|Delar till/)).toBeNull();
  });

  it('hides a layer from the layers sheet', async () => {
    const { view } = await renderTop(false);
    await fireEvent.press(view.getByLabelText('Välj vad kartan visar'));
    const friends = view.getByLabelText('Visa polare på kartan', { includeHiddenElements: true });
    await fireEvent(friends, 'valueChange', false);
    expect(view.getByLabelText('Välj vad kartan visar, något är dolt')).toBeTruthy();
  });
});
