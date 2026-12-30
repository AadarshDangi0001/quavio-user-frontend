/**
 * Backend → UI shapes. The backend sends money in paise and Mongo `_id`s; the pages were
 * built against rupees and `id`s, so every API response passes through here once.
 */

export const rupees = (paise) => Math.round(Number(paise || 0)) / 100;
const idOf = (v) => (v && typeof v === 'object' ? String(v._id ?? v.id ?? '') : String(v ?? ''));

/* --------------------------------------------------------------- venue */

const DAY_LABEL = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** "09:00" → "9:00 AM" */
function clock(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Day key and minutes-since-midnight right now in the restaurant's time zone. */
function nowIn(timeZone) {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        weekday: 'short',
        hour: 'numeric',
        minute: 'numeric',
        hourCycle: 'h23',
      })
        .formatToParts(new Date())
        .map((p) => [p.type, p.value]),
    );
    return {
      day: parts.weekday.slice(0, 3).toLowerCase(),
      minutes: Number(parts.hour) * 60 + Number(parts.minute),
    };
  } catch {
    const d = new Date();
    return { day: DAY_KEYS[d.getDay()], minutes: d.getHours() * 60 + d.getMinutes() };
  }
}

const toMinutes = (hhmm = '00:00') => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

function openState(hours, timeZone) {
  if (!hours.length) return { openNow: true, todayHours: '' };
  const { day, minutes } = nowIn(timeZone);
  const today = hours.find((h) => h.day === day);
  if (!today || !today.isOpen) return { openNow: false, todayHours: 'Closed' };
  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  // Closing after midnight (e.g. 18:00–01:00) wraps to the next day.
  const openNow =
    close > open ? minutes >= open && minutes < close : minutes >= open || minutes < close;
  return { openNow, todayHours: `${clock(today.open)} – ${clock(today.close)}` };
}

