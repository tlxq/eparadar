import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
  persistQueryClientRestore,
  persistQueryClientSubscribe,
  type PersistedClient,
  type Persister,
} from '@tanstack/query-persist-client-core';
import type { QueryClient } from '@tanstack/react-query';
import * as Application from 'expo-application';

import { ON_WEB } from '@/lib/platform';
import { parseSaved, serializeSaved, type SavedClient } from '@/lib/saved-queries';
import { DAY_MS } from '@/lib/time';

export const SAVED_KEY_PREFIX = 'epa-query-cache:';
export const SAVED_MAX_AGE_MS = DAY_MS;
const SAVED_FORMAT = 1;
const WRITE_EVERY_MS = 2000;

type Handle = {
  userId: string;
  open: boolean;
  unsubscribe: (() => void) | null;
  ready: Promise<void>;
};

let current: Handle | null = null;
let queue: Promise<void> = Promise.resolve();

function savedBuster(): string {
  return `${SAVED_FORMAT}:${Application.nativeApplicationVersion}:${Application.nativeBuildVersion}`;
}

function persisterFor(handle: Handle): Persister {
  const inner = createAsyncStoragePersister({
    storage: {
      getItem: (key) => AsyncStorage.getItem(key),
      setItem: async (key, value) => {
        if (handle.open) await AsyncStorage.setItem(key, value);
      },
      removeItem: (key) => AsyncStorage.removeItem(key),
    },
    key: SAVED_KEY_PREFIX + handle.userId,
    throttleTime: WRITE_EVERY_MS,
    serialize: (client) => serializeSaved(client as unknown as SavedClient, handle.userId),
    deserialize: (text) => parseSaved(text, handle.userId) as unknown as PersistedClient,
  });
  return {
    persistClient: (client) => (handle.open ? inner.persistClient(client) : undefined),
    restoreClient: async () => {
      const client = await inner.restoreClient();
      return handle.open ? client : undefined;
    },
    removeClient: () => inner.removeClient(),
  };
}

export function stopQueryPersistence() {
  if (!current) return;
  current.open = false;
  current.unsubscribe?.();
  current = null;
}

export function wipeSavedQueries(): Promise<void> {
  stopQueryPersistence();
  queue = queue
    .then(async () => {
      const keys = await AsyncStorage.getAllKeys();
      for (const key of keys) {
        if (key.startsWith(SAVED_KEY_PREFIX)) await AsyncStorage.removeItem(key);
      }
    })
    .catch(() => {});
  return queue;
}

async function removeOtherUsers(userId: string) {
  const keys = await AsyncStorage.getAllKeys();
  for (const key of keys) {
    if (key.startsWith(SAVED_KEY_PREFIX) && key !== SAVED_KEY_PREFIX + userId) {
      await AsyncStorage.removeItem(key);
    }
  }
}

export function startQueryPersistence(queryClient: QueryClient, userId: string): Promise<void> {
  if (ON_WEB) return Promise.resolve();
  if (current?.userId === userId) return current.ready;
  stopQueryPersistence();
  const handle: Handle = { userId, open: true, unsubscribe: null, ready: Promise.resolve() };
  current = handle;
  handle.ready = run(handle, queryClient);
  return handle.ready;
}

async function run(handle: Handle, queryClient: QueryClient) {
  const { userId } = handle;
  await queue;
  await removeOtherUsers(userId).catch(() => {});
  if (!handle.open) return;
  const persister = persisterFor(handle);
  try {
    await persistQueryClientRestore({
      queryClient,
      persister,
      maxAge: SAVED_MAX_AGE_MS,
      buster: savedBuster(),
    });
  } catch {
    await Promise.resolve(persister.removeClient()).catch(() => {});
  }
  if (!handle.open) return;
  handle.unsubscribe = persistQueryClientSubscribe({
    queryClient,
    persister,
    buster: savedBuster(),
    dehydrateOptions: { shouldDehydrateMutation: () => false },
  });
}
