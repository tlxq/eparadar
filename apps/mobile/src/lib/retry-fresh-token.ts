const FRESH_TOKEN_RETRY_MS = 1000;

async function isTokenTooFresh(response: Response): Promise<boolean> {
  if (response.status !== 401) return false;
  const body = await response
    .clone()
    .json()
    .catch(() => null);
  return (body as { code?: unknown } | null)?.code === 'PGRST303';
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