/** GET /public/restaurants/:id (+ its tables) → the venue object the menu and About pages use. */
export function toVenue(r, tables = []) {
  const hours = r.openingHours || [];
  const { openNow, todayHours } = openState(hours, r.timezone);
  const cuisines = r.cuisines || [];
  const venueTypes = r.venueTypes || [];
  const address = r.address?.formattedAddress || '';
  return {
    id: String(r.restaurantId),
    name: r.name,
    initials: (r.name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join(''),
    logo: r.logo || null,
    banner: r.coverImage || r.logo || null,
    hero: r.coverImage || r.logo || null,
    photos: [r.coverImage, r.logo].filter(Boolean),
    map: null,
    tagline: r.welcomeMessage || [...venueTypes, ...cuisines].join(' · '),
    tags: cuisines.slice(0, 2),
    cuisine: [...cuisines, ...venueTypes].join(' • '),
    experience: venueTypes.join(' · '),
    rating: null,
    reviews: null,
    address,
    area: [r.address?.city, r.address?.state].filter(Boolean).join(', '),
    phone: r.contact || '',
    wifi: null,
    amenities: [],
    openNow,
    todayHours,
    hours: hours.map((h) => ({
      days: DAY_LABEL[h.day] || h.day,
      time: h.isOpen ? `${clock(h.open)} - ${clock(h.close)}` : 'Closed',
    })),
    ordering: r.ordering || { status: 'accepting' },
    orderingPaused: r.ordering?.status === 'paused',
    serviceRequestsEnabled: r.serviceRequestsEnabled !== false,
    /** Group Tab Settings of the restaurant; limits in rupees. */
    groupTab: {
      enabled: r.groupTab?.enabled !== false,
      blockOverLimit: r.groupTab?.blockOverLimit !== false,
      limits: (r.groupTab?.limitsInPaise || [100000, 200000, 300000]).map(rupees),
      allowNoLimit: r.groupTab?.allowNoLimit !== false,
      allowCustom: r.groupTab?.allowCustom !== false,
    },
    /** GST % the restaurant adds to bills (CGST + SGST, half each). */
    gstRate: r.gstRate || 0,
    tables: tables.map((t) => String(t.tableNumber)),
    tableList: tables.map((t) => ({
      id: String(t.tableId),
      number: t.tableNumber,
      label: String(t.tableNumber),
      section: t.section,
      capacity: t.capacity,
      status: t.status,
    })),
  };
}

/* ---------------------------------------------------------------- menu */

const VEG = { veg: 'veg', jain: 'veg', egg: 'egg', non_veg: 'nonveg' };
const PORTION_LABEL = { single: 'Regular', half: 'Half', full: 'Full' };
const PORTIONS = ['single', 'half', 'full'];
const isBestseller = (tags = []) => tags.some((t) => /best\s*seller|popular|must try/i.test(t));

/** Half/full pricing → a "Portion size" choice; add-ons → an "Add" list. Only what the backend supports. */
function groupsFor(food) {
  const groups = [];
  const tiers = PORTIONS.filter((p) => food.pricing?.[p] != null);
  if (tiers.length > 1) {
    const base = Math.min(...tiers.map((p) => food.pricing[p]));
    groups.push({
      id: 'portion',
      title: 'Portion size',
      type: 'single',
      options: tiers.map((p) => ({
        id: p,
        label: PORTION_LABEL[p],
        price: rupees(food.pricing[p] - base),
      })),
    });
  }
  const addons = (food.addons || []).filter((a) => a.isAvailable !== false);
  if (addons.length) {
    groups.push({
      id: 'addons',
      title: 'Add',
      hint: 'Extras and additions to enhance your dish.',
      type: 'multi',
      style: 'rows',
      options: addons.map((a) => ({
        id: String(a._id),
        label: a.name,
        price: rupees(a.priceInPaise),
      })),
    });
  }
  return groups;
}

/** One backend food → the dish the menu cards, item page and cart use. */
export function toItem(food, subcategoryToSection = {}) {
  const tiers = PORTIONS.filter((p) => food.pricing?.[p] != null);
  const basePaise = tiers.length ? Math.min(...tiers.map((p) => food.pricing[p])) : 0;
  const subcategoryId = idOf(food.subcategoryId);
  const tags = food.tags || [];
  return {
    id: String(food._id),
    name: food.name,
    short: food.description || '',
    description: food.description || '',
    section: subcategoryToSection[subcategoryId] || null,
    category: subcategoryId,
    veg: VEG[food.foodType] || 'veg',
    foodType: food.foodType,
    spiceLevel: food.spiceLevel,
    price: rupees(basePaise),
    pricing: food.pricing,
    /** Pricing tier ordered when no portion is picked (single, or the cheapest tier). */
    defaultPricingType: tiers.find((p) => food.pricing[p] === basePaise) || 'single',
    image: food.image || null,
    allergens: food.allergens || [],
    attributes: tags,
    badge: tags[0] || null,
    popular: isBestseller(tags),
    available: food.isAvailable !== false && food.status !== 'inactive',
    groups: groupsFor(food),
  };
}

/* -------------------------------------------------------------- orders */

/** Backend order status → the 4-step tracker the Orders page draws. */
const ORDER_STEP = {
  pending: { status: 'received', step: 0 },
  confirmed: { status: 'received', step: 0 },
  preparing: { status: 'preparing', step: 1 },
  ready: { status: 'ready', step: 2 },
  served: { status: 'delivered', step: 3 },
  completed: { status: 'delivered', step: 3 },
  cancelled: { status: 'cancelled', step: 0 },
};

/** Order item → cart-style line (options are the add-ons and the portion picked). */
export function toLine(item, i, itemsById = {}) {
  const addonsPaise = (item.addons || []).reduce((a, x) => a + x.priceInPaise, 0);
  const menuItem = itemsById[String(item.foodId)];
  const options = [
    ...(item.pricingType && item.pricingType !== 'single'
      ? [
          {
            group: 'portion',
            id: item.pricingType,
            label: PORTION_LABEL[item.pricingType],
            price: 0,
          },
        ]
      : []),
    ...(item.addons || []).map((a) => ({
      group: 'addons',
      id: String(a.addonId),
      label: a.name,
      price: rupees(a.priceInPaise),
    })),
  ];
  return {
    id: `${String(item.foodId)}-${i}`,
    itemId: String(item.foodId),
    name: item.name,
    image: menuItem?.image || null,
    veg: menuItem?.veg || 'veg',
    qty: item.quantity,
    unitPrice: rupees(item.priceInPaise + addonsPaise),
    price: rupees(item.priceInPaise + addonsPaise),
    options,
    note: item.note || '',
  };
}

/** Backend order (+ its bill, if any) → the order the Orders / Bill pages use. */
export function toOrder(order, { bill = null, itemsById = {} } = {}) {
  const { status, step } = ORDER_STEP[order.status] || ORDER_STEP.pending;
  const lines = (order.items || []).map((it, i) => ({ ...toLine(it, i, itemsById), status }));
  const subtotal = rupees(order.subtotalInPaise ?? order.totalInPaise);
  const discount = rupees(order.appliedCoupon?.discountInPaise || 0);
  const paid = order.status === 'completed' || bill?.status === 'paid';
  return {
    id: String(order._id),
    number: order.orderNumber,
    backendStatus: order.status,
    restaurantId: String(order.restaurantId),
    tableId: String(order.tableId),
    placedAt: order.createdAt,
    lines,
    status,
    step,
    eta: null,
    count: lines.reduce((a, l) => a + l.qty, 0),
    subtotal,
    coupon: order.appliedCoupon ? { code: order.appliedCoupon.code, amount: discount } : null,
    total: bill ? rupees(bill.totalInPaise) : Math.max(0, subtotal - discount),
    payMode: order.groupTabId ? 'group' : 'later',
    groupTabId: order.groupTabId ? String(order.groupTabId) : null,
    paid,
    paidVia: paid ? PAID_VIA[bill?.paymentMethod] || null : null,
    bill: bill
      ? {
          id: String(bill._id),
          number: bill.billNumber,
          status: bill.status,
          total: rupees(bill.totalInPaise),
          gst: rupees(bill.taxInPaise || 0),
          gstRate: bill.gstRate || 0,
        }
      : null,
    active: !['completed', 'cancelled'].includes(order.status),
    cancelled: order.status === 'cancelled',
  };
}

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Totals block: item total − coupon, plus GST at the restaurant's rate (CGST + SGST,
 * half each), the same way the backend bill computes it. Same keys the mock used.
 */
