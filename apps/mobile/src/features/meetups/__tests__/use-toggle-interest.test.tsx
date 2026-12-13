import { describe, expect, it, jest } from '@jest/globals';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useToggleInterest } from '@/features/meetups/hooks';
import { setInterested } from '@/features/meetups/api';
import { createTestQueryClient } from '@/test-utils/query-client';

const mockToast = jest.fn();

jest.mock('@/store/toast', () => ({ showToast: (toast: unknown) => mockToast(toast) }));
jest.mock('@/features/meetups/api', () => ({ setInterested: jest.fn() }));
jest.mock('@/hooks/use-realtime-table', () => ({ useRealtimeTable: jest.fn() }));
jest.mock('@/lib/push-notifications', () => ({ maybeRequestNotificationPermission: jest.fn() }));
jest.mock('@/lib/store-rating', () => ({ recordMeetupJoined: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));
jest.mock('expo-location', () => ({}));

describe('useToggleInterest', () => {
  it('shows an error toast when the answer fails', async () => {
    jest.mocked(setInterested).mockRejectedValueOnce(new Error('boom'));
    const client = createTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useToggleInterest('m1', 'me'), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(true).catch(() => undefined);
    });
    expect(mockToast).toHaveBeenCalledWith({
      tone: 'error',
      message: 'Kunde inte svara. Testa igen.',
    });
  });
});
