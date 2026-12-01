import { monthDiff } from './dates.js';

export const REC_KINDS = [
  { id: 'rent', n: 'Rent', c: 'rent', ph: 'Flat ka rent' },
  { id: 'bill', n: 'Bill', c: 'bills', ph: 'Bijli, WiFi, maid' },
  { id: 'emi', n: 'EMI', c: 'bills', ph: 'Phone EMI' },
  { id: 'sub', n: 'Subscription', c: 'fun', ph: 'Netflix, gym' },
  { id: 'save', n: 'Saving / SIP', c: 'other', ph: 'SIP, RD' },
];
export const REC_KIND = Object.fromEntries(REC_KINDS.map((k) => [k.id, k]));

export const kindOf = (r) => (REC_KIND[r.kind] ? r.kind : r.c === 'rent' ? 'rent' : 'bill');
export const isSave = (r) => kindOf(r) === 'save';

/** An EMI runs for `months` months from `start`; everything else runs every month. */
export const recActive = (r, k) => !(r.months > 0) || (k >= r.start && monthDiff(r.start, k) < r.months);

/** EMIs left including month `k`, or null for items without an end. */
export const emisLeft = (r, k) => (r.months > 0 ? Math.max(0, r.months - monthDiff(r.start, k)) : null);