export function totalsFor(subtotal, coupon = null, gstRate = 0) {
  const off = coupon?.amount || 0;
  const taxable = Math.max(0, r2(subtotal - off));
  const gst = r2((taxable * gstRate) / 100);
  const cgst = r2(Math.floor(gst * 50) / 100);
  return {
    subtotal,
    coupon,
    card: null,
    gstRate,
    cgst,
    sgst: r2(gst - cgst),
    gst,
    total: r2(taxable + gst),
  };
}

/* --------------------------------------------------------------- bills */

const PAID_VIA = { online: 'Online', upi: 'UPI', card: 'Card', cash: 'Cash' };

/** A paid backend bill → a receipt in Visit History. */
export function toReceipt(bill) {
  const items = (bill.items || []).map((it) => ({
    itemId: String(it.foodId),
    name: it.name,
    qty: it.quantity,
    price: rupees(it.priceInPaise + (it.addons || []).reduce((a, x) => a + x.priceInPaise, 0)),
    addons: (it.addons || []).map((a) => a.name),
  }));
  const discount = bill.appliedCoupon
    ? { code: bill.appliedCoupon.code, amount: rupees(bill.appliedCoupon.discountInPaise) }
    : null;
  return {
    id: bill.billNumber || String(bill._id),
    billId: String(bill._id),
    orderId: String(bill.orderId),
    groupTabId: bill.groupTabId || null,
    venue: bill.restaurantName,
    table: bill.tableNumber != null ? String(bill.tableNumber) : '',
    at: bill.paidAt || bill.generatedAt || bill.createdAt,
    paidVia: PAID_VIA[bill.paymentMethod] || null,
    status: bill.status,
    items,
    subtotal: rupees(bill.subtotalInPaise),
    discount,
    card: null,
    taxes: rupees(bill.taxInPaise || 0),
    gstRate: bill.gstRate || 0,
    total: rupees(bill.totalInPaise),
  };
}
