import { describe, it, expect } from 'vitest';
import { CUR, TODAY, NOW, addMonth, dim, daysAgo } from '../src/lib/dates.js';
import { freshState, makeDemo } from '../src/lib/demo.js';
import { stats, monthItems } from '../src/lib/calc.js';
import { reducer, initState } from '../src/lib/reducer.js';
import { balances, defaultAcc, mainAcc, moneyTotals, openingFor, shownBalance } from '../src/lib/money.js';
import { nextMonthPlan, safeToSpend, salaryState, udhaarFlow, variableEstimate } from '../src/lib/plan.js';
import { emisLeft, recActive } from '../src/lib/recurring.js';
import { parseBackup, backupText, csvText } from '../src/lib/backup.js';
import { explain } from '../src/lib/explain.js';

const acc = (id, type, opening, x = {}) => ({ id, n: id, type, opening, since: daysAgo(5), limit: 0, dueDay: 0, target: 0, ...x });
const base = () => ({ ...freshState(), accounts: [acc('bank', 'bank', 10000), acc('card', 'card', -2000), acc('sav', 'savings', 5000)] });
const withMonth = (d, items) => ({ ...d, months: { ...d.months, [CUR]: items } });
const day = (n) => CUR + '-' + String(n).padStart(2, '0');

describe('balances', () => {
  it('expense, income and transfer move the right accounts', () => {
    const d = withMonth(base(), [
      { id: '1', d: TODAY, a: 500, c: 'food', n: '', t: 'e', acc: 'bank' },
      { id: '2', d: TODAY, a: 300, c: 'shop', n: '', t: 'e', acc: 'card' },
      { id: '3', d: TODAY, a: 1000, c: 'inc', n: '', t: 'i', acc: 'bank' },
      { id: '4', d: TODAY, a: 2300, c: 'other', n: '', t: 'x', acc: 'bank', to: 'card' },
    ]);
    const b = balances(d);
    expect(b.bank).toBe(10000 - 500 + 1000 - 2300);
    expect(b.card).toBe(-2000 - 300 + 2300);
    expect(moneyTotals(d, b).cardDue).toBe(0);
  });
  it('entries before an account existed do not touch it', () => {
    const d = { ...base(), months: { [addMonth(CUR, -2)]: [{ id: 'o', d: addMonth(CUR, -2) + '-05', a: 999, c: 'food', n: '', t: 'e', acc: 'bank' }] } };
    expect(balances(d).bank).toBe(10000);
  });
  it('old entries without an account change no balance', () => {
    const d = withMonth(base(), [{ id: 'o', d: TODAY, a: 700, c: 'food', n: '', t: 'e' }]);
    expect(balances(d).bank).toBe(10000);
  });
  it('transfers are not spending', () => {
    const d = withMonth(base(), [{ id: 'x', d: TODAY, a: 2000, c: 'other', n: '', t: 'x', acc: 'bank', to: 'sav' }]);
    expect(stats(d, CUR).spent).toBe(0);
  });
  it('udhaar diya leaves the account, wapas aaya comes back', () => {
    const d = { ...base(), loans: [{ id: 'L', dir: 'diya', who: 'R', a: 3000, d: TODAY, due: '', n: '', acc: 'bank', paid: [{ d: TODAY, a: 1000 }] }] };
    expect(balances(d).bank).toBe(10000 - 3000 + 1000);
  });
  it('reconcile: openingFor makes the account show the typed amount', () => {
    const d = withMonth(base(), [{ id: '1', d: TODAY, a: 500, c: 'food', n: '', t: 'e', acc: 'card' }]);
    const b = balances(d);
    const card = d.accounts[1];
    const fixed = { ...d, accounts: [d.accounts[0], { ...card, opening: openingFor(card, 1234, b) }, d.accounts[2]] };
    expect(shownBalance(fixed.accounts[1], balances(fixed))).toBe(1234);
  });
  it('salary never lands in a balance by itself', () => {
    const d = { ...base(), settings: { ...base().settings, income: 40000, incomeAcc: 'bank', incomeDay: 1 } };
    expect(balances(d).bank).toBe(10000);
  });
  it('a salary entry moves the balance but is not extra income', () => {
    const d = withMonth({ ...base(), settings: { ...base().settings, income: 40000 } }, [{ id: 's', d: TODAY, a: 40000, c: 'inc', n: 'Salary', t: 'i', sal: true, acc: 'bank' }]);
    expect(balances(d).bank).toBe(50000);
    expect(stats(d, CUR).income).toBe(40000);
    expect(salaryState(d)).toBe('in');
  });
});

