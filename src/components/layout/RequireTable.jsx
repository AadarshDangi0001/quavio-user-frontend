import { ScanQrCode } from 'lucide-react';

import { Button, EmptyState } from '@/components/ui';
import { useApp } from '@/context/appContext';

import { Page, PageHeader } from './Page';

/** Menu, cart, orders and bill need a table. Without one, show a "scan to start" screen instead. */
export default function RequireTable({ children, title = 'Menu' }) {
  const { dine } = useApp();
  if (dine) return children;
  return (
    <Page nav>
      <PageHeader title={title} fallback="/home" />
      <EmptyState
        className="flex-1 justify-center"
        icon={ScanQrCode}
        title="Scan the QR on your table"
        action={
          <Button to="/scan" icon={ScanQrCode}>
            Scan table QR
          </Button>
        }
      >
        Every Quavio session begins with a scan. Find the Quavio QR on your table to open the menu,
        order and pay.
      </EmptyState>
    </Page>
  );
}
