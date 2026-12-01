import { CUR, NOW, TODAY, addMonth, dim } from './dates.js';
import { stats, varSpentOf } from './calc.js';
import { leftOf } from './loans.js';
import { balances, moneyTotals } from './money.js';
import { emisLeft, isSave, kindOf, recActive } from './recurring.js';

const sumA = (arr) => arr.reduce((s, r) => s + r.a, 0);

/** Open udhaar split by when it is due: late, rest of this month, next month. Positive = aana hai. */
export function udhaarFlow(loans) {
  const nxt = addMonth(CUR, 1);
  const out = { late: 0, thisMonth: 0, nextMonth: 0 };
  (loans || []).forEach((l) => {
    if (l.closed || !l.due) return;
    const v = (l.dir === 'diya' ? 1 : -1) * leftOf(l);
    if (l.due < TODAY) out.late += v;
    else if (l.due.slice(0, 7) === CUR) out.thisMonth += v;
    else if (l.due.slice(0, 7) === nxt) out.nextMonth += v;
  });
  return out;
}

/** Roz ke (non-fixed) kharche ka andaza for next month, with where it came from. */
export function variableEstimate(data, s = stats(data, CUR)) {
  const st = data.settings;
  const past = [];
  for (let i = 1; i <= 3; i++) {
    const k = addMonth(CUR, -i);
    if (k >= st.startMonth) {
      const v = varSpentOf(data, k);
      if (v > 0) past.push(v);
    }
  }
  if (past.length) return { amt: past.reduce((a, b) => a + b, 0) / past.length, basis: 'Pichle ' + past.length + ' mahine ka average' };
  const thisVar = s.projected - s.auto - s.pending;
  if (s.varSpent > 0) return { amt: thisVar, basis: 'Is mahine ki speed se' };
  const fixed = sumA(st.recurring.filter((r) => !isSave(r) && recActive(r, CUR)));
  return { amt: Math.max(0, s.budget - fixed), basis: 'Budget ke hisaab se (abhi data nahi)' };
}

/** What is still to come this month from the fixed list, money that must stay aside. */
export function pendingThisMonth(data) {
  const day = NOW.getDate();
  const D = dim(CUR);
  const list = data.settings.recurring.filter((r) => recActive(r, CUR) && Math.min(r.day, D) > day);
  return { fixed: sumA(list.filter((r) => !isSave(r))), save: sumA(list.filter(isSave)), list };
}

/**
 * This month's salary: 'in' once it is in a balance (marked, or added as a salary entry),
 * 'pending' when the user said it has not come yet, '' while unknown.
 */
export function salaryState(data, k = CUR) {
  const got = (data.months[k] || []).some((i) => i.t === 'i' && i.sal);
  return got ? 'in' : ((data.settings.salary || {})[k] || '');
}

/** Only salary the user confirmed is still to come counts; unknown counts as nothing. */
export const salaryPending = (data) => (salaryState(data) === 'pending' ? data.settings.income : 0);

/** "Abhi kharch layak": spendable money once this month's bills, SIPs and udhaar to return are set aside. */
export function safeToSpend(data, bal = balances(data)) {
  const T = moneyTotals(data, bal);
  const p = pendingThisMonth(data);
  const ud = udhaarFlow(data.loans);
  const giveBack = Math.max(0, -Math.min(0, ud.thisMonth)) + Math.max(0, -Math.min(0, ud.late));
  const amt = T.net + salaryPending(data) - p.fixed - p.save - giveBack;
  const daysLeft = dim(CUR) - NOW.getDate() + 1;
  return { amt, perDay: amt / daysLeft, daysLeft, T, p, giveBack };
}

/**
 * Next month, step by step. `bachat` works without accounts (income − fixed − roz ka kharcha).
 * When accounts exist, `start`/`end` follow the spendable money (cash+bank+UPI − card bill)
 * from today to the end of next month.
 */
export function nextMonthPlan(data) {
  const st = data.settings;
  const nxt = addMonth(CUR, 1);
  const s = stats(data, CUR);
  const recs = st.recurring;
  const fixedList = recs.filter((r) => !isSave(r) && recActive(r, nxt));
  const saveList = recs.filter((r) => isSave(r) && recActive(r, nxt));
  const ending = recs.filter((r) => kindOf(r) === 'emi' && recActive(r, CUR) && !recActive(r, nxt));
  const lastEmis = fixedList.filter((r) => emisLeft(r, nxt) === 1);
  const v = variableEstimate(data, s);
  const fixed = sumA(fixedList);
  const save = sumA(saveList);
  const income = st.income;
  const bachat = income - fixed - v.amt;
  const ud = udhaarFlow(data.loans);

  const hasMoney = (data.accounts || []).length > 0;
  let money = null;
  if (hasMoney) {
    const T = moneyTotals(data);
    const p = pendingThisMonth(data);
    const salary = salaryPending(data);
    const restSpend = Math.max(0, s.projected - s.spent);
    const rest = salary - restSpend - p.save + ud.thisMonth;
    const start = T.net + rest;
    const endNoSalary = start - fixed - v.amt - save + ud.nextMonth;
    const end = endNoSalary + income;
    money = { T, salary, restSpend, pendSave: p.save, udThis: ud.thisMonth, rest, start, end, endNoSalary };
  }
  return { nxt, s, income, fixed, fixedList, save, saveList, ending, lastEmis, v, bachat, ud, money, goal: st.goal };
}
