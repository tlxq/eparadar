const RETRY_WHILE_FAILED_MS = 15000;

type RefetchInterval = (query: { state: { status: string } }) => number | false;

export function retryWhileFailed(otherwise: number | false = false): RefetchInterval {
  return (query) => (query.state.status === 'error' ? RETRY_WHILE_FAILED_MS : otherwise);
}
