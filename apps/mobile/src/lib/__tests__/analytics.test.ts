import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockInsert = jest.fn((_row: unknown) => Promise.resolve({ error: null }));
const mockFrom = jest.fn((_table: string) => ({ insert: mockInsert }));
let mockSession: { user: { id: string } } | null = null;

jest.mock('@/lib/supabase', () => ({
  supabase: { from: (table: string) => mockFrom(table) },
}));
jest.mock('@/store/auth', () => ({
  useAuthStore: { getState: () => ({ session: mockSession }) },
}));

import { trackEvent } from '@/lib/analytics';

describe('trackEvent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends nothing when signed out', () => {
    mockSession = null;
    trackEvent('app_opened');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('records the event under the signed-in user', () => {
    mockSession = { user: { id: 'u1' } };
    trackEvent('app_opened');
    expect(mockFrom).toHaveBeenCalledWith('analytics_events');
    expect(mockInsert.mock.calls[0]?.[0]).toMatchObject({
      user_id: 'u1',
      event_name: 'app_opened',
    });
  });
});
