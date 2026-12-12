const FRESH_TOKEN_RETRY_MS = 1000;
const FUTURE_TOKEN_MESSAGE = 'JWT issued at future';

async function isTokenTooFresh(response: Response): Promise<boolean> {
  if (response.status !== 401) return false;
  const body = await response
    .clone()
    .json()
    .catch(() => null);
  const { code, message } = (body ?? {}) as { code?: unknown; message?: unknown };
  return code === 'PGRST303' && message === FUTURE_TOKEN_MESSAGE;
}

export async function retryWhenTokenTooFresh(
  response: Response,
  retry: () => Promise<Response>,
  waitMs = FRESH_TOKEN_RETRY_MS,
): Promise<Response> {
  if (!(await isTokenTooFresh(response))) return response;
  await new Promise((resolve) => setTimeout(resolve, waitMs));
  return retry();
}
