import { RetryOptions } from "./fetchWithRetry";

export const partnerApiConfig: RetryOptions & { statusUrl: string } = {
  statusUrl: "https://httpbin.org/delay/2",
  timeoutMs: 5000,
  retries: 2,
  backoffMs: 250,
};
