const SETTLE_MS = 1250;

function issuedAtMs(authorization: string | null): number | null {
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const { iat } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof iat === 'number' ? iat * 1000 : null;
  } catch {
    return null;
  }
}

export function msUntilTokenSettled(authorization: string | null, nowMs: number): number {
  const issued = issuedAtMs(authorization);
  if (issued === null) return 0;
  return Math.min(SETTLE_MS, Math.max(0, issued + SETTLE_MS - nowMs));
}

export async function waitForFreshToken(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : {}));
  const wait = msUntilTokenSettled(headers.get('authorization'), Date.now());
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}
