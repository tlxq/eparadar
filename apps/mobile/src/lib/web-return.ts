import type { Href } from 'expo-router';
import { Platform } from 'react-native';

const RETURN_PATHS = new Set(['/delete-account']);

function initialPath(): Href | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const path = window.location.pathname.replace(/\.html$/, '');
  return RETURN_PATHS.has(path) ? (path as Href) : null;
}

let pending = initialPath();

export function clearWebReturn() {
  pending = null;
}

export function takeWebReturn(): Href | null {
  const path = pending;
  pending = null;
  return path;
}
