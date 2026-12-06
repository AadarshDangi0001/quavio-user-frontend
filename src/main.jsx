import '@/styles/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import AppProvider from '@/context/AppProvider';
import { AppToaster } from '@/layouts/AppShell';
import { router } from '@/routes';

// Dev only: lets scripts and the console load demo states, e.g. __quavioDemo.runScenario('host').
if (import.meta.env.DEV) import('@/services/demo').then((m) => (window.__quavioDemo = m));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProvider>
      <RouterProvider router={router} />
      <AppToaster />
    </AppProvider>
  </StrictMode>,
);
