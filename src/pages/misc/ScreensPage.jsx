import { ChevronRight, Play } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import { Note } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { runScenario, SCENARIOS } from '@/services/demo';
import { cn } from '@/utils/cx';
import { notify } from '@/utils/notify';

/** Every screen from the Figma file, grouped like the design, with the state it needs. */
const GROUPS = [
  [
    '01 · Onboarding & permissions',
    'fresh',
    [
      ['/', 'Splash'],
      ['/welcome', 'Welcome'],
      ['/login', 'Login'],
      ['/permissions/location', 'Allow Location'],
      ['/permissions/camera', 'Allow Camera'],
      ['/permissions/notifications', 'Allow Notifications'],
      ['/onboarding/favourites', 'What do you love?'],
      ['/onboarding/profile', 'Create your profile'],
      ['/onboarding/diet', 'Dietary Preferences'],
      ['/onboarding/done', 'You’re all set'],
      ['/scan', 'QR scanner'],
    ],
  ],
  [
    'Home & Quavio Cards',
    'signedIn',
    [
      ['/home', 'Home · cards available'],
      ['/home/savings', 'You’ve saved with Quavio'],
      ['/cards', 'All cards'],
      ['/cards/card_spark', 'Card detail'],
      ['/cards/card_gather', 'Card detail · collecting'],
    ],
  ],
  [
    '02 · Menu & ordering',
    'seated',
    [
      ['/menu', 'Menu home'],
      ['/menu/section/food', 'Menu items (Food)'],
      ['/menu/categories', 'All categories'],
      ['/menu/categories/biryanis', 'Category · Biryanis'],
      ['/menu/search', 'Search'],
      ['/menu/item/paneer-tikka', 'Item detail · Paneer Tikka'],
      ['/venue', 'Venue About'],
      ['/cart', 'Cart'],
    ],
  ],
  [
    'Cart',
    'cart',
    [
      ['/cart', 'Cart'],
      ['/menu', 'Menu with “items added” bar'],
    ],
  ],
  [
    'Orders, bill & payment',
    'ordered',
    [
      ['/orders', 'Orders tracker'],
      ['/bill', 'Bill'],
      ['/payment?type=bill', 'Payment options'],
      ['/bill/add-table', 'Pay for another table'],
      ['/bill/combined', 'Combined bill (add T-05 first)'],
    ],
  ],
  [
    'Group Tab · host',
    'host',
    [
      ['/menu', 'Menu with tab bar'],
      ['/group-tab/active', 'GT-04 Tab is active'],
      ['/group-tab/manage', 'GT-05 Manage Tab'],
      ['/cart', 'C-09 Cart · host'],
      ['/bill', 'ST-03 Group bill'],
      ['/group-tab/new', 'GT-12 You have an open tab'],
    ],
  ],
  [
    'Group Tab · near limit',
    'hostNearLimit',
    [
      ['/menu', 'GT-09 Menu · limit alert'],
      ['/group-tab/manage', 'Manage · limit nearly reached'],
    ],
  ],
  [
    'Group Tab · member',
    'member',
    [
      ['/cart', 'C-07 Cart · member'],
      ['/bill', 'ST-08 My bill (view only)'],
      ['/group-tab/manage', 'Tab (member view)'],
      ['/group-tab/join', 'GT-11 On another tab'],
    ],
  ],
  ['Settlement · member', 'memberSplit', [['/bill', 'ST-09 Pay my share']]],
  ['Removed from tab', 'memberRemoved', [['/menu', 'GT-13 You’re no longer in a Group Tab']]],
  ['Home · empty state', 'noCards', [['/home', 'No cards available']]],
  [
    '03 · Profile & settings',
    'signedIn',
    [
      ['/profile', 'Profile'],
      ['/profile/edit', 'Manage Profile'],
      ['/profile/allergies', 'Allergies & Diet'],
      ['/profile/favourite-categories', 'Favourite Categories'],
      ['/profile/addresses', 'Saved Addresses'],
      ['/profile/usual', 'Your Usual'],
      ['/profile/favourites', 'Favourites'],
      ['/profile/history', 'Order History'],
      ['/receipt/QV-2024-8847', 'Final Receipt'],
      ['/profile/payment-methods', 'Payment Methods'],
      ['/notifications', 'Alerts & Updates'],
      ['/profile/notifications', 'Notification Settings'],
      ['/profile/privacy', 'Privacy & Data'],
      ['/profile/language', 'Language'],
      ['/profile/theme', 'Theme'],
      ['/help', 'Help Center'],
    ],
  ],
];

/** Screen index for design review (not linked from the app). */
export default function ScreensPage() {
  const navigate = useNavigate();
  const { refreshAll } = useApp();
  const [busy, setBusy] = useState(null);
  const open = async (scenario, to) => {
    setBusy(`${scenario}${to}`);
    try {
      await runScenario(scenario);
      await refreshAll();
      navigate(to);
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  };
  return (
    <Page>
      <PageHeader
        title="All screens"
        subtitle="Tap a screen to load its state and open it"
        back={false}
      />
      <div className="flex flex-col gap-6 px-4 pb-12">
        <Note>
          Each group resets the dummy data to the state it needs. Flows also work end to end from
          the Splash screen.
        </Note>
        {GROUPS.map(([title, scenario, screens]) => (
          <section key={title} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="t-overline text-ink-2">{title}</h2>
              <span className="text-11 text-ink-3">{SCENARIOS[scenario].label}</span>
            </div>
            <div className="divide-y divide-line rounded-14 border border-line">
              {screens.map(([to, label]) => (
                <button
                  key={to + label}
                  type="button"
                  onClick={() => open(scenario, to)}
                  disabled={Boolean(busy)}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sand/60',
                    busy === `${scenario}${to}` && 'bg-mint-2',
                  )}
                >
                  <Play size={14} className="text-brand" aria-hidden />
                  <span className="flex-1 text-15">{label}</span>
                  <span className="font-mono text-11 text-ink-3">{to}</span>
                  <ChevronRight size={16} className="text-ink-3" aria-hidden />
                </button>
              ))}
            </div>
          </section>
        ))}
        <Link to="/" className="text-center text-14 text-brand underline">
          Start from the Splash screen
        </Link>
      </div>
    </Page>
  );
}
