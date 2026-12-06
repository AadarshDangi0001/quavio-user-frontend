/** Typed access to Vite env vars. Add new variables to .env.example too. */
export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'Quavio',
  /** Path (or full URL) of the backend API. In dev, /api is proxied to VITE_BACKEND_URL. */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  /** Fake network latency for the features that still run on dummy data (src/mocks). */
  /** Google sign-in. Must match GOOGLE_CLIENT_ID in the backend .env; empty hides the button. */
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  mockLatency: Number(import.meta.env.VITE_MOCK_LATENCY ?? 250),
};
