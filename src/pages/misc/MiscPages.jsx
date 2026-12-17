import {
  Compass,
  CreditCard,
  Mail,
  QrCode,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
  Utensils,
} from 'lucide-react';
import { useParams } from 'react-router-dom';

import { Page, PageHeader } from '@/components/layout/Page';
import { Button, EmptyState } from '@/components/ui';

const DOCS = {
  terms: {
    title: 'Terms of Service',
    sections: [
      [
        'Using Quavio',
        'Quavio lets you view menus, order and pay at partner restaurants by scanning the QR code on your table. Orders are fulfilled by the restaurant.',
      ],
      [
        'Orders & payments',
        'Once an order is placed it is sent to the kitchen and can’t be cancelled in the app. Payments are processed by our payment partner; Quavio never stores full card numbers.',
      ],
      [
        'Group Tabs',
        'The host of a Group Tab is responsible for settling the tab. Spending limits are applied at the time each order is placed.',
      ],
    ],
  },
};

const privacyTopics = [
  {
    icon: UserRound,
    title: 'Your account',
    body: 'Quavio uses your mobile number and a one-time password to verify your sign-in. A session cookie keeps you signed in as you move between the menu, cart and bill. Your profile can also include your name and email address.',
  },
  {
    icon: Utensils,
    title: 'Food preferences and allergies',
    body: 'You can save dietary preferences and allergies in your profile. If you include an allergy or dietary request in a kitchen note, restaurant staff can read it with your order. Share only the details they need to prepare your food.',
  },
  {
    icon: QrCode,
    title: 'What the restaurant sees',
    body: 'Scanning a table QR code links your visit to a restaurant and table number. When you place an order, staff receive the table number, dishes, quantities, customisations and kitchen notes. If you move, check the table number before ordering again.',
  },
  {
    icon: Users,
    title: 'Who can see a Group Tab?',
    body: 'Other members can see the items you add to a shared tab and how much they cost. The host can track spending and manage the bill. Share the join code only with people you want on the tab.',
  },
  {
    icon: CreditCard,
    title: 'Bills and payments',
    body: 'Quavio uses order details and payment status to show what you owe and which bills are paid. If you pay online, the payment provider processes the transaction. If you choose Pay at Counter, restaurant staff collect your payment directly.',
  },
  {
    icon: Smartphone,
    title: 'What stays on your device',
    body: 'Quavio saves your table and cart in this browser so you can refresh the page without losing your selections. On a shared device, empty your cart and sign out after your visit. Clearing browser data can remove local selections, but it won?t cancel orders already sent to the restaurant.',
  },
];

function TermsText() {
  return (
    <article className="flex flex-col gap-5 px-5 pb-12">
      <p className="text-12 text-ink-3">
        Last updated 1 November 2026 · Placeholder copy until legal sign-off.
      </p>
      {DOCS.terms.sections.map(([h, body]) => (
        <section key={h}>
          <h2 className="text-16 font-semibold text-ink-1">{h}</h2>
          <p className="mt-1 text-14 leading-6 text-ink-2">{body}</p>
        </section>
      ))}
    </article>
  );
}

export function PrivacyText() {
  return (
    <article className="px-5 pt-2 pb-12">
      <header className="rounded-16 bg-mint-2 p-5">
        <div className="flex items-center gap-2 text-brand">
          <ShieldCheck size={24} aria-hidden />
          <h2 className="text-18 font-semibold">Your privacy at Quavio</h2>
        </div>
        <p className="mt-2 text-14 leading-6 text-ink-2">
          From scanning a table code to paying the bill, here?s what Quavio uses, what others can
          see and how you can manage your information.
        </p>
      </header>

      <div className="divide-y divide-line">
        {privacyTopics.map(({ icon: Icon, title, body }) => (
          <section key={title} className="py-5">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-10 bg-mint-2 text-brand">
                <Icon size={19} aria-hidden />
              </span>
              <h2 className="text-16 leading-snug font-semibold text-ink-1">{title}</h2>
            </div>
            <p className="mt-2 text-14 leading-6 text-ink-2">{body}</p>
          </section>
        ))}
      </div>

      <section className="rounded-16 border border-line p-4">
        <h2 className="text-16 font-semibold text-ink-1">Questions about your data?</h2>
        <p className="mt-2 text-14 leading-6 text-ink-2">
          You can update your details in Profile. To ask about a record, request deletion or report
          a privacy concern, email Quavio support. For an order issue, include the restaurant name
          and visit date so we can find the right order.
        </p>
        <a
          href="mailto:support@quavio.app"
          className="inline-flex min-h-11 items-center gap-2 text-14 font-semibold text-brand underline underline-offset-4"
        >
          <Mail size={16} aria-hidden /> support@quavio.app
        </a>
        <p className="text-13 leading-5 text-ink-2">
          Never send a one-time password, UPI PIN or full card number by email.
        </p>
      </section>
    </article>
  );
}

export function LegalPage() {
  const { doc } = useParams();
  const privacy = doc === 'privacy';
  return (
    <Page>
      <PageHeader title={privacy ? 'Privacy Policy' : DOCS.terms.title} fallback="/login" />
      {privacy ? <PrivacyText /> : <TermsText />}
    </Page>
  );
}

export function NotFoundPage() {
  return (
    <Page>
      <PageHeader title="" fallback="/home" />
      <EmptyState
        icon={Compass}
        title="This page isn’t on the menu"
        className="flex-1 justify-center"
        action={<Button to="/home">Go home</Button>}
      >
        The link may be old or mistyped.
      </EmptyState>
    </Page>
  );
}
