import { useApp } from '../AppContext.js';
import { CAT } from '../lib/categories.js';
import { CUR, TODAY } from '../lib/dates.js';
import { inr, uid } from '../lib/format.js';
import { monthItems, stats } from '../lib/calc.js';
import { groupOf, moneyTotals, defaultAcc } from '../lib/money.js';
import { quickList } from '../lib/quick.js';
import { safeToSpend, salaryState, udhaarFlow } from '../lib/plan.js';
import InfoButton from '../components/InfoButton.jsx';
import StartCard from '../components/StartCard.jsx';

const kindLabel = (a) => ({ liquid: 'kharch', saved: 'bachat', card: 'card' })[groupOf(a)];

function udhaarLine(ud) {
  if (ud.late > 0) return inr(ud.late) + ' udhaar late hai';
  if (ud.late < 0) return inr(-ud.late) + ' lautana late ho gaya';
  if (ud.thisMonth > 0) return 'Is mahine ' + inr(ud.thisMonth) + ' udhaar aana hai';
  if (ud.thisMonth < 0) return 'Is mahine ' + inr(-ud.thisMonth) + ' lautana hai';
  return '';
}

/** Aaj: how much can I spend, where is the money, what needs a look. */
export default function HomePanel() {
  const { data, bal, mode, apply, toast, setTab, openAdd } = useApp();
  const st = data.settings;
  const cur = stats(data, CUR);
  const hasAcc = data.accounts.length > 0;
  const today = monthItems(data, CUR).filter((i) => i.d === TODAY && !i.auto && i.t !== 'x');
  const todaySpent = today.reduce((s, i) => s + (i.t === 'e' ? i.a : 0), 0);

  if (!(st.income > 0) && !hasAcc) return <StartCard />;

  const safe = hasAcc ? safeToSpend(data, bal) : null;
  const left = cur.budget - cur.spent;
  const hero = safe ? safe.amt : left;
  const T = moneyTotals(data, bal);
  const ud = udhaarLine(udhaarFlow(data.loans));
  const salaryAsk = hasAcc && st.income > 0 && !salaryState(data);
  const chips = quickList(data);
  const strip = data.accounts.filter((a) => groupOf(a) !== 'card').slice(0, 4);
  const pct = st.income > 0 ? Math.min(100, Math.max(0, (cur.spent / cur.budget) * 100)) : 0;

  const tap = (q) => {
    if (mode === 'demo') return openAdd({ a: q.a, n: q.n, c: q.c });
    const acc = data.accounts.some((a) => a.id === q.acc) ? q.acc : defaultAcc(data);
    const item = { id: uid(), d: TODAY, a: q.a, c: q.c, n: q.n, t: 'e' };
    if (acc) item.acc = acc;
    apply({ type: 'addTx', mk: CUR, item });
    toast(inr(q.a) + ' ' + (q.n || CAT[q.c].n) + ' add hua', () => apply({ type: 'removeTx', mk: CUR, id: item.id }));
  };

  return (
    <>
      {!(st.income > 0) && <StartCard />}
      <div className="safe hero">
        {safe && <InfoButton k="money" label="Abhi kharch layak" />}
        <span>{safe ? 'Abhi kharch layak' : 'Is mahine bacha budget'}</span>
        <b className="num" style={hero < 0 ? { color: '#FFB4A6' } : undefined}>{inr(hero)}</b>
        {safe && <small>{safe.amt > 0 ? 'Roz ' + inr(safe.perDay) + ' tak · ' + safe.daysLeft + ' din baaki' : 'Paisa kam pad sakta hai'}</small>}
        {st.income > 0 && <div className="hero-bar"><div style={{ width: pct + '%' }}></div></div>}
        <small>Aaj {inr(todaySpent)} · is mahine {inr(cur.spent)}{st.income > 0 ? ' / ' + inr(cur.budget) : ''}</small>
      </div>

      <div className="qchips" role="group" aria-label="Jaldi add karo">
        {chips.map((q) => (
          <button key={q.n + q.c + q.a} className="chip" onClick={() => tap(q)}>{q.n || CAT[q.c].n} {inr(q.a)}</button>
        ))}
        <button className="chip plus" onClick={() => openAdd()}>+ Naya kharcha</button>
      </div>

      {!hasAcc && st.income > 0 && (
        <button className="nudge" onClick={() => setTab('paisa')}>Paisa kahan hai? Accounts add karo<i>›</i></button>
      )}
      {salaryAsk && <button className="nudge warn" onClick={() => setTab('paisa')}>Salary aayi? Batao, tab hisaab sahi banega<i>›</i></button>}
      {ud && <button className="nudge" onClick={() => setTab('udhaar')}>{ud}<i>›</i></button>}

      {hasAcc && (
        <div className="mini-accs">
          {strip.map((a) => (
            <button key={a.id} className="mini-acc" onClick={() => setTab('paisa')}>
              <span>{a.n} · {kindLabel(a)}</span>
              <b className="num">{inr(bal[a.id] || 0)}</b>
            </button>
          ))}
          {T.cardDue > 0 && (
            <button className="mini-acc due" onClick={() => setTab('bills')}>
              <span>Card ka bill</span>
              <b className="num">{inr(T.cardDue)}</b>
            </button>
          )}
        </div>
      )}

      <div className="panel-head"><h3>Aaj</h3><button className="linkbtn" onClick={() => setTab('entries')}>Sab kharche ›</button></div>
      {today.length ? (
        <div className="day">
          {today.map((i) => {
            const c = i.t === 'i' ? { n: 'Income', c: 'var(--good)' } : CAT[i.c] || CAT.other;
            const name = i.n || c.n;
            const acc = (data.accounts.find((a) => a.id === i.acc) || {}).n;
            return (
              <button className="tx tap" key={i.id} onClick={() => setTab('entries')}>
                <div className="ic" style={{ '--cc': c.c }}>{name.trim().charAt(0).toUpperCase() || '₹'}</div>
                <div style={{ minWidth: 0 }}><div className="t">{name}</div><div className="s">{c.n}{acc ? ' · ' + acc : ''}</div></div>
                <div className={'a num' + (i.t === 'i' ? ' in' : '')}>{i.t === 'i' ? '+' : ''}{inr(i.a)}</div>
                <span></span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="sub">Aaj abhi kuch nahi likha. + dabao ya upar se chip chuno.</p>
      )}
    </>
  );
}
