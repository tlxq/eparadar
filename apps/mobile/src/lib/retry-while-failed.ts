const RETRY_WHILE_FAILED_MS = 15000;

export function retryWhileFailed(query: { state: { status: string } }) {
  return query.state.status === 'error' ? RETRY_WHILE_FAILED_MS : false;
}
