import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { MapList, type MapListLayers } from '@/features/map/components/map-list';
import { MapListButton } from '@/features/map/components/map-list-button';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

const NOW = 1_700_000_000_000;
const HERE = { lat: 59.33, lng: 18.06 };

const layers: MapListLayers = {
  friends: [
    {
      id: 'f-exact',
      lat: 59.331,
      lng: 18.06,
      label: 'Maja',
      avatarUrl: null,
      approximate: false,
      ring: null,
      heading: null,
      moving: false,
      updatedAt: NOW - 5 * 60_000,
      status: null,
      statusExpiresAt: null,
    },
    {
      id: 'f-approx',
      lat: 59.34,
      lng: 18.07,
      label: 'Nils',
      avatarUrl: null,
      approximate: true,
      ring: null,
      heading: null,
      moving: false,
      updatedAt: NOW - 20 * 60_000,
      status: null,
      statusExpiresAt: null,
    },
  ],
  spots: [
    {
      id: 's-ragg',
      kind: 'ragg',
      lat: 59.332,
      lng: 18.06,
      title: 'Macken',
      icon: 'sparkles',
      hereNow: 2,
      photoCount: 0,
      expiresAt: NOW + 3_600_000,
      createdAt: NOW - 3_600_000,
      mine: false,
    },
    {
      id: 's-warn',
      kind: 'varning',
      lat: 59.333,
      lng: 18.06,
      title: 'Poliskontroll',
      icon: 'warning',
      hereNow: 0,
      photoCount: 0,
      expiresAt: NOW + 3_600_000,
      createdAt: NOW - 3_600_000,
      mine: false,
    },
  ],
  meetups: [],
  posts: [],
} as unknown as MapListLayers;

async function renderList(over: Partial<React.ComponentProps<typeof MapList>> = {}) {
  const handlers = {
    onClose: jest.fn(),
    onOpenFriend: jest.fn(),
    onOpenSpot: jest.fn(),
    onOpenMeetup: jest.fn(),
    onOpenPost: jest.fn(),
  };
  const view = await render(
    <MapList visible layers={layers} position={HERE} now={NOW} {...handlers} {...over} />,
  );
  return { view, handlers };
}

describe('MapList', () => {
  it('lists friends, spots and warnings from the map data', async () => {
    const { view: ui } = await renderList();
    expect(ui.getByText('Maja')).toBeTruthy();
    expect(ui.getByText('Nils')).toBeTruthy();
    expect(ui.getByText('Macken')).toBeTruthy();
    expect(ui.getByText('Poliskontroll')).toBeTruthy();
  });

  it('gives no distance for an approximate friend', async () => {
    const { view: ui } = await renderList();
    const approx = ui.getByLabelText(/^Nils/);
    expect(approx.props.accessibilityLabel).toContain('Ungefärlig plats');
    expect(approx.props.accessibilityLabel).not.toContain('från dig');
    const exact = ui.getByLabelText(/^Maja/);
    expect(exact.props.accessibilityLabel).toContain('från dig');
  });

  it('opens what a map tap opens', async () => {
    const { view: ui, handlers } = await renderList();
    await fireEvent.press(ui.getByText('Maja'));
    expect(handlers.onOpenFriend).toHaveBeenCalledWith('f-exact');
    await fireEvent.press(ui.getByText('Macken'));
    expect(handlers.onOpenSpot).toHaveBeenCalledWith('s-ragg');
    await fireEvent.press(ui.getByText('Poliskontroll'));
    expect(handlers.onOpenSpot).toHaveBeenCalledWith('s-warn');
  });

  it('says why it is empty when the map shows nothing', async () => {
    const { view: ui } = await renderList({
      layers: { friends: [], spots: [], meetups: [], posts: [] },
    });
    expect(ui.getByText('Inget på kartan')).toBeTruthy();
    expect(ui.getByText(/Dolda lager listas inte/)).toBeTruthy();
  });

  it('closes from the action in the empty state', async () => {
    const { view: ui, handlers } = await renderList({
      layers: { friends: [], spots: [], meetups: [], posts: [] },
    });
    await fireEvent.press(ui.getByText('Stäng'));
    expect(handlers.onClose).toHaveBeenCalled();
  });
});

describe('MapListButton', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is hidden when no screen reader is on', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const ui = await render(<MapListButton bottom={0} onPress={jest.fn()} />);
    await act(async () => {});
    expect(ui.queryByLabelText('Visa som lista')).toBeNull();
  });

  it('shows and opens the list when a screen reader is on', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    const onPress = jest.fn();
    const ui = await render(<MapListButton bottom={0} onPress={onPress} />);
    await act(async () => {});
    await fireEvent.press(ui.getByLabelText('Visa som lista'));
    expect(onPress).toHaveBeenCalled();
  });
});
