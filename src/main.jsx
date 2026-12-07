import '@/styles/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import AppProvider from '@/context/AppProvider';
import { AppToaster } from '@/layouts/AppShell';
import { router } from '@/routes';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProvider>
      <RouterProvider router={router} />
      <AppToaster />
    </AppProvider>
  </StrictMode>,
);
