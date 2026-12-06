import { env } from '@/config/env';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (v) => (v === undefined ? v : structuredClone(v));

/**
 * Runs a dummy-data handler against the in-memory DB in src/mocks.
 *
 * Only the features that have no backend yet use this (Group Tab, Quavio Cards, addresses,
 * saved payment methods, favourites/usuals, notifications). Everything else calls the real
 * API through `http` in '@/api/client'. The second argument is the API call it will become.
 */
export async function call(mock) {
  await wait(env.mockLatency);
  const result = await mock();
  return clone(result);
}

/** Throw like the API would (used by mocks and client-side validation). */
export function apiError(message, status = 400, code) {
  return Object.assign(new Error(message), { status, code });
}

let seq = 1000;
export const nextId = (prefix = 'id') => `${prefix}_${++seq}`;
