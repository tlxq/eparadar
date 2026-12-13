import type { Href } from 'expo-router';
import { ON_WEB } from '@/lib/platform';

const RETURN_PATHS = new Set(['/delete-account']);

function initialPath(): Href | null {
  if (!ON_WEB || typeof window === 'undefined') return null;
  const path = window.location.pathname.replace(/\.html$/, '');
  return RETURN_PATHS.has(path) ? (path as Href) : null;
}

let pending = initialPath();

export function clearWebReturn() {
  pending = null;
}

function takeWebReturn(): Href | null {
  const path = pending;
  pending = null;
  return path;
}

export function signedInHome(): Href {
  return takeWebReturn() ?? (ON_WEB ? '/profile' : '/karta');
}
