import api from '@/api/client';
import { env } from '@/config/env';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (v) => (v === undefined ? v : structuredClone(v));

/**
 * Every service function goes through `call`.
 *
 *   call(() => mockResult, { method: 'get', url: '/orders/live' })
 *
 * With mocks on (default) the first argument runs against the in-memory DB in src/mocks.
 * With VITE_USE_MOCKS=false the second argument is sent to the backend through axios,
 * so connecting the real API means checking the URL/payload in each service — the pages don't change.
 */
export async function call(mock, http) {
  if (env.useMocks || !http) {
    await wait(env.mockLatency);
    const result = await mock();
    return clone(result);
  }
  const { method = 'get', url, data, params } = http;
  return api.request({ method, url, data, params });
}

/** Throw like the API would (used by mocks for validation errors). */
export function apiError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

let seq = 1000;
export const nextId = (prefix = 'id') => `${prefix}_${++seq}`;
