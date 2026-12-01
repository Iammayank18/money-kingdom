import { CUR, TODAY, addMonth } from './dates.js';
import { monthItems } from './calc.js';

export const ACC_TYPES = [
  { id: 'bank', n: 'Bank', g: 'liquid', ph: 'SBI, HDFC' },
  { id: 'wallet', n: 'UPI / Wallet', g: 'liquid', ph: 'GPay, Paytm' },
  { id: 'cash', n: 'Cash', g: 'liquid', ph: 'Jeb ka cash' },
  { id: 'savings', n: 'Savings / FD', g: 'saved', ph: 'Emergency fund, RD' },
  { id: 'card', n: 'Credit card', g: 'card', ph: 'HDFC card' },
];
export const ACC_TYPE = Object.fromEntries(ACC_TYPES.map((t) => [t.id, t]));
export const groupOf = (a) => (ACC_TYPE[a.type] || ACC_TYPE.bank).g;

/**
 * Current balance of every account. An account starts at `opening` on its `since` date;
 * manual entries from that date on move it, auto (recurring) entries only after it,
 * because the balance typed on that day already includes what was due that day.
 * Salary is never assumed: it moves a balance only as a real income entry.
 * A recurring bill with no account is paid from the main spending account.
 * Cards are negative while a bill is outstanding.
 */
export function balances(data) {
  const accs = data.accounts || [];
  const bal = {};
  const since = {};
  accs.forEach((a) => {
    bal[a.id] = a.opening;
    since[a.id] = a.since;
  });
  if (!accs.length) return bal;
  const add = (id, v, d, auto) => {
    if (!(id in bal) || d > TODAY) return;
    if (auto ? d <= since[id] : d < since[id]) return;
    bal[id] += v;
  };
  const main = (mainAcc(data) || {}).id;
  const first = accs.reduce((m, a) => (a.since < m ? a.since : m), TODAY).slice(0, 7);
  for (let k = first; k <= CUR; k = addMonth(k, 1)) {
    monthItems(data, k).forEach((i) => {
      const from = i.auto && !i.acc ? main : i.acc;
      if (i.t === 'e') add(from, -i.a, i.d, i.auto);
      else if (i.t === 'i') add(from, i.a, i.d, i.auto);
      else if (i.t === 'x') {
        add(from, -i.a, i.d, i.auto);
        add(i.to, i.a, i.d, i.auto);
      }
    });
  }
  (data.loans || []).forEach((l) => {
    const s = l.dir === 'diya' ? -1 : 1;
    add(l.acc, s * l.a, l.d, false);
    (l.paid || []).forEach((p) => add(p.acc || l.acc, -s * p.a, p.d, false));
  });
  Object.keys(bal).forEach((k) => (bal[k] = Math.round(bal[k])));
  return bal;
}

export function moneyTotals(data, bal = balances(data)) {
  let liquid = 0;
  let saved = 0;
  let cardDue = 0;
  (data.accounts || []).forEach((a) => {
    const g = groupOf(a);
    const v = bal[a.id] || 0;
    if (g === 'liquid') liquid += v;
    else if (g === 'saved') saved += v;
    else cardDue += Math.max(0, -v);
  });
  return { liquid, saved, cardDue, net: liquid - cardDue };
}

/** Balance shown to the user: cards as the bill amount (positive = due). */
export const shownBalance = (a, bal) => (groupOf(a) === 'card' ? -(bal[a.id] || 0) : bal[a.id] || 0);

/** `opening` that makes the account show `shown` today, keeping its history. */
export function openingFor(a, shown, bal) {
  const target = groupOf(a) === 'card' ? -shown : shown;
  return a.opening + (target - (bal[a.id] || 0));
}

/** The account daily spending and bills are paid from: the one the user marked, else the first bank. */
export function mainAcc(data) {
  const liquid = (data.accounts || []).filter((a) => groupOf(a) === 'liquid');
  return liquid.find((a) => a.id === data.settings.mainAcc) || liquid.find((a) => a.type === 'bank') || liquid[0];
}

export const defaultAcc = (data, t = 'e') => {
  const accs = data.accounts || [];
  const main = mainAcc(data);
  if (main) return main.id;
  return (accs.find((a) => t === 'e' || groupOf(a) !== 'card') || {}).id || '';
};
