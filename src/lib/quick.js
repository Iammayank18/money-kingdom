import { daysAgo } from './dates.js';

const WINDOW = 60;
const DEFAULT_CATS = ['food', 'travel', 'groc', 'shop'];

const recentExpenses = (data) => {
  const from = daysAgo(WINDOW);
  return Object.values(data.months).flat().filter((i) => i.t === 'e' && !i.auto && i.d >= from);
};

/** Expenses the user repeats: same note (or category) and amount at least twice, most used first. */
export function quickList(data, limit = 4) {
  const seen = new Map();
  recentExpenses(data).forEach((i) => {
    const n = (i.n || '').trim();
    const key = (n || i.c).toLowerCase() + '|' + i.a;
    const q = seen.get(key) || { n, a: i.a, c: i.c, acc: '', count: 0, last: '' };
    q.count += 1;
    if (i.d >= q.last) {
      q.last = i.d;
      q.acc = i.acc || q.acc;
    }
    seen.set(key, q);
  });
  return [...seen.values()]
    .filter((q) => q.count >= 2)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit);
}

/** Categories to show first in the add sheet: the user's most used, padded with sensible defaults. */
export function topCats(data, limit = 4) {
  const count = {};
  recentExpenses(data).forEach((i) => (count[i.c] = (count[i.c] || 0) + 1));
  const used = Object.keys(count).sort((a, b) => count[b] - count[a]);
  return [...used, ...DEFAULT_CATS.filter((c) => !used.includes(c))].slice(0, limit);
}
