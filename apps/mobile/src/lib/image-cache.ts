import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { AppState } from 'react-native';

import { ON_WEB } from '@/lib/platform';

export const PHOTO_OWNER_KEY = 'epa-photo-cache-owner';

let queue: Promise<void> = Promise.resolve();
let watching = false;

export function clearPhotoMemory() {
  void Image.clearMemoryCache();
}

export async function clearImageCaches(): Promise<boolean> {
  clearPhotoMemory();
  try {
    return await Image.clearDiskCache();
  } catch {
    return false;
  }
}

async function settle(userId: string | null): Promise<void> {
  const owner = await AsyncStorage.getItem(PHOTO_OWNER_KEY);
  if (owner === userId) return;
  if (!(await clearImageCaches())) return;
  if (userId) await AsyncStorage.setItem(PHOTO_OWNER_KEY, userId);
  else await AsyncStorage.removeItem(PHOTO_OWNER_KEY);
}

export function settlePhotoCache(userId: string | null): Promise<void> {
  if (ON_WEB) return Promise.resolve();
  queue = queue.then(() => settle(userId)).catch(() => {});
  return queue;
}

export function settlePhotoCacheWhenActive(currentUserId: () => string | null) {
  if (watching || ON_WEB) return;
  watching = true;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void settlePhotoCache(currentUserId());
  });
}
