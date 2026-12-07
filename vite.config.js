import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.VITE_BACKEND_URL || 'http://localhost:5050';
  const proxy = { '/api': { target: backend, changeOrigin: true } };
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, 'src') },
    },
    // Proxy the API so the backend's HttpOnly auth cookies are first-party.
    // 127.0.0.1, not localhost: cookies are shared by every port of a host, so running
    // the guest app on localhost would log the restaurant dashboard (localhost:3000) out.
    server: { host: '127.0.0.1', port: 3001, open: 'http://127.0.0.1:3001/', proxy },
    preview: { port: 4173, proxy },
    build: { outDir: 'dist', sourcemap: false },
  };
});
