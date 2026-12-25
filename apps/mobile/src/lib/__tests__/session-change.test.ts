import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Image } from 'expo-image';
import type { Session } from '@supabase/supabase-js';

import { useMapFilters } from '@/store/map-filters';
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

  it('clears both photo caches on sign-out and when someone else signs in', () => {
    const disk = jest.spyOn(Image, 'clearDiskCache').mockResolvedValue(true);
    const memory = jest.spyOn(Image, 'clearMemoryCache').mockResolvedValue(true);
    applySession(session('a'));
    expect(disk).not.toHaveBeenCalled();
    applySession(null);
    expect(disk).toHaveBeenCalledTimes(1);
    expect(memory).toHaveBeenCalledTimes(1);
    applySession(session('a'));
    applySession(session('b'));
    expect(disk).toHaveBeenCalledTimes(2);
    expect(memory).toHaveBeenCalledTimes(2);
    disk.mockRestore();
    memory.mockRestore();
  });

  it('keeps the photo caches when the same user’s token refreshes', () => {
    const disk = jest.spyOn(Image, 'clearDiskCache').mockResolvedValue(true);
    applySession(session('a'));
    applySession(session('a'));
    expect(disk).not.toHaveBeenCalled();
    disk.mockRestore();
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