describe('recurring', () => {
  it('EMIs stop after their months', () => {
    const r = { id: 'e', n: 'EMI', a: 2000, c: 'bills', day: 1, kind: 'emi', months: 3, start: addMonth(CUR, -2) };
    expect(recActive(r, CUR)).toBe(true);
    expect(emisLeft(r, CUR)).toBe(1);
    expect(recActive(r, addMonth(CUR, 1))).toBe(false);
    expect(recActive(r, addMonth(CUR, -3))).toBe(false);
  });
  it('a SIP is a transfer, not a kharcha', () => {
    const d = base();
    d.settings = { ...d.settings, recurring: [{ id: 's', n: 'SIP', a: 3000, c: 'other', day: 1, kind: 'save', acc: 'bank', to: 'sav' }] };
    const it0 = monthItems(d, addMonth(CUR, -1)).find((i) => i.rid === 's');
    d.settings.startMonth = addMonth(CUR, -1);
    const it1 = monthItems(d, addMonth(CUR, -1)).find((i) => i.rid === 's');
    expect(it0).toBeUndefined();
    expect(it1.t).toBe('x');
    expect(stats(d, addMonth(CUR, -1)).spent).toBe(0);
  });
  it('old recurring items (no kind) still work like before', () => {
    const d = makeDemo();
    const old = d.settings.recurring.find((r) => r.id === 'r1');
    expect(old.kind).toBeUndefined();
    expect(monthItems(d, addMonth(CUR, -1)).some((i) => i.rid === 'r1' && i.t === 'e')).toBe(true);
  });
});

describe('next month plan', () => {
  it('adds up step by step', () => {
    const d = makeDemo();
    const P = nextMonthPlan(d);
    const M = P.money;
    expect(P.bachat).toBeCloseTo(P.income - P.fixed - P.v.amt, 6);
    expect(M.start).toBeCloseTo(M.T.liquid - M.T.cardDue + M.salary - M.restSpend - M.pendSave + M.udThis, 6);
    expect(M.end).toBeCloseTo(M.start + P.income - P.fixed - P.v.amt - P.save + P.ud.nextMonth, 6);
  });
  it('fixed next month leaves out EMIs that end this month', () => {
    const d = freshState();
    d.settings.recurring = [
      { id: 'a', n: 'Rent', a: 10000, c: 'rent', day: 1 },
      { id: 'b', n: 'Bike EMI', a: 3000, c: 'bills', day: 5, kind: 'emi', months: 1, start: CUR },
    ];
    const P = nextMonthPlan(d);
    expect(P.fixed).toBe(10000);
    expect(P.ending.map((r) => r.n)).toEqual(['Bike EMI']);
  });
  it('without accounts gives bachat only', () => {
    const P = nextMonthPlan(freshState());
    expect(P.money).toBeNull();
    expect(P.v.basis).toMatch(/Budget/);
  });
  it('uses the past average for roz ka kharcha', () => {
    const d = freshState();
    d.settings.startMonth = addMonth(CUR, -2);
    d.months[addMonth(CUR, -1)] = [{ id: 'p', d: addMonth(CUR, -1) + '-03', a: 9000, c: 'food', n: '', t: 'e' }];
    d.months[addMonth(CUR, -2)] = [{ id: 'q', d: addMonth(CUR, -2) + '-03', a: 3000, c: 'food', n: '', t: 'e' }];
    expect(variableEstimate(d).amt).toBe(6000);
  });
  it('udhaar is split by when it is due', () => {
    const nx = addMonth(CUR, 1) + '-10';
    const f = udhaarFlow([
      { dir: 'diya', a: 1000, paid: [], due: nx },
      { dir: 'liya', a: 400, paid: [], due: nx },
      { dir: 'diya', a: 50, paid: [], due: daysAgo(3) },
    ]);
    expect(f.nextMonth).toBe(600);
    expect(f.late).toBe(50);
  });
  it('salary counts toward kharch layak only when marked "aani hai"', () => {
    const d = { ...base(), settings: { ...base().settings, income: 40000, incomeAcc: 'bank', incomeDay: 28 } };
    expect(safeToSpend(d).amt).toBe(8000);
    d.settings.salary = { [CUR]: 'in' };
    expect(safeToSpend(d).amt).toBe(8000);
    d.settings.salary = { [CUR]: 'pending' };
    expect(safeToSpend(d).amt).toBe(48000);
    expect(nextMonthPlan(d).money.salary).toBe(40000);
  });
  it('safe to spend keeps card bill and pending bills aside', () => {
    const d = base();
    const sf = safeToSpend(d);
    expect(sf.amt).toBe(10000 - 2000);
  });
});

