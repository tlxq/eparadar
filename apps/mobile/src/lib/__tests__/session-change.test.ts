import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import type { Session } from '@supabase/supabase-js';

import { PHOTO_OWNER_KEY } from '@/lib/image-cache';
import { useMapFilters } from '@/store/map-filters';
import { queryClient } from '@/lib/queryClient';
import { applySession } from '@/lib/session-change';
import { useAuthStore } from '@/store/auth';

const flush = () => new Promise((resolve) => setImmediate(resolve));
const session = (id: string) => ({ user: { id } }) as Session;

describe('applySession', () => {
  afterEach(async () => {
    await flush();
    queryClient.clear();
  });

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

  it('clears the photo caches when the owner is not the signed-in account', async () => {
    const disk = jest.spyOn(Image, 'clearDiskCache').mockResolvedValue(true);
    const memory = jest.spyOn(Image, 'clearMemoryCache').mockResolvedValue(true);
    await AsyncStorage.removeItem(PHOTO_OWNER_KEY);
    await applySession(session('a'));
    await flush();
    disk.mockClear();
    memory.mockClear();
    applySession(null);
    expect(memory).toHaveBeenCalledTimes(1);
    await flush();
    expect(disk).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBeNull();
    await applySession(session('a'));
    await applySession(session('b'));
    await flush();
    expect(disk).toHaveBeenCalledTimes(3);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBe('b');
    disk.mockRestore();
    memory.mockRestore();
  });

  it('clears photos left by someone else at a start without a previous user', async () => {
    const disk = jest.spyOn(Image, 'clearDiskCache').mockResolvedValue(true);
    await AsyncStorage.setItem(PHOTO_OWNER_KEY, 'a');
    await applySession(null);
    await flush();
    expect(disk).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBeNull();
    disk.mockRestore();
  });

  it('keeps the photo caches when the same user’s token refreshes', async () => {
    const disk = jest.spyOn(Image, 'clearDiskCache').mockResolvedValue(true);
    await AsyncStorage.setItem(PHOTO_OWNER_KEY, 'a');
    await applySession(session('a'));
    await applySession(session('a'));
    await flush();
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
