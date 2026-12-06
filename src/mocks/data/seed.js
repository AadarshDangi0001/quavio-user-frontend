import { img } from '../images';

const minsAgo = (m) => new Date(Date.now() - m * 60000).toISOString();
const daysAgo = (d, h = 20, m = 15) => {
  const t = new Date();
  t.setDate(t.getDate() - d);
  t.setHours(h, m, 0, 0);
  return t.toISOString();
};

export const venues = {
  skygarden: {
    id: 'skygarden',
    name: 'Skygarden',
    initials: 'SG',
    tagline:
      'Loungey restaurant with a rooftop terrace serving Asian and Italian cuisine, craft cocktails and live music on weekends.',
    tags: ['Asian', 'Italian'],
    cuisine: 'Modern Indian • Fine Dining',
    experience: 'Premium Dine-In Experience',
    rating: 4.6,
    reviews: 324,
    banner: img('venue/skygarden-banner'),
    hero: img('venue/about-hero'),
    map: img('venue/map'),
    photos: [
      img('venue/gallery-1'),
      img('venue/gallery-2'),
      img('venue/gallery-3'),
      img('venue/gallery-4'),
    ],
    address: '14th Floor, Phoenix Mall, Whitefield, Bangalore',
    area: 'Whitefield, Bangalore',
    phone: '+91 80 4567 8910',
    wifi: { name: 'Skygarden_Guest', password: 'rooftop2026' },
    openNow: true,
    todayHours: '12:00 PM – 11:00 PM',
    hours: [
      { days: 'Mon – Thu', time: '12:00 PM - 11:00 PM' },
      { days: 'Fri – Sat', time: '12:00 PM - 12:30 AM' },
      { days: 'Sunday', time: '11:30 AM - 11:00 PM' },
    ],
    amenities: ['Outdoor Seating', 'Valet Parking', 'Live Music', 'Private Dining', 'Wi-Fi'],
    tables: ['T-01', 'T-02', 'T-03', 'T-04', 'T-05', 'T-06', 'T-07', 'T-08', 'T-11'],
  },
};

/** Restaurants that appear on Quavio Cards / savings. */
export const partners = [
  {
    id: 'bombay-canteen',
    name: 'The Bombay Canteen',
    initials: 'BC',
    area: 'Lower Parel, Mumbai',
    tone: 'orange',
  },
  {
    id: 'third-wave',
    name: 'Third Wave Coffee',
    initials: 'TW',
    area: 'Bandra West',
    tone: 'gold',
  },
  { id: 'cafe-aroma', name: 'Café Aroma', initials: 'CA', area: 'Bandra West', tone: 'teal' },
  { id: 'toit', name: 'Toit Brewpub', initials: 'TB', area: 'Indiranagar', tone: 'blue' },
  { id: 'bastian', name: 'Bastian', initials: 'B', area: 'Worli, Mumbai', tone: 'orange' },
];

export function seedUser() {
  return {
    id: 'u_priyansh',
    firstName: 'Priyansh',
    lastName: 'Sharma',
    name: 'Priyansh Sharma',
    phone: '7489321056',
    email: 'priyansh@email.com',
    photo: null,
    city: 'Lower Parel, Mumbai',
    memberSince: '2026-03-01',
    stats: { orders: 12, venues: 4, spent: 8450 },
    preferences: {
      favourites: ['coffee', 'sushi', 'cocktails'],
      diet: 'nonveg',
      allergies: ['Nuts', 'Dairy'],
      dietary: ['Vegetarian'],
      spice: 'Medium',
      language: 'English',
      theme: 'Light',
    },
    notifications: {
      master: true,
      quietHours: { enabled: true, from: '22:00', to: '07:00' },
      streams: { offers: 'Enabled', orders: 'Critical Only', bills: 'Always On' },
    },
    privacy: { diningShare: true, location: false },
  };
}

