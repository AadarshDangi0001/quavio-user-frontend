import { UserRound } from 'lucide-react';
import { useLocation } from 'react-router-dom';

import { Button, EmptyState } from '@/components/ui';
import { useApp } from '@/context/appContext';

import { Page, PageHeader } from './Page';

/** Profile screens need an account. Guests see a sign-in prompt that brings them back here. */
export default function RequireAuth({ children, title = 'Profile' }) {
  const { signedIn } = useApp();
  const { pathname } = useLocation();
  if (signedIn) return children;
  return (
    <Page>
      <PageHeader title={title} fallback="/home" />
      <EmptyState
        className="flex-1 justify-center"
        icon={UserRound}
        title="Sign in to continue"
        action={
          <Button to={`/login?next=${encodeURIComponent(pathname)}`}>Sign in with mobile</Button>
        }
      >
        Save your favourites, usuals, receipts and Quavio Cards across every restaurant.
      </EmptyState>
    </Page>
  );
}
