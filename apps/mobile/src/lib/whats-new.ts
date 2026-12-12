import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export const LAST_SEEN_VERSION_KEY = 'whats-new-version';

type WhatsNewLines =
  readonly [string] | readonly [string, string] | readonly [string, string, string];

const WHATS_NEW: Record<string, WhatsNewLines> = {};

export async function claimWhatsNew(
  version: string,
  notes: Record<string, WhatsNewLines> = WHATS_NEW,
): Promise<WhatsNewLines | null> {
  try {
    const seen = await AsyncStorage.getItem(LAST_SEEN_VERSION_KEY);
    if (seen === version) return null;
    await AsyncStorage.setItem(LAST_SEEN_VERSION_KEY, version);
    if (seen === null) return null;
    return notes[version] ?? null;
  } catch {
    return null;
  }
}

export function useWhatsNew(enabled: boolean) {
  const [lines, setLines] = useState<WhatsNewLines | null>(null);

  useEffect(() => {
    const version = Constants.expoConfig?.version;
    if (!enabled || !version || Platform.OS === 'web') return;
    let current = true;
    claimWhatsNew(version).then((found) => {
      if (current && found) setLines(found);
    });
    return () => {
      current = false;
    };
  }, [enabled]);

  return { lines, dismiss: () => setLines(null) };
}
