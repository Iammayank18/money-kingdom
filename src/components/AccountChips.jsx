import { ACC_TYPE, groupOf, shownBalance } from '../lib/money.js';
import { inr } from '../lib/format.js';

const DOT = { liquid: '#2a78d6', saved: '#1baf7a', card: '#e34948' };

/** Pick one account. `only` filters which accounts are offered. */
export default function AccountChips({ label, accounts, bal, value, onChange, only }) {
  const list = only ? accounts.filter(only) : accounts;
  if (!list.length) return null;
  return (
    <div className="field">
      <label>{label}</label>
      <div className="filters accs" role="group" aria-label={label}>
        {list.map((a) => {
          const v = shownBalance(a, bal);
          const card = groupOf(a) === 'card';
          return (
            <button type="button" key={a.id} className="chip" style={{ '--cc': DOT[groupOf(a)] }} aria-pressed={value === a.id} onClick={() => onChange(a.id)}>
              <i></i>
              {a.n}
              <small className="num">{card ? (v > 0 ? inr(v) + ' bill' : 'clear') : inr(v)}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const accLabel = (a) => (a ? a.n : '');
export const typeName = (a) => (ACC_TYPE[a.type] || ACC_TYPE.bank).n;
