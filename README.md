# Quavio — guest app (user-frontend)

The mobile web app guests use at the table: scan the table QR, browse the menu, order, run a Group Tab with friends, pay, and collect Quavio Cards.
Built from the Figma file **Aadarsh Projects → Design area** with React 19, Vite and Tailwind CSS v4.

## Getting started

```bash
npm install
cp .env.example .env      # already done once; edit as needed
npm run dev               # http://localhost:3001
```

| Script                            | What it does                              |
| --------------------------------- | ----------------------------------------- |
| `npm run dev`                     | Dev server on port 3001                   |
| `npm run build`                   | Production build into `dist/`             |
| `npm run preview`                 | Serve the production build                |
| `npm run lint` / `lint:fix`       | ESLint (React, hooks, a11y, import order) |
| `npm run format` / `format:check` | Prettier, incl. Tailwind class sorting    |

Husky runs lint-staged on commit and commitlint checks messages (Conventional Commits: `feat: …`, `fix: …`).

## Reviewing the screens

Open **`/screens`**. It lists every screen from the design grouped by flow; tapping one loads the dummy-data state that screen needs (seated at a table, hosting a Group Tab, member with a split request, removed from a tab, no cards…) and opens it.
Flows also work end to end from the splash screen (`/`). In mock mode any 6-digit OTP works (`000000` shows the error state), and the scanner has a "Simulate scan" button for desktop.

## Project layout

```
src/
  api/client.js          axios instance (base URL, auth header, 401 handling)
  config/env.js          typed env vars
  services/*.js          one file per domain — the only layer pages call
  services/request.js    call(mock, http): mock in dev, real API when VITE_USE_MOCKS=false
  mocks/                 in-memory dummy backend (persisted to localStorage) + Figma images
  context/               AppProvider: session, table, cart, Group Tab, unread alerts
  hooks/                 useApi, useForm, useCartActions, useCountdown/useTicker
  components/ui/         design-system primitives (Button, fields, chips, sheets, badges…)
  components/{menu,cards,group,bill,layout,brand}/   feature components
  pages/                 screens, lazy-loaded per route (see src/routes/index.jsx)
  styles/global.css      Tailwind v4 @theme tokens from Figma (colours, type, radii, shadows)
```

## Connecting the real API

Every service function looks like this:

```js
export const placeOrder = ({ payMode }) =>
  call(
    () => {
      /* mock implementation */
    },
    { method: 'post', url: '/dine/orders', data: { payMode } },
  );
```

Set `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL`, then check each service's URL/payload against the backend. Pages don't need to change as long as responses keep the same shape as the mocks (see `src/mocks/dine.js` for the read models: cart, order, bill, Group Tab).
Images are plain URLs on each object (`item.image`, `venue.banner`…), so API image URLs drop straight in; the bundled files in `src/assets/images` can then be deleted along with `src/mocks`.

## Screens added beyond the design

Missing pieces were built in the same visual language: change table, Wi-Fi details, coupon sheet, custom split editor, add card / UPI ID / net banking / wallet pickers, pay-at-counter confirmation, all-cards and card detail, language, theme, help centre, quiet hours, add/edit address, edit usual, delete account with OTP, legal pages, 404 and an error boundary.

# quavio-user-frontend
