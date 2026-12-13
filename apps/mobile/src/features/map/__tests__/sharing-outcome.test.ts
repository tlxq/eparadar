import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/features/map/api', () => ({ setLocationSharing: jest.fn() }));
jest.mock('@/lib/location-sharing', () => ({
  ...(jest.requireActual('@/lib/location-sharing') as object),
  enableLocationSharing: jest.fn(),
}));
jest.mock('@/lib/location-task', () => ({
  requestBackgroundLocation: jest.fn(),
  startLocationSharing: jest.fn(),
  stopLocationSharingQuietly: jest.fn(),
}));

import { showSharingOutcome } from '@/features/map/use-sharing-toggle';
import { useToastStore } from '@/store/toast';

beforeEach(() => useToastStore.setState({ toast: null }));

describe('showSharingOutcome', () => {
  it('confirms when background sharing is on', () => {
    showSharingOutcome({ failure: null, background: true }, true);
    expect(useToastStore.getState().toast?.tone).toBe('success');
  });

  it('says the truth when background was declined, also on the map path', () => {
    showSharingOutcome({ failure: null, background: false }, true);
    expect(useToastStore.getState().toast).toMatchObject({
      tone: 'info',
      message:
        'Dina polare ser dig när appen är öppen. Slå på ”Dela även när appen är stängd” i Inställningar.',
    });
  });

  it('shows the failure', () => {
    showSharingOutcome(
      { failure: { message: 'Nej', blocked: false, cancelled: false }, background: false },
      true,
    );
    expect(useToastStore.getState().toast).toMatchObject({ tone: 'error', message: 'Nej.' });
  });

  it('stays quiet when turning sharing off', () => {
    showSharingOutcome({ failure: null, background: false }, false);
    expect(useToastStore.getState().toast).toBeNull();
  });
});
