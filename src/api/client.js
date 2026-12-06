import axios from 'axios';

import { env } from '@/config/env';

/**
 * Shared axios instance for the Quavio backend.
 *
 * Auth lives in HttpOnly cookies set by the backend (accessToken + refreshToken),
 * so nothing is stored in localStorage and every request sends cookies.
 * Responses resolve to the backend envelope: { statusCode, data, message, success }.
 */
const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const REFRESH_URL = '/public/auth/refresh';

/** One refresh at a time: parallel 401s wait for the same promise. */
let refreshing = null;
function refreshTokens() {
  refreshing ??= api.post(REFRESH_URL, {}, { _skipRefresh: true }).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Validation errors arrive as { errors: { body: { phone: 'Phone number is required' } } }. */
const firstFieldError = (errors) => {
  if (!errors || typeof errors !== 'object') return null;
  for (const group of Object.values(errors)) {
    const msg = group && typeof group === 'object' ? Object.values(group)[0] : null;
    if (typeof msg === 'string') return msg;
  }
  return null;
};

const toError = (error) => {
  const data = error.response?.data;
  const message =
    firstFieldError(data?.errors) || data?.message || error.message || 'Something went wrong';
  return Object.assign(new Error(message), {
    status: error.response?.status,
    code: data?.code,
    data,
  });
};

api.interceptors.response.use(
  (res) => res.data,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // The access token lasts 15 min; on a 401 refresh once and replay the request.
    if (status === 401 && original && !original._skipRefresh && !original._retried) {
      original._retried = true;
      try {
        await refreshTokens();
        return api.request(original);
      } catch {
        /* refresh cookie missing or expired: fall through with the original 401 */
      }
    }
    return Promise.reject(toError(error));
  },
);

/** GET/POST/... and unwrap the envelope to its `data`. */
export const http = {
  get: (url, params) => api.get(url, { params }).then((r) => r.data),
  post: (url, data) => api.post(url, data).then((r) => r.data),
  patch: (url, data) => api.patch(url, data).then((r) => r.data),
  delete: (url) => api.delete(url).then((r) => r.data),
};

export default api;
