import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';

import AppShell from '@/layouts/AppShell';
import RouteError from '@/pages/misc/RouteError';

/** Lazy-load each screen so the first paint stays small. `name` picks a named export. */
const page = (loader, name = 'default') => {
  const C = lazy(() => loader().then((m) => ({ default: m[name] })));
  return <C />;
};

const onboarding = () => import('@/pages/onboarding/SetupPages');
const browse = () => import('@/pages/menu/BrowsePages');

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      // Full-screen flows (no bottom nav)
      {
        element: <AppShell />,
        children: [
          {
            path: '/',
            element: page(() => import('@/pages/onboarding/WelcomePages'), 'SplashPage'),
          },
          {
            path: '/welcome',
            element: page(() => import('@/pages/onboarding/WelcomePages'), 'WelcomePage'),
          },
          {
            path: '/login',
            element: page(() => import('@/pages/onboarding/LoginPages'), 'LoginPage'),
          },
          {
            path: '/login/verify',
            element: page(() => import('@/pages/onboarding/LoginPages'), 'OtpPage'),
          },
          { path: '/permissions/:kind', element: page(onboarding, 'PermissionPage') },
          { path: '/onboarding/favourites', element: page(onboarding, 'FavouritesOnboardingPage') },
          { path: '/onboarding/profile', element: page(onboarding, 'CreateProfilePage') },
          { path: '/onboarding/diet', element: page(onboarding, 'DietPage') },
          { path: '/onboarding/done', element: page(onboarding, 'SignupCompletePage') },
          { path: '/scan', element: page(() => import('@/pages/onboarding/ScanPage')) },
          // What a table's QR code opens: http(s)://<guest app>/t/<tableId>
          {
            path: '/t/:tableId',
            element: page(() => import('@/pages/onboarding/ScanPage'), 'TableEntryPage'),
          },
          {
            path: '/legal/:doc',
            element: page(() => import('@/pages/misc/MiscPages'), 'LegalPage'),
          },

          { path: '/menu/item/:id', element: page(() => import('@/pages/menu/ItemPage')) },
          { path: '/venue', element: page(() => import('@/pages/menu/VenueAboutPage')) },
          {
            path: '/order-placed/:id',
            element: page(() => import('@/pages/cart/OrderPlacedPage')),
          },
          {
            path: '/payment',
            element: page(() => import('@/pages/bill/PaymentPages'), 'PaymentPage'),
          },
          {
            path: '/payment/success',
            element: page(() => import('@/pages/bill/PaymentPages'), 'PaymentSuccessPage'),
          },
          {
            path: '/bill/add-table',
            element: page(() => import('@/pages/bill/CombinedBillPages'), 'AddTablePage'),
          },
          {
            path: '/receipt/:id',
            element: page(() => import('@/pages/profile/HistoryPages'), 'ReceiptPage'),
          },

          {
            path: '/group-tab/new',
            element: page(() => import('@/pages/group/StartTabPages'), 'NewTabPage'),
          },
          {
            path: '/group-tab/active',
            element: page(() => import('@/pages/group/StartTabPages'), 'TabActivePage'),
          },
          {
            path: '/group-tab/join',
            element: page(() => import('@/pages/group/StartTabPages'), 'JoinTabPage'),
          },
          { path: '/group-tab/manage', element: page(() => import('@/pages/group/ManageTabPage')) },
          {
            path: '/group-tab/settled',
            element: page(() => import('@/pages/group/SettlementPages'), 'SettledPage'),
          },
          {
            path: '/bill/split',
            element: page(() => import('@/pages/group/SettlementPages'), 'SplitTrackingPage'),
          },

          { path: '/profile', element: page(() => import('@/pages/profile/ProfilePage')) },
          {
            path: '/profile/edit',
            element: page(() => import('@/pages/profile/AccountPages'), 'ManageProfilePage'),
          },
          {
            path: '/profile/allergies',
            element: page(() => import('@/pages/profile/AccountPages'), 'AllergiesPage'),
          },
          {
            path: '/profile/favourite-categories',
            element: page(() => import('@/pages/profile/AccountPages'), 'FavouriteCategoriesPage'),
          },
          {
            path: '/profile/addresses',
            element: page(() => import('@/pages/profile/AccountPages'), 'AddressesPage'),
          },
          {
            path: '/profile/payment-methods',
            element: page(() => import('@/pages/profile/AccountPages'), 'PaymentMethodsPage'),
          },
          {
            path: '/profile/usual',
            element: page(() => import('@/pages/profile/HistoryPages'), 'UsualPage'),
          },
          {
            path: '/profile/favourites',
            element: page(() => import('@/pages/profile/HistoryPages'), 'FavouritesPage'),
          },
          {
            path: '/profile/history',
            element: page(() => import('@/pages/profile/HistoryPages'), 'HistoryPage'),
          },
          {
            path: '/profile/notifications',
            element: page(
              () => import('@/pages/profile/SettingsPages'),
              'NotificationSettingsPage',
            ),
          },
          {
            path: '/profile/privacy',
            element: page(() => import('@/pages/profile/SettingsPages'), 'PrivacyPage'),
          },
          {
            path: '/profile/language',
            element: page(() => import('@/pages/profile/SettingsPages'), 'LanguagePage'),
          },
          {
            path: '/profile/theme',
            element: page(() => import('@/pages/profile/SettingsPages'), 'ThemePage'),
          },
          {
            path: '/help',
            element: page(() => import('@/pages/profile/SettingsPages'), 'HelpPage'),
          },
          {
            path: '/notifications',
            element: page(() => import('@/pages/profile/SettingsPages'), 'AlertsPage'),
          },
          { path: '/screens', element: page(() => import('@/pages/misc/ScreensPage')) },
          { path: '*', element: page(() => import('@/pages/misc/MiscPages'), 'NotFoundPage') },
        ],
      },
      // Tabs with the bottom nav
      {
        element: <AppShell nav />,
        children: [
          { path: '/home', element: page(() => import('@/pages/home/HomePage')) },
          { path: '/home/savings', element: page(() => import('@/pages/home/SavingsPage')) },
          { path: '/cards', element: page(() => import('@/pages/home/CardsPages'), 'CardsPage') },
          {
            path: '/cards/:id',
            element: page(() => import('@/pages/home/CardsPages'), 'CardDetailPage'),
          },
          { path: '/menu', element: page(() => import('@/pages/menu/MenuHomePage')) },
          { path: '/menu/categories', element: page(browse, 'AllCategoriesPage') },
          { path: '/menu/categories/:id', element: page(browse, 'CategoryPage') },
          { path: '/menu/section/:id', element: page(browse, 'SectionPage') },
          { path: '/menu/search', element: page(browse, 'SearchPage') },
          { path: '/cart', element: page(() => import('@/pages/cart/CartPage')) },
          { path: '/orders', element: page(() => import('@/pages/orders/OrdersPage')) },
          { path: '/bill', element: page(() => import('@/pages/bill/BillPage')) },
          {
            path: '/bill/combined',
            element: page(() => import('@/pages/bill/CombinedBillPages'), 'CombinedBillPage'),
          },
        ],
      },
    ],
  },
]);
