import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import type { Session } from '@supabase/supabase-js';

import { useMapFilters } from '@/features/map/use-map-filters';
import { queryClient } from '@/lib/queryClient';
import { applySession } from '@/lib/session-change';
import { useAuthStore } from '@/store/auth';

const session = (id: string) => ({ user: { id } }) as Session;

describe('applySession', () => {
  afterEach(() => queryClient.clear());

  beforeEach(() => {
    useAuthStore.getState().setSession(null);
    queryClient.clear();
  });

  it('drops the last user’s data when someone else signs in', () => {
    applySession(session('a'));
    queryClient.setQueryData(['posts'], ['a’s post']);
    applySession(session('b'));
    expect(queryClient.getQueryData(['posts'])).toBeUndefined();
    expect(useAuthStore.getState().session?.user.id).toBe('b');
  });

  it('drops the data on sign-out', () => {
    applySession(session('a'));
    queryClient.setQueryData(['posts'], ['a’s post']);
    applySession(null);
    expect(queryClient.getQueryData(['posts'])).toBeUndefined();
  });

  it('keeps the data when the same user’s token refreshes', () => {
    applySession(session('a'));
    queryClient.setQueryData(['posts'], ['a’s post']);
    applySession(session('a'));
    expect(queryClient.getQueryData(['posts'])).toEqual(['a’s post']);
  });

  it('shows every map layer again when someone else signs in', () => {
    applySession(session('a'));
    useMapFilters.getState().toggle('friends');
    applySession(null);
    applySession(session('b'));
    expect(useMapFilters.getState().hidden).toEqual([]);
  });

  it('keeps the map layers when the same user’s token refreshes', () => {
    applySession(session('a'));
    useMapFilters.getState().reset();
    useMapFilters.getState().toggle('friends');
    applySession(session('a'));
    expect(useMapFilters.getState().hidden).toEqual(['friends']);
  });
});
