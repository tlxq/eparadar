import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { SpotSheet } from '@/features/map/components/spot-sheet';
import type { Spot } from '@/features/map/spots';
import { QueryWrapper } from '@/test-utils/query-client';
import { useToastStore } from '@/store/toast';

let mockNewest: Spot[] = [];

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/components/sheet');
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/lib/profile', () => ({
  fetchProfile: () => Promise.resolve({ id: 'c1', display_name: 'Ella', avatar_url: null }),
}));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  spotPhotoReportTarget: jest.fn(),
  useModerationItems: () => () => [],
}));
jest.mock('@/features/map/spot-photo-strip', () => ({ SpotPhotoStrip: () => null }));
jest.mock('@/features/map/warning-votes', () => ({ WarningVoteSection: () => null }));
jest.mock('@/features/map/api', () => ({
  fetchSpots: () => Promise.resolve(mockNewest),
  fetchFriendLocations: jest.fn(),
  addSpotPhoto: jest.fn(),
  deleteSpot: jest.fn(),
}));
jest.mock('@/features/meetups/api', () => ({ fetchMeetupDetail: jest.fn() }));

const HOUR = 3600_000;

function spot(expiresInMs: number): Spot {
  return {
    id: 's1',
    creator_id: 'c1',
    kind: 'ragg',
    name: 'Macken',
    lat: 59.3,
    lng: 18.1,
    warning_type: null,
    visibility: 'friends',
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + expiresInMs).toISOString(),
  };
}

function Host({ initial }: { initial: Spot | null }) {
  const [current, setCurrent] = useState(initial);
  return (
    <SpotSheet spot={current} hereNow={0} myPosition={null} onClose={() => setCurrent(null)} />
  );
}

function renderSheet(initial: Spot | null) {
  return render(<Host initial={initial} />, { wrapper: QueryWrapper });
}

beforeEach(() => {
  useToastStore.setState({ toast: null });
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(Linking.openURL).mockReset();
});

describe('Visa vägen in the pin sheet', () => {
  it('is shown for a pin', async () => {
    await renderSheet(spot(HOUR));
    expect(screen.getByLabelText('Visa vägen')).toBeTruthy();
    expect(screen.getByText('Öppnar din kartapp')).toBeTruthy();
  });

  it('is not shown without a pin', async () => {
    await renderSheet(null);
    expect(screen.queryByLabelText('Visa vägen')).toBeNull();
  });

  it('opens the maps app while the pin is alive', async () => {
    mockNewest = [spot(HOUR)];
    await renderSheet(spot(HOUR));
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledTimes(1));
  });

  it('opens nothing when the pin expired after the sheet opened', async () => {
    mockNewest = [spot(-1000)];
    await renderSheet(spot(HOUR));
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('Platsen syns inte längre.'),
    );
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('opens nothing when the pin was removed after the sheet opened', async () => {
    mockNewest = [];
    await renderSheet(spot(HOUR));
    await fireEvent.press(screen.getByLabelText('Visa vägen'));
    await waitFor(() => expect(useToastStore.getState().toast).not.toBeNull());
    expect(Linking.openURL).not.toHaveBeenCalled();
  });
});
