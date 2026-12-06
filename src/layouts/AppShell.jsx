import { Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import { Outlet, ScrollRestoration } from 'react-router-dom';

import BottomNav from '@/components/layout/BottomNav';
import { Skeleton } from '@/components/ui';
import { useApp } from '@/context/appContext';

export function ScreenFallback() {
  return (
    <div className="flex flex-col gap-4 p-5 pt-16">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full rounded-20" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

/** The phone-width column every screen renders in. On desktop it's centred on a warm background. */
export default function AppShell({ nav = false }) {
  const { ready } = useApp();
  return (
    <div className="relative frame min-h-dvh bg-white sm:shadow-[0_0_0_1px_var(--color-sand-line),0_20px_60px_rgb(15_26_23/0.08)]">
      <ScrollRestoration />
      <Suspense fallback={<ScreenFallback />}>{ready ? <Outlet /> : <ScreenFallback />}</Suspense>
      {nav && <BottomNav />}
    </div>
  );
}

export function AppToaster() {
  return <Toaster position="top-center" containerStyle={{ top: 16 }} gutter={8} />;
}
