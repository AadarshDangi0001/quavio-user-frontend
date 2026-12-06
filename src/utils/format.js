/** Formatting helpers. All money is in rupees (INR). */

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** money(1865.9) → "₹1,866" · money(1865.9, { decimals: true }) → "₹1,865.90" · negatives get a real minus. */
export function money(value, { decimals = false, sign = false } = {}) {
  if (value == null || Number.isNaN(value)) return '—';
  const prefix = value < 0 ? '−' : sign && value > 0 ? '+' : '';
  return `${prefix}₹${(decimals ? inr2 : inr).format(Math.abs(value))}`;
}

/** Keep paise only when there are any: 1880 → "₹1,880", 1865.9 → "₹1,865.90". */
export function price(value) {
  return money(value, { decimals: !Number.isInteger(Math.round(value * 100) / 100) });
}

export function number(value) {
  return inr.format(value);
}

/** "Priyansh Sharma" → "PS", "Aadarsh" → "AA" (first two letters for one word, like the design). */
export function initials(name = '') {
  const parts = name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function pluralize(count, one, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/** "+91 98765 43210" from "9876543210". */
export function formatPhone(digits = '') {
  const d = String(digits).replace(/\D/g, '').slice(-10);
  if (d.length < 10) return d;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

/** "74893*****" — the design masks the last five digits on the profile. */
export function maskPhone(digits = '') {
  const d = String(digits).replace(/\D/g, '').slice(-10);
  return `${d.slice(0, 5)}*****`;
}

const timeFmt = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
const dateFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function time(value) {
  return timeFmt
    .format(new Date(value))
    .replace(/\s?(am|pm)/i, (m) => ` ${m.trim().toUpperCase()}`);
}

export function date(value) {
  return dateFmt.format(new Date(value));
}

/** "12 mins ago", "1 hour ago", "Just now". */
export function ago(value) {
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
