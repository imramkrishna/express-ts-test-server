export interface RetryOptions {
  /** Extra attempts after the first one. */
  retries: number;
  /** Per-attempt timeout. */
  timeoutMs: number;
  /** Base delay between attempts; doubles after each retry. */
  backoffMs: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * fetch() with a per-attempt timeout, retrying on network errors, timeouts
 * and 5xx responses. 4xx responses are returned to the caller as-is.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: RetryOptions
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= options.retries; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(options.timeoutMs) });
      if (res.status < 500) {
        return res;
      }
      lastError = new Error(`Upstream responded with ${res.status}`);
    } catch (err) {
      lastError = err;
    }

    if (attempt < options.retries) {
      await sleep(options.backoffMs * 2 ** attempt);
    }
  }

  throw lastError;
}
