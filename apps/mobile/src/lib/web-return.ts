import type { Href } from 'expo-router';
import { ON_WEB } from '@/lib/platform';

const RETURN_PATHS = new Set(['/delete-account']);
const POLARE_PATH = /^\/u\/[a-z0-9._]{3,20}$/i;

function initialPath(): Href | null {
  if (!ON_WEB || typeof window === 'undefined') return null;
  const path = window.location.pathname.replace(/\.html$/, '');
  return RETURN_PATHS.has(path) || POLARE_PATH.test(path) ? (path as Href) : null;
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
