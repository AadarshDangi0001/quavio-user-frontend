import { LogIn, ScanQrCode, UserRound } from 'lucide-react';

import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui';
import { useApp } from '@/context/appContext';

/** Home: the logo, a Scan QR button, and Login / Sign up (or View profile once signed in). */
export default function HomePage() {
  const { signedIn, user } = useApp();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-between bg-gradient-to-b from-mint-2 to-white px-6 pt-[max(48px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))]">
      <span />
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo height={44} className="text-brand" />
        <p className="text-14 text-ink-2">
          {signedIn && user?.firstName ? `Hi ${user.firstName}, ` : ''}scan the QR on your table to
          see the menu, order and pay.
        </p>
      </div>

      <div className="flex w-full max-w-[380px] flex-col gap-3">
        <Button block size="lg" icon={ScanQrCode} to="/scan">
          Scan QR
        </Button>
        {signedIn ? (
          <Button block size="lg" variant="outline" icon={UserRound} to="/profile">
            View profile
          </Button>
        ) : (
          <Button block size="lg" variant="outline" icon={LogIn} to="/login?next=/home">
            Login / Sign up
          </Button>
        )}
      </div>
    </div>
  );
}
