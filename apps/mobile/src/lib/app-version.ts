import * as Application from 'expo-application';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

export const VERSION_URL = 'https://eparadar.se/app/version.json';
const STORE_APP_ID = 'com.tlxq.eparadar';
const TIMEOUT_MS = 5000;

type Rule = { minBuild?: unknown; store?: unknown };

export function storeLinkIfTooOld(
  file: unknown,
  platform: string,
  build: string | null,
): string | null {
  if (!file || typeof file !== 'object') return null;
  const rule = (file as Record<string, Rule | undefined>)[platform];
  if (!rule || typeof rule.minBuild !== 'number') return null;
  if (typeof rule.store !== 'string' || !rule.store.startsWith('https://')) return null;
  if (!build || !/^\d+$/.test(build)) return null;
  return Number(build) < rule.minBuild ? rule.store : null;
}

export async function fetchStoreLinkIfTooOld(): Promise<string | null> {
  if (Application.applicationId !== STORE_APP_ID) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(VERSION_URL, { signal: controller.signal });
    if (!response.ok) return null;
    return storeLinkIfTooOld(await response.json(), Platform.OS, Application.nativeBuildVersion);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function useStoreLinkIfTooOld(): string | null {
  const [storeLink, setStoreLink] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    const check = () =>
      fetchStoreLinkIfTooOld().then((link) => {
        if (current) setStoreLink(link);
      });
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);

  return storeLink;
}

export const GET_APP_URL = 'https://eparadar.se';
