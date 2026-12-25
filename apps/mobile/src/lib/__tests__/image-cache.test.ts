import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { AppState } from 'react-native';

import { PHOTO_OWNER_KEY, settlePhotoCache, settlePhotoCacheWhenActive } from '@/lib/image-cache';

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('photo cache owner', () => {
  let disk: jest.SpiedFunction<typeof Image.clearDiskCache>;
  let memory: jest.SpiedFunction<typeof Image.clearMemoryCache>;

  beforeEach(async () => {
    await AsyncStorage.removeItem(PHOTO_OWNER_KEY);
    disk = jest.spyOn(Image, 'clearDiskCache').mockResolvedValue(true);
    memory = jest.spyOn(Image, 'clearMemoryCache').mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('takes the cache for the first account that signs in', async () => {
    await settlePhotoCache('a');
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBe('a');
  });

  it('leaves the photos alone for the account that owns them', async () => {
    await settlePhotoCache('a');
    disk.mockClear();
    await settlePhotoCache('a');
    expect(disk).not.toHaveBeenCalled();
  });

  it('clears when someone else is signed in', async () => {
    await settlePhotoCache('a');
    disk.mockClear();
    await settlePhotoCache('b');
    expect(disk).toHaveBeenCalledTimes(1);
    expect(memory).toHaveBeenCalled();
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBe('b');
  });

  it('clears at a start with no session, as with an expired sign-in', async () => {
    await AsyncStorage.setItem(PHOTO_OWNER_KEY, 'a');
    await settlePhotoCache(null);
    expect(disk).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBeNull();
  });

  it('does nothing with no session and no owner', async () => {
    await settlePhotoCache(null);
    expect(disk).not.toHaveBeenCalled();
  });

  it('keeps the owner mark when the disk clear did not work, and tries again', async () => {
    await AsyncStorage.setItem(PHOTO_OWNER_KEY, 'a');
    disk.mockResolvedValueOnce(false);
    await settlePhotoCache(null);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBe('a');
    await settlePhotoCache(null);
    expect(disk).toHaveBeenCalledTimes(2);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBeNull();
  });

  it('keeps the owner mark when the disk clear throws', async () => {
    await AsyncStorage.setItem(PHOTO_OWNER_KEY, 'a');
    disk.mockRejectedValueOnce(new Error('no activity'));
    await settlePhotoCache('b');
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBe('a');
  });

  it('clears photos of an unknown owner when someone signs in', async () => {
    await settlePhotoCache('a');
    expect(disk).toHaveBeenCalledTimes(1);
  });

  it('checks again when the app comes to the foreground', async () => {
    let listener: (state: string) => void = () => {};
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      handler: (state: string) => void,
    ) => {
      listener = handler;
      return { remove: () => {} };
    }) as never);
    let user: string | null = 'a';
    settlePhotoCacheWhenActive(() => user);
    await settlePhotoCache('a');
    disk.mockClear();
    user = null;
    listener('background');
    await flush();
    expect(disk).not.toHaveBeenCalled();
    listener('active');
    await flush();
    expect(disk).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(PHOTO_OWNER_KEY)).toBeNull();
  });
});
