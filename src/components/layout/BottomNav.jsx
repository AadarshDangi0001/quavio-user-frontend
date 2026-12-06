import { HandPlatter, House, ReceiptText, ScanQrCode, ShoppingCart } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';

import { useApp } from '@/context/appContext';
import { cn } from '@/utils/cx';

function Item({ to, icon: Icon, label, active, badge }) {
  return (
    <NavLink
      to={to}
      className={cn(
        'relative flex flex-1 flex-col items-center gap-1 pt-2.5 pb-1 text-11 font-medium',
        active ? 'text-brand' : 'text-ink-2',
      )}
      aria-current={active ? 'page' : undefined}
    >
      <span className="relative">
        <Icon
          size={22}
          strokeWidth={active ? 2.25 : 1.75}
          fill={active && Icon === House ? 'currentColor' : 'none'}
          aria-hidden
        />
        {badge > 0 && (
          <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
      </span>
      {label}
    </NavLink>
  );
}

/**
 * Bottom navigation with the raised Scan QR button in the middle.
 * "Home" goes to the venue menu while you're seated, otherwise to the Quavio home.
 */
export default function BottomNav() {
  const { dine, cartCount } = useApp();
  const { pathname } = useLocation();
  const homeTo = dine ? '/menu' : '/home';
  const homeActive = pathname === '/home' || pathname === '/menu' || pathname.startsWith('/home/');

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 frame bg-white pb-[max(6px,env(safe-area-inset-bottom))] shadow-nav"
    >
      <div className="flex items-end">
        <Item to={homeTo} icon={House} label="Home" active={homeActive} />
        <Item
          to="/cart"
          icon={ShoppingCart}
          label="Cart"
          active={pathname.startsWith('/cart')}
          badge={cartCount}
        />
        <NavLink
          to="/scan"
          className="flex flex-1 flex-col items-center gap-1 pb-1 text-11 font-medium text-ink-2"
        >
          <span className="-mt-7 flex size-[60px] items-center justify-center rounded-full bg-brand text-white shadow-cta ring-[5px] ring-white">
            <ScanQrCode size={28} aria-hidden />
          </span>
          Scan QR
        </NavLink>
        <Item
          to="/orders"
          icon={HandPlatter}
          label="Orders"
          active={pathname.startsWith('/orders')}
        />
        <Item to="/bill" icon={ReceiptText} label="Bill" active={pathname.startsWith('/bill')} />
      </div>
    </nav>
  );
}
