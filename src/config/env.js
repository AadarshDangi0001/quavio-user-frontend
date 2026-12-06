/** Typed access to Vite env vars. Add new variables to .env.example too. */
export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'Quavio',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  /**
   * While the backend is being built every service returns dummy data from src/mocks.
   * Set VITE_USE_MOCKS=false to call the real API instead.
   */
  useMocks: import.meta.env.VITE_USE_MOCKS !== 'false',
  /** Fake network latency for mocks, so loading states are visible. */
  mockLatency: Number(import.meta.env.VITE_MOCK_LATENCY ?? 250),
};