export function seedCards() {
  return [
    {
      id: 'card_fv',
      type: 'first-visit',
      label: 'First Visit Card',
      title: '₹100 off',
      subtitle: 'on bills above ₹500',
      value: 100,
      minSpend: 500,
      venueId: 'bombay-canteen',
      validTill: '2026-11-30',
      status: 'available',
      what: '₹50 off your first order',
      where: 'Café Aroma, Bandra West',
      when: '₹300+ order · till 15 Dec',
    },
    {
      id: 'card_spark',
      type: 'spark',
      label: 'Quavio Spark',
      title: '₹100 off',
      subtitle: 'on bills above ₹500',
      value: 100,
      minSpend: 500,
      venueId: 'skygarden',
      venueName: 'Skygarden',
      validTill: '2026-11-30',
      status: 'available',
      eligibleNote: 'Eligible · saves ₹100',
    },
    {
      id: 'card_treat',
      type: 'treat',
      label: 'Quavio Treat',
      title: 'Free Dessert',
      subtitle: 'With any main course',
      value: 120,
      venueId: 'skygarden',
      venueName: 'Skygarden',
      validTill: '2026-12-12',
      status: 'available',
      eligibleNote: 'Eligible · Gulab Jamun added free',
    },
    {
      id: 'card_duet',
      type: 'duet',
      label: 'Quavio Duet',
      title: 'Dessert for two',
      subtitle: 'on bills above ₹1,200',
      value: 240,
      venueId: 'bombay-canteen',
      validTill: '2026-12-20',
      status: 'available',
    },
    {
      id: 'card_gather',
      type: 'gather',
      label: 'Quavio Gather',
      title: '₹200 off for tables of 4+',
      subtitle: 'for tables of 4+',
      value: 200,
      venueId: 'toit',
      status: 'collecting',
      progress: {
        done: 8,
        total: 10,
        unit: 'visits',
        remainingNote: '2 more visits of ₹1,000+ to unlock',
      },
    },
    {
      id: 'card_encore',
      type: 'encore',
      label: 'Quavio Encore',
      title: 'Free brunch for two',
      subtitle: 'Chef’s tasting for two',
      value: 900,
      venueId: 'third-wave',
      status: 'collecting',
      progress: {
        done: 14,
        total: 20,
        unit: 'orders',
        remainingNote: '6 more orders of ₹500+ to unlock',
      },
    },
    {
      id: 'card_tasting',
      type: 'encore',
      label: 'Quavio Encore',
      title: 'Chef’s tasting for two',
      subtitle: 'after 10 visits',
      value: 1500,
      venueId: 'skygarden',
      venueName: 'Skygarden',
      status: 'collecting',
      progress: { done: 7, total: 10, unit: 'visits', remainingNote: '3 more visits to unlock' },
    },
  ];
}

export function seedSavings() {
  return {
    total: 1240,
    since: '2026-03-01',
    visits: 6,
    restaurants: 4,
    cardsUsed: 5,
    thisMonth: 320,
    history: [
      {
        id: 's1',
        venue: 'The Bombay Canteen',
        initials: 'BC',
        tone: 'orange',
        card: 'Quavio Spark · ₹100 off',
        amount: 100,
        date: '2026-10-24',
      },
      {
        id: 's2',
        venue: 'Third Wave Coffee',
        initials: 'TW',
        tone: 'gold',
        card: 'Quavio Treat · Free cold brew',
        amount: 220,
        date: '2026-10-18',
      },
      {
        id: 's3',
        venue: 'Café Aroma',
        initials: 'CA',
        tone: 'teal',
        card: 'First Visit Card · ₹50 off',
        amount: 50,
        date: '2026-10-02',
      },
      {
        id: 's4',
        venue: 'Toit Brewpub',
        initials: 'TB',
        tone: 'blue',
        card: 'Quavio Gather · ₹200 off',
        amount: 200,
        date: '2026-09-21',
      },
      {
        id: 's5',
        venue: 'The Bombay Canteen',
        initials: 'BC',
        tone: 'pink',
        card: 'Quavio Duet · Dessert for two',
        amount: 380,
        date: '2026-09-09',
      },
      {
        id: 's6',
        venue: 'Bastian',
        initials: 'B',
        tone: 'orange',
        card: 'Quavio Spark · 10% off',
        amount: 290,
        date: '2026-08-28',
      },
    ],
  };
}

export function seedNotifications() {
  return [
    {
      id: 'n1',
      kind: 'offer',
      title: 'Welcome Premium Offer',
      body: 'Enjoy complimentary dessert on your first order at Skygarden tonight. Use code WELCOME10.',
      code: 'WELCOME10',
      at: minsAgo(0),
      read: false,
    },
    {
      id: 'n2',
      kind: 'order',
      title: 'Order Received · Skygarden',
      body: 'Paneer Tikka ×2 and Butter Chicken ×1 have been sent to the kitchen. Estimated prep time is 25 minutes.',
      at: minsAgo(12),
      read: false,
    },
    {
      id: 'n3',
      kind: 'service',
      title: 'Service Request Confirmed',
      body: 'A steward is on their way to Table T-04 with fresh cutlery and drinking water.',
      at: minsAgo(34),
      read: true,
    },
    {
      id: 'n4',
      kind: 'payment',
      title: 'Payment Successful',
      body: 'An amount of ₹1,865.90 was paid successfully via UPI. Your digital receipt has been generated.',
      at: minsAgo(60),
      read: true,
    },
  ];
}

export function seedAddresses() {
  return [
    {
      id: 'a1',
      label: 'Home',
      line: '42, Koramangala 4th Block, Bangalore 560034',
      isDefault: true,
    },
    {
      id: 'a2',
      label: 'Office',
      line: '3rd Floor, WeWork Galaxy, Residency Road, Bangalore 560025',
      isDefault: false,
    },
  ];
}

export function seedPaymentMethods() {
  return [
    {
      id: 'pm_upi',
      type: 'upi',
      label: 'UPI ID (priyansh@okaxis)',
      handle: 'priyansh@okaxis',
      isDefault: true,
    },
    {
      id: 'pm_visa',
      type: 'card',
      label: 'Visa ending in 4321',
      brand: 'Visa',
      last4: '4321',
      expiry: '09/28',
      isDefault: false,
    },
  ];
}

