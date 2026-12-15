const KEY = 'eparadar.demo';

function readDemoCode(): string | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  const fromLink = new URLSearchParams(window.location.search).get('demo');
  if (fromLink) window.sessionStorage.setItem(KEY, fromLink);
  return window.sessionStorage.getItem(KEY);
}

export const DEMO_CODE = readDemoCode();
