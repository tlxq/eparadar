import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/features/map/api', () => ({ setLocationSharing: jest.fn() }));
jest.mock('@/features/map/location-sharing', () => ({
  ...(jest.requireActual('@/features/map/location-sharing') as object),
  enableLocationSharing: jest.fn(),
}));

import { showSharingOutcome } from '@/features/map/use-sharing-toggle';
import { useToastStore } from '@/store/toast';

beforeEach(() => useToastStore.setState({ toast: null }));

describe('showSharingOutcome', () => {
  it('says the spot updates while the app is open', () => {
    showSharingOutcome({ failure: null }, true);
    expect(useToastStore.getState().toast).toMatchObject({
      tone: 'success',
      message: 'Dina polare ser dig. Din plats uppdateras medan appen är öppen.',
    });
  });

  it('shows the failure', () => {
    showSharingOutcome({ failure: { message: 'Nej', blocked: false, cancelled: false } }, true);
    expect(useToastStore.getState().toast).toMatchObject({ tone: 'error', message: 'Nej.' });
  });

  it('stays quiet when turning sharing off', () => {
    showSharingOutcome({ failure: null }, false);
    expect(useToastStore.getState().toast).toBeNull();
  });
});
