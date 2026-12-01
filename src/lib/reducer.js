import { CUR } from './dates.js';
import { makeDemo, freshState } from './demo.js';

/**
 * App data lives here: { data: { settings, months, loans }, mode: 'demo' | 'local' }.
 * Every action returns new objects; nothing is mutated. In demo mode, the first write
 * converts the example data into the user's own (blank) data, as the original app did.
 */
export const initState = (stored) =>
  stored
    ? {
        data: {
          settings: stored.settings,
          months: stored.months || {},
          loans: Array.isArray(stored.loans) ? stored.loans : [],
          accounts: Array.isArray(stored.accounts) ? stored.accounts : [],
        },
        mode: 'local',
      }
    : { data: makeDemo(), mode: 'demo' };

const own = (state) => (state.mode === 'demo' ? { data: freshState(), mode: 'local' } : state);
const withData = (state, patch) => ({ ...state, data: { ...state.data, ...patch } });
const withSettings = (state, patch) => withData(state, { settings: { ...state.data.settings, ...patch } });

export function reducer(state, a) {
  switch (a.type) {
    case 'startOwn':
      return { data: freshState(), mode: 'local' };

    case 'addTx': {
      const s = own(state);
      const { mk, item } = a;
      let next = withData(s, { months: { ...s.data.months, [mk]: [...(s.data.months[mk] || []), item] } });
      if (mk < s.data.settings.startMonth) next = withSettings(next, { startMonth: mk });
      return next;
    }
    case 'updateTx': {
      const { from, item } = a;
      const to = item.d.slice(0, 7);
      const months = { ...state.data.months };
      if (from === to) months[from] = (months[from] || []).map((x) => (x.id === item.id ? item : x));
      else {
        months[from] = (months[from] || []).filter((x) => x.id !== item.id);
        months[to] = [...(months[to] || []), item];
      }
      const next = withData(state, { months });
      return to < state.data.settings.startMonth ? withSettings(next, { startMonth: to }) : next;
    }
    case 'removeTx': {
      const arr = state.data.months[a.mk] || [];
      return withData(state, { months: { ...state.data.months, [a.mk]: arr.filter((x) => x.id !== a.id) } });
    }

    // Edits to example data apply in memory only (never persisted), same as the original app.
    case 'setNumber': // income / goal
      return withSettings(state, { [a.key]: a.value });
    case 'setBudget':
      return withSettings(state, { budgets: { ...state.data.settings.budgets, [a.id]: a.value } });
    case 'addRecurring': {
      const s = own(state);
      return withSettings(s, { recurring: [...s.data.settings.recurring, a.item] });
    }
    case 'delRecurring':
      return withSettings(state, { recurring: state.data.settings.recurring.filter((r) => r.id !== a.id) });
    case 'putRecurring': {
      const s = own(state);
      const list = s.data.settings.recurring;
      const at = list.findIndex((r) => r.id === a.item.id);
      const next = at < 0 ? [...list, a.item] : list.map((r) => (r.id === a.item.id ? a.item : r));
      return withSettings(s, { recurring: next });
    }
    case 'setSettings':
      return withSettings(own(state), a.patch);

    case 'putAccount': {
      const s = own(state);
      const list = s.data.accounts;
      const at = list.findIndex((x) => x.id === a.item.id);
      return withData(s, { accounts: at < 0 ? [...list, a.item] : list.map((x) => (x.id === a.item.id ? a.item : x)) });
    }
    case 'delAccount':
      return withData(state, { accounts: state.data.accounts.filter((x) => x.id !== a.id) });

    case 'updateLoans': // a.fn: (loans) => loans, pure
      return withData(own(state), { loans: a.fn(own(state).data.loans) });

    case 'restore':
      return { data: a.data, mode: 'local' };
    case 'reset':
      return { data: freshState(), mode: 'local' };
    default:
      return state;
  }
}

/** Keeps the viewed month inside [startMonth, current month]. */
export function clampMonth(month, data) {
  if (month > CUR) return CUR;
  if (month < data.settings.startMonth && month < CUR) return data.settings.startMonth;
  return month;
}
