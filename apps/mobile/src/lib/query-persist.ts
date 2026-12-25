import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
  persistQueryClientRestore,
  persistQueryClientSave,
  persistQueryClientSubscribe,
  type PersistedClient,
  type Persister,
} from '@tanstack/query-persist-client-core';
import type { QueryClient } from '@tanstack/react-query';
import * as Application from 'expo-application';
import { AppState } from 'react-native';

import { reportError } from '@/lib/crash-reports';
import { ON_WEB } from '@/lib/platform';
import {
  parseSaved,
  SAVED_MAX_AGE_MS,
  serializeSaved,
  type SavedClient,
} from '@/lib/saved-queries';

export const SAVED_KEY = 'epa-query-cache';
export const RESTORE_WAIT_MS = 1500;
const SAVED_FORMAT = 1;
const WRITE_EVERY_MS = 2000;

type Handle = {
  userId: string;
  open: boolean;
  stop: (() => void) | null;
  flush: (() => Promise<void>) | null;
  ready: Promise<void>;
};

let current: Handle | null = null;
let queue: Promise<void> = Promise.resolve();

function savedBuster(userId: string): string {
  return `${SAVED_FORMAT}:${userId}:${Application.nativeApplicationVersion}:${Application.nativeBuildVersion}`;
}

async function removeSaved(): Promise<void> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await AsyncStorage.removeItem(SAVED_KEY);
      return;
    } catch {}
  }
  reportError(new Error('saved queries could not be deleted'));
}

function persisterFor(handle: Handle, throttleTime: number): Persister {
  const inner = createAsyncStoragePersister({
    storage: {
      getItem: (key) => AsyncStorage.getItem(key),
      setItem: async (key, value) => {
        if (handle.open) await AsyncStorage.setItem(key, value);
      },
      removeItem: removeSaved,
    },
    key: SAVED_KEY,
    throttleTime,
    serialize: (client) => serializeSaved(client as unknown as SavedClient, handle.userId),
    deserialize: (text) => parseSaved(text, handle.userId) as unknown as PersistedClient,
  });
  return {
    persistClient: (client) => (handle.open ? inner.persistClient(client) : undefined),
    restoreClient: async () => {
      const client = await inner.restoreClient();
      return handle.open ? client : undefined;
    },
    removeClient: removeSaved,
  };
}

export function stopQueryPersistence() {
  if (!current) return;
  current.open = false;
  current.stop?.();
  current = null;
}

export function flushSavedQueries(): Promise<void> {
  return current?.flush?.() ?? Promise.resolve();
}

export function wipeSavedQueries(): Promise<void> {
  stopQueryPersistence();
  queue = queue.then(removeSaved);
  return queue;
}

function within(ms: number, work: Promise<void>): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    void work.finally(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export function startQueryPersistence(queryClient: QueryClient, userId: string): Promise<void> {
  if (ON_WEB) return Promise.resolve();
  if (current?.userId === userId) return within(RESTORE_WAIT_MS, current.ready);
  stopQueryPersistence();
  const handle: Handle = {
    userId,
    open: true,
    stop: null,
    flush: null,
    ready: Promise.resolve(),
  };
  current = handle;
  handle.ready = run(handle, queryClient);
  return within(RESTORE_WAIT_MS, handle.ready);
}

async function run(handle: Handle, queryClient: QueryClient) {
  await queue;
  if (!handle.open) return;
  const buster = savedBuster(handle.userId);
  const persister = persisterFor(handle, WRITE_EVERY_MS);
  try {
    await persistQueryClientRestore({
      queryClient,
      persister,
      maxAge: SAVED_MAX_AGE_MS,
      buster,
    });
  } catch {}
  if (!handle.open) return;
  const unsubscribe = persistQueryClientSubscribe({ queryClient, persister, buster });
  const immediate = persisterFor(handle, 0);
  const background = AppState.addEventListener('change', (state) => {
    if (state !== 'active') void handle.flush?.();
  });
  handle.flush = () => persistQueryClientSave({ queryClient, persister: immediate, buster });
  handle.stop = () => {
    unsubscribe();
    background.remove();
  };
}