describe('compat + backup', () => {
  it('data saved by the old app (no accounts) loads', () => {
    const old = { settings: { ...freshState().settings }, months: {}, loans: [] };
    const s = initState(old);
    expect(s.data.accounts).toEqual([]);
    expect(nextMonthPlan(s.data).money).toBeNull();
  });
  it('first account in demo mode starts own data', () => {
    const s = reducer(initState(null), { type: 'putAccount', item: acc('b', 'bank', 100) });
    expect(s.mode).toBe('local');
    expect(s.data.accounts.map((a) => a.id)).toEqual(['b']);
    expect(s.data.months).toEqual({});
  });
  it('backup keeps accounts, transfers and account links', () => {
    const d = withMonth(base(), [{ id: 'x', d: TODAY, a: 50, c: 'other', n: 'card', t: 'x', acc: 'bank', to: 'card' }]);
    const out = parseBackup(backupText(d));
    expect(out.accounts).toHaveLength(3);
    expect(out.months[CUR][0]).toMatchObject({ t: 'x', acc: 'bank', to: 'card' });
    expect(csvText(d)).toContain('transfer');
  });
  it('old backups without accounts restore', () => {
    const d = freshState();
    const txt = JSON.stringify({ settings: d.settings, months: {}, loans: [] });
    expect(parseBackup(txt).accounts).toEqual([]);
  });
  it('explains "abhi kharch layak"', () => {
    expect(explain('money', makeDemo(), CUR).rows.length).toBeGreaterThan(1);
  });
  it('demo month total is unchanged by a fresh transfer', () => {
    const d = makeDemo();
    const before = stats(d, CUR).spent;
    d.months[CUR] = [...d.months[CUR], { id: 'zz', d: TODAY, a: 5000, c: 'other', n: '', t: 'x', acc: 'A2', to: 'A4' }];
    expect(stats(d, CUR).spent).toBe(before);
    expect(dim(CUR)).toBeGreaterThan(27);
  });
});

describe('spending vs saving money', () => {
  const two = () => ({
    ...freshState(),
    accounts: [acc('hdfc', 'bank', 20000), acc('sbi', 'bank', 20000)],
  });
  it('a bank account kept for saving is not spendable once typed as savings', () => {
    const d = two();
    expect(safeToSpend(d).amt).toBe(40000);
    const saved = { ...d, accounts: d.accounts.map((a) => (a.id === 'sbi' ? { ...a, type: 'savings' } : a)) };
    const T = moneyTotals(saved);
    expect(T.liquid).toBe(20000);
    expect(T.saved).toBe(20000);
    expect(safeToSpend(saved).amt).toBe(20000);
  });
  it('a bill with no account is paid from the main account', () => {
    const d = { ...two(), settings: { ...freshState().settings, mainAcc: 'sbi', recurring: [{ id: 'r', n: 'Rent', a: 5000, c: 'rent', day: 1 }] } };
    const b = balances(d);
    expect(b.sbi).toBe(20000 - (TODAY.slice(0, 7) === CUR && NOW.getDate() >= 1 ? 5000 : 0));
    expect(b.hdfc).toBe(20000);
  });
  it('main account falls back to the first bank when none is marked', () => {
    expect(mainAcc(two()).id).toBe('hdfc');
    expect(defaultAcc(two())).toBe('hdfc');
    expect(mainAcc({ ...two(), settings: { ...freshState().settings, mainAcc: 'sbi' } }).id).toBe('sbi');
  });
  it('next month never counts salary that has not been added', () => {
    const d = { ...two(), settings: { ...freshState().settings, income: 40000 } };
    const M = nextMonthPlan(d).money;
    expect(M.end - M.endNoSalary).toBe(40000);
    expect(M.salary).toBe(0);
  });
});

describe('editing an entry', () => {
  const start = () => {
    const d = withMonth(base(), [{ id: 'e1', d: TODAY, a: 1500, c: 'travel', n: 'petrol', t: 'e', acc: 'bank' }]);
    return { data: d, mode: 'local' };
  };
  it('a corrected amount changes the balance and spend', () => {
    const s = start();
    const item = { ...s.data.months[CUR][0], a: 150 };
    const next = reducer(s, { type: 'updateTx', from: CUR, item });
    expect(balances(next.data).bank).toBe(10000 - 150);
    expect(stats(next.data, CUR).spent).toBe(150);
    expect(next.data.months[CUR]).toHaveLength(1);
  });
  it('moving it to another account moves the money', () => {
    const s = start();
    const item = { ...s.data.months[CUR][0], acc: 'sav' };
    const b = balances(reducer(s, { type: 'updateTx', from: CUR, item }).data);
    expect(b.bank).toBe(10000);
    expect(b.sav).toBe(5000 - 1500);
  });
  it('changing the month moves the entry between months', () => {
    const s = start();
    const prev = addMonth(CUR, -1);
    const item = { ...s.data.months[CUR][0], d: prev + '-10' };
    const next = reducer(s, { type: 'updateTx', from: CUR, item });
    expect(next.data.months[CUR]).toHaveLength(0);
    expect(next.data.months[prev]).toHaveLength(1);
    expect(next.data.settings.startMonth).toBe(prev);
  });
});
