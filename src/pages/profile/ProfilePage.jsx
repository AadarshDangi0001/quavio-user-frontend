import {
  Bell,
  Bookmark,
  CircleHelp,
  Clock,
  CreditCard,
  Eye,
  Gift,
  Globe,
  Heart,
  LogOut,
  MapPin,
  Repeat,
  Shield,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import RequireAuth from '@/components/layout/RequireAuth';
import { Avatar, ConfirmSheet, ListRow } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { logout } from '@/services/auth';
import { maskPhone } from '@/utils/format';

function Group({ title, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 t-overline text-ink-2">{title}</h2>
      <div className="divide-y divide-line/70 overflow-hidden rounded-14 bg-sand">{children}</div>
    </section>
  );
}

/** 01 · Profile. */
export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, refreshAll } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <RequireAuth>
      <Page>
        <PageHeader title="Profile" fallback="/home" border />
        {user && (
          <div className="flex flex-col gap-5 px-5 pt-5 pb-10">
            <button
              type="button"
              onClick={() => navigate('/profile/edit')}
              className="flex items-center gap-4 text-left"
            >
              <Avatar name={user.name} size={72} src={user.photo} />
              <span>
                <span className="block text-24 font-semibold text-ink-1">{user.name}</span>
                <span className="text-15 tracking-wide text-ink-3">{maskPhone(user.phone)}</span>
              </span>
            </button>
            <Group title="Account">
              <ListRow icon={UserRound} label="Manage Profile" to="/profile/edit" />
              <ListRow icon={ShieldAlert} label="Allergies & Diet" to="/profile/allergies" />
              <ListRow
                icon={Heart}
                label="Favourite Categories"
                to="/profile/favourite-categories"
              />
              <ListRow icon={MapPin} label="Saved Addresses" to="/profile/addresses" />
            </Group>
            <Group title="Activity">
              <ListRow icon={Gift} label="Gift cards" to="/cards" />
              <ListRow
                icon={Clock}
                label="Order History"
                badge={user.stats.orders}
                to="/profile/history"
              />
              <ListRow icon={Repeat} label="Your Usual" to="/profile/usual" />
              <ListRow icon={Bookmark} label="Favourites" to="/profile/favourites" />
              <ListRow icon={CreditCard} label="Payment Methods" to="/profile/payment-methods" />
            </Group>
            <Group title="Preferences">
              <ListRow icon={Bell} label="Notifications" to="/profile/notifications" />
              <ListRow
                icon={Globe}
                label="Language"
                value={user.preferences.language}
                to="/profile/language"
              />
              <ListRow
                icon={Eye}
                label="Theme"
                value={user.preferences.theme}
                to="/profile/theme"
              />
              <ListRow icon={Shield} label="Privacy & Data" to="/profile/privacy" />
            </Group>
            <Group title="Support">
              <ListRow icon={CircleHelp} label="Help Center" to="/help" />
              <ListRow icon={LogOut} label="Log Out" danger onClick={() => setConfirm(true)} />
            </Group>
            <p className="text-center text-12 text-ink-3">Quavio · v1.0.0</p>
          </div>
        )}
        <ConfirmSheet
          open={confirm}
          onClose={() => setConfirm(false)}
          icon={LogOut}
          title="Log out of Quavio?"
          confirmLabel="Log Out"
          cancelLabel="Stay signed in"
          loading={busy}
          onConfirm={async () => {
            setBusy(true);
            await logout();
            await refreshAll();
            navigate('/welcome', { replace: true });
          }}
        >
          Your cart and table session stay on this device. Sign back in anytime with your mobile
          number.
        </ConfirmSheet>
      </Page>
    </RequireAuth>
  );
}