/** Past visits (profile → Order History, Final Receipt). */
export function seedHistory() {
  return [
    {
      id: 'QV-2024-8847',
      venue: 'Skygarden',
      table: 'T-04',
      at: daysAgo(2, 22, 15),
      paidVia: 'UPI',
      status: 'paid',
      items: [
        { itemId: 'paneer-tikka', name: 'Paneer Tikka', qty: 2, price: 240 },
        { itemId: 'butter-chicken', name: 'Butter Chicken', qty: 1, price: 520 },
        { itemId: 'dal-makhani', name: 'Dal Makhani', qty: 1, price: 340 },
        { itemId: 'garlic-naan', name: 'Garlic Naan', qty: 3, price: 60 },
        { itemId: 'cold-brew-coffee', name: 'Cold Brew Coffee', qty: 2, price: 180 },
      ],
      subtotal: 1880,
      discount: { code: 'WELCOME10', amount: 188 },
      taxes: 173.9,
      total: 1865.9,
    },
    {
      id: 'QV-2024-8611',
      venue: 'Skygarden',
      table: 'T-02',
      at: daysAgo(27, 13, 40),
      paidVia: 'Card',
      status: 'paid',
      items: [
        { itemId: 'gulab-jamun', name: 'Gulab Jamun', qty: 2, price: 120 },
        { itemId: 'apple-pie', name: 'Apple Pie', qty: 1, price: 180 },
        { itemId: 'cold-coffee', name: 'Cold Coffee', qty: 2, price: 90 },
      ],
      subtotal: 600,
      discount: null,
      taxes: 0,
      total: 600,
    },
  ];
}

export function seedUsuals() {
  return [
    {
      id: 'usual_1',
      venue: 'Skygarden',
      match: 96,
      updated: 'Just now',
      items: [
        { itemId: 'paneer-tikka', name: 'Paneer Tikka', qty: 2 },
        { itemId: 'cold-brew-coffee', name: 'Cold Brew Coffee', qty: 2 },
        { itemId: 'garlic-naan', name: 'Garlic Naan', qty: 3 },
      ],
    },
    {
      id: 'usual_2',
      venue: 'Anelia Cafe',
      repeat: 'Weekly Repeat',
      items: [
        { name: 'Greek Breakfast', qty: 1 },
        { name: 'Orange Juice', qty: 1 },
      ],
    },
  ];
}

export function seedFavourites() {
  return {
    venues: [
      {
        id: 'skygarden',
        name: 'Skygarden',
        rating: 4.9,
        image: img('venue/skygarden-banner'),
        about: 'Loungey restaurant with a rooftop terrace serving Asian and Italian cuisine.',
      },
    ],
    dishes: [
      {
        itemId: 'paneer-tikka',
        name: 'Paneer Tikka',
        price: 240,
        image: img('dishes/paneer-biryani'),
        about: 'Traditional spiced cottage cheese cubes grilled in a tandoor.',
      },
      {
        itemId: 'tiramisu',
        name: 'Tiramisu',
        price: 250,
        image: img('dishes/tiramisu'),
        about: 'Coffee-soaked ladyfingers layered with rich mascarpone.',
      },
    ],
  };
}

/** Other guests at the table (Group Tab demo). */
export const friends = [
  { id: 'u_piyush', name: 'Piyush', tone: 'indigo' },
  { id: 'u_aadarsh', name: 'Aadarsh', tone: 'pink' },
  { id: 'u_harshith', name: 'Harshith', tone: 'amber' },
];

/** What each friend orders once they join (keeps the demo numbers close to the design). */
export const friendOrders = {
  u_piyush: [
    { itemId: 'butter-chicken-bao', name: 'Butter Chicken Bao', qty: 1, price: 520, veg: 'nonveg' },
    { itemId: 'masala-chaas', name: 'Masala Chaas', qty: 1, price: 120, veg: 'veg' },
  ],
  u_aadarsh: [
    { itemId: 'cold-coffee', name: 'Cold Coffee', qty: 1, price: 260, veg: 'veg' },
    { itemId: 'gulab-jamun', name: 'Gulab Jamun', qty: 1, price: 120, veg: 'veg' },
  ],
  u_harshith: [
    { itemId: 'vada-pav-sliders', name: 'Vada Pav Sliders', qty: 1, price: 300, veg: 'veg' },
  ],
};

/** A second table at the venue that can be added to "Pay for another table". */
export const otherTables = {
  'T-05': {
    table: 'T-05',
    status: 'active',
    items: [
      { itemId: 'butter-chicken', name: 'Butter Chicken', qty: 1, price: 520 },
      { itemId: 'dal-makhani', name: 'Dal Makhani', qty: 1, price: 340 },
      { name: 'Cold Brew', qty: 2, price: 190 },
    ],
  },
};

/** A tab someone else is hosting, found with a join code. */
export const externalTab = {
  name: 'Friday Night',
  host: { id: 'u_rohan', name: 'Rohan Mehta', tone: 'teal' },
  table: 'T-04',
  limit: 2000,
};
