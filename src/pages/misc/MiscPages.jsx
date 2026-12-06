import { Compass } from 'lucide-react';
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
      [
        'Quavio Cards',
        'Cards are issued by restaurants, are valid only at the issuing venue, and can’t be exchanged for cash.',
      ],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      [
        'What we collect',
        'Your mobile number, name, optional email, dining preferences, allergies and order history.',
      ],
      [
        'What venues see',
        'Restaurants see your allergy indicators, current table and cuisine preferences. Payment credentials are never shared.',
      ],
      ['Your controls', 'Export or delete your data anytime from Profile → Privacy & Data.'],
    ],
  },
};

export function LegalPage() {
  const { doc } = useParams();
  const d = DOCS[doc] || DOCS.terms;
  return (
    <Page>
      <PageHeader title={d.title} fallback="/login" />
      <article className="flex flex-col gap-5 px-5 pb-12">
        <p className="text-12 text-ink-3">
          Last updated 1 November 2026 · Placeholder copy until legal sign-off.
        </p>
        {d.sections.map(([h, body]) => (
          <section key={h}>
            <h2 className="text-16 font-semibold text-ink-1">{h}</h2>
            <p className="mt-1 text-14 leading-6 text-ink-2">{body}</p>
          </section>
        ))}
      </article>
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
