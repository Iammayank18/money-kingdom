import { describe, it, expect } from 'vitest';
import { daysAgo } from '../src/lib/dates.js';
import { quickList, topCats } from '../src/lib/quick.js';

const e = (id, d, a, n, c = 'food', x = {}) => ({ id, d: daysAgo(d), a, n, c, t: 'e', ...x });
const data = (items) => ({ months: { m: items } });

describe('quick chips', () => {
  it('needs the same note and amount twice', () => {
    const q = quickList(data([e(1, 1, 20, 'chai'), e(2, 2, 20, 'chai'), e(3, 3, 150, 'lunch'), e(4, 4, 25, 'chai')]));
    expect(q.map((x) => x.n + x.a)).toEqual(['chai20']);
  });
  it('ignores auto entries, income and entries older than 60 days', () => {
    const q = quickList(data([e(1, 1, 99, 'rent', 'rent', { auto: true }), e(2, 2, 99, 'rent', 'rent', { auto: true }), e(3, 70, 20, 'chai'), e(4, 71, 20, 'chai'), { id: 5, d: daysAgo(1), a: 5, n: 'x', t: 'i' }, { id: 6, d: daysAgo(2), a: 5, n: 'x', t: 'i' }]));
    expect(q).toEqual([]);
  });
  it('ranks by use and remembers the latest account', () => {
    const q = quickList(data([e(1, 5, 20, 'chai', 'food', { acc: 'A' }), e(2, 1, 20, 'chai', 'food', { acc: 'B' }), e(3, 2, 300, 'petrol', 'travel'), e(4, 3, 300, 'petrol', 'travel'), e(5, 4, 300, 'petrol', 'travel')]));
    expect(q.map((x) => x.n)).toEqual(['petrol', 'chai']);
    expect(q[1].acc).toBe('B');
  });
  it('top categories are the most used, padded with defaults', () => {
    const t = topCats(data([e(1, 1, 5, 'a', 'care'), e(2, 2, 5, 'a', 'care'), e(3, 3, 5, 'b', 'help')]));
    expect(t).toEqual(['care', 'help', 'food', 'travel']);
  });
  it('a fresh user gets the defaults', () => {
    expect(topCats(data([]))).toEqual(['food', 'travel', 'groc', 'shop']);
  });
});
