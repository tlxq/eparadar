import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FriendStatusCard, hasActiveStatus } from '@/features/map/components/friend-status-card';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const HOUR = 60 * 60 * 1000;

async function renderCard(
  setAgoMs: number,
  expiresInMs = HOUR - setAgoMs,
  statusSetAt: number | null = Date.now() - setAgoMs,
) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const onClose = jest.fn();
  const onOpenProfile = jest.fn();
  const friend = {
    id: 'f1',
    label: 'Ella Ek',
    status: 'Vid macken',
    statusExpiresAt: Date.now() + expiresInMs,
    statusSetAt,
  };
  const utils = await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FriendStatusCard
        friend={friend}
        anchor={{ x: 180, y: 400, at: Date.now() }}
        onClose={onClose}
        onOpenProfile={onOpenProfile}
      />
    </SafeAreaProvider>,
  );
  return { ...utils, onClose, onOpenProfile };
}

describe('FriendStatusCard', () => {
  it('shows the name, the status and how long ago it was set', async () => {
    const { getByText } = await renderCard(12 * 60 * 1000);
    expect(getByText('Ella Ek')).toBeTruthy();
    expect(getByText('Vid macken')).toBeTruthy();
    expect(getByText('för 12 min sedan')).toBeTruthy();
  });

  it('takes the time from when the status was set, not from the expiry', async () => {
    const { getByText } = await renderCard(12 * 60 * 1000, 5 * HOUR);
    expect(getByText('för 12 min sedan')).toBeTruthy();
  });

  it('reads out the name and status without a dangling comma when the time is unknown', async () => {
    const { getByLabelText } = await renderCard(0, HOUR, null);
    expect(getByLabelText('Ella Ek, Vid macken')).toBeTruthy();
  });

  it('opens the profile and closes on a tap', async () => {
    const { getByText, onClose, onOpenProfile } = await renderCard(60 * 1000);
    await fireEvent.press(getByText('Ella Ek'));
    expect(onClose).toHaveBeenCalled();
    expect(onOpenProfile).toHaveBeenCalledWith('f1');
  });

  it('shows nothing once the status has expired', async () => {
    const { queryByText } = await renderCard(HOUR + 1000);
    expect(queryByText('Ella Ek')).toBeNull();
  });

  it('counts a missing expiry as no active status', () => {
    expect(hasActiveStatus({ status: 'x', statusExpiresAt: null })).toBe(false);
  });
});
