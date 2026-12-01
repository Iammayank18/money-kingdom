import { useState } from 'react';
import { useApp } from '../AppContext.js';
import { CUR, TODAY, daysUntilDay, mName } from '../lib/dates.js';
import { inr, parseAmt, uid } from '../lib/format.js';
import { ACC_TYPES, ACC_TYPE, groupOf, mainAcc, moneyTotals, openingFor, shownBalance } from '../lib/money.js';
import { safeToSpend, salaryPending, salaryState } from '../lib/plan.js';
import { loanSum } from '../lib/loans.js';
import NumField from '../components/NumField.jsx';
import InfoButton from '../components/InfoButton.jsx';
import Empty from './Empty.jsx';
import AccountChips from '../components/AccountChips.jsx';
import Row from '../components/Row.jsx';

const blank = (type = 'bank') => ({ id: '', type, n: '', bal: '', limit: '', dueDay: '', target: '', main: false });
const names = (list) => list.map((a) => a.n).join(' + ');
const GROUPS = [
  ['liquid', 'Cash / Bank / UPI'],
  ['saved', 'Savings'],
  ['card', 'Credit card (baaki bill)'],
];

function AccountForm({ form, setForm, onSave, onCancel, onDelete }) {
  const [err, setErr] = useState('');
  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErr('');
  };
  const t = ACC_TYPE[form.type];
  const card = form.type === 'card';
  const save = () => {
    const e = onSave();
    if (e) setErr(e);
  };
  return (
    <div className="acc-form">
      {(!form.id || !card) && (
        <div className="field">
          <label>Ye account kis kaam ka hai</label>
          <div className="filters" role="group" aria-label="Account type">
            {ACC_TYPES.filter((x) => !form.id || x.id !== 'card').map((x) => (
              <button key={x.id} type="button" className="chip" aria-pressed={form.type === x.id} onClick={() => set('type')(x.id)}>{x.n}</button>
            ))}
          </div>
          {form.type === 'savings' && <p className="sub">Savings wala paisa "Abhi kharch layak" mein nahi judta.</p>}
        </div>
      )}
      <div className="grid2">
        <div className="field">
          <label htmlFor="ac_n">Naam</label>
          <input className="inp" id="ac_n" maxLength={30} placeholder={t.ph} value={form.n} onChange={(e) => set('n')(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ac_b">{card ? 'Abhi kitna bill baaki (₹)' : form.id ? 'Asli balance abhi (₹)' : 'Abhi kitna hai (₹)'}</label>
          <NumField id="ac_b" placeholder="0" value={form.bal} onChange={set('bal')} />
        </div>
        {card && (
          <>
            <div className="field"><label htmlFor="ac_l">Credit limit (₹)</label><NumField id="ac_l" placeholder="jaise 50000" value={form.limit} onChange={set('limit')} /></div>
            <div className="field"><label htmlFor="ac_d">Bill due date (1–31)</label><NumField id="ac_d" day placeholder="jaise 18" value={form.dueDay} onChange={set('dueDay')} /></div>
          </>
        )}
        {form.type === 'savings' && (
          <div className="field"><label htmlFor="ac_t">Goal (optional, ₹)</label><NumField id="ac_t" placeholder="jaise 100000" value={form.target} onChange={set('target')} /></div>
        )}
      </div>
      {ACC_TYPE[form.type].g === 'liquid' && (
        <button type="button" className="chip wide" aria-pressed={form.main} onClick={() => set('main')(!form.main)}>
          {form.main ? '✓ ' : ''}Main kharch account: roz ke kharche aur bills yahin se kategi
        </button>
      )}
      {form.id && <p className="sub">Hisaab galat lage toh yahan asli balance daal do. Purani entries waise hi rahengi, sirf balance theek hoga.</p>}
      <div className="err" hidden={!err}>{err}</div>
      <div className="btnrow">
        <button className="btn sm" onClick={save}>{form.id ? 'Update karo' : 'Account add karo'}</button>
        {onCancel && <button className="btn sm ghost" onClick={onCancel}>Rehne do</button>}
        {onDelete && <button className="btn sm danger" onClick={onDelete}>Hatao</button>}
      </div>
    </div>
  );
}

function AccRow({ a, bal, main, onEdit }) {
  const v = shownBalance(a, bal);
  const g = groupOf(a);
  const pct = g === 'card' && a.limit ? v / a.limit : g === 'saved' && a.target ? v / a.target : null;
  const barCls = g === 'card' ? (pct > 0.7 ? 'bad' : pct > 0.4 ? 'warn' : 'good') : 'good';
  const due = g === 'card' && a.dueDay ? daysUntilDay(a.dueDay) : null;
  const sub = g === 'card'
    ? [a.limit ? 'Limit ' + inr(a.limit) : 'Credit card', a.dueDay ? 'due ' + a.dueDay + ' tareekh' : 'due date set nahi'].join(' · ')
    : ACC_TYPE[a.type].n + (main ? ' · main kharch account' : '') + (a.target ? ' · goal ' + inr(a.target) : '');
  return (
    <button className="acc" onClick={onEdit} aria-label={'Badlo: ' + a.n}>
      <div style={{ minWidth: 0 }}>
        <div className="t">{a.n}</div>
        <div className="s">{sub}</div>
        {pct != null && <div className={'mbar ' + barCls}><div style={{ width: Math.min(100, Math.max(0, pct * 100)) + '%' }}></div></div>}
      </div>
      <div style={{ textAlign: 'right' }}>
        <b className="num" style={g === 'card' && v > 0 ? { color: 'var(--bad)' } : v < 0 ? { color: 'var(--bad)' } : undefined}>{g === 'card' ? (v > 0 ? inr(v) : 'Clear') : inr(v)}</b>
        {g === 'card' && v > 0 && due != null && <small className={due <= 3 ? 'late' : ''}>{due === 0 ? 'aaj due' : due + ' din mein due'}</small>}
      </div>
    </button>
  );
}

export default function PaisaPanel() {
  const { data, bal, mode, apply, toast, acForm: form, setAcForm: setForm } = useApp();
  const accs = data.accounts;
  const T = moneyTotals(data, bal);
  const safe = safeToSpend(data, bal);
  const ls = loanSum(data.loans);
  const worth = T.liquid + T.saved - T.cardDue + ls.recv - ls.give;
  const [adding, setAdding] = useState(false);
  const st = data.settings;
  const main = mainAcc(data) || {};

  const save = () => {
    const n = form.n.trim();
    if (!n) return 'Naam likho, jaise ' + ACC_TYPE[form.type].ph.split(',')[0] + '.';
    const shown = form.bal === '' ? 0 : parseAmt(form.bal);
    if (!(shown >= 0)) return 'Balance sirf number mein.';
    const card = form.type === 'card';
    const extra = {
      limit: card ? parseAmt(form.limit) || 0 : 0,
      dueDay: card ? Math.min(31, parseAmt(form.dueDay) || 0) : 0,
      target: form.type === 'savings' ? parseAmt(form.target) || 0 : 0,
    };
    const liquid = ACC_TYPE[form.type].g === 'liquid';
    if (form.id) {
      const a = accs.find((x) => x.id === form.id);
      const item = { ...a, ...extra, type: form.type, n: n.slice(0, 30), opening: openingFor(a, shown, bal) };
      const prevMain = st.mainAcc || '';
      const nextMain = form.main && liquid ? item.id : prevMain === item.id ? '' : prevMain;
      apply({ type: 'putAccount', item });
      if (nextMain !== prevMain) apply({ type: 'setSettings', patch: { mainAcc: nextMain } });
      toast(item.n + ' update ho gaya.', () => {
        apply({ type: 'putAccount', item: a });
        apply({ type: 'setSettings', patch: { mainAcc: prevMain } });
      });
    } else {
      const item = { id: uid(), type: form.type, n: n.slice(0, 30), opening: card ? -shown : shown, since: TODAY, ...extra };
      apply({ type: 'putAccount', item });
      if (form.main && liquid) apply({ type: 'setSettings', patch: { mainAcc: item.id } });
      toast((mode === 'demo' ? 'Apna data shuru! ' : '') + item.n + ' add ho gaya. Ab entries mein "kahan se" chuno.');
      setAdding(false);
    }
    setForm(blank(form.type));
    return '';
  };

  const del = () => {
    const a = accs.find((x) => x.id === form.id);
    const used =
      Object.values(data.months).some((m) => m.some((i) => i.acc === a.id || i.to === a.id)) ||
      st.recurring.some((r) => r.acc === a.id || r.to === a.id) ||
      data.loans.some((l) => l.acc === a.id) ||
      st.incomeAcc === a.id;
    if (used) {
      toast(a.n + ' mein entries ya bills jude hain, isliye hata nahi sakte. Balance 0 kar do.');
      return;
    }
    apply({ type: 'delAccount', id: a.id });
    setForm(blank());
    toast(a.n + ' hata diya.', () => apply({ type: 'putAccount', item: a }));
  };

  const edit = (a) => {
    setAdding(false);
    setForm({ id: a.id, type: a.type, n: a.n, bal: String(Math.max(0, shownBalance(a, bal))), limit: a.limit ? String(a.limit) : '', dueDay: a.dueDay ? String(a.dueDay) : '', target: a.target ? String(a.target) : '', main: a.id === main.id });
  };

  const liquids = accs.filter((a) => groupOf(a) === 'liquid');

  return (
    <>
      <div className="panel-head"><h3>Paisa kahan hai</h3><p className="sub">{accs.length ? accs.length + ' accounts' : 'Accounts add karo'}</p></div>
      {mode === 'demo' && <div className="note">Example accounts. Apna pehla account add karte hi tumhara data shuru hoga.</div>}

      {accs.length > 0 && (
        <>
          <div className="info-rows total-card">
            <Row l="Kharch ke liye" sub={names(liquids)} v={inr(T.liquid)} />
            <Row op="+" l="Bachat (alag rakha)" sub={names(accs.filter((a) => groupOf(a) === 'saved'))} v={inr(T.saved)} />
            <Row op="=" l="Kul paisa" v={inr(T.liquid + T.saved)} cls="tot" />
            {(T.cardDue > 0 || ls.recv > 0 || ls.give > 0) && (
              <>
                {T.cardDue > 0 && <Row op="−" l="Card ka bill" v={inr(T.cardDue)} />}
                {ls.recv > 0 && <Row op="+" l="Udhaar aana hai" v={inr(ls.recv)} />}
                {ls.give > 0 && <Row op="−" l="Udhaar dena hai" v={inr(ls.give)} />}
                <Row op="=" l="Net worth" v={inr(worth)} cls="tot" />
              </>
            )}
          </div>
          <div className="safe">
            <InfoButton k="money" label="Abhi kharch layak" />
            <span>Abhi kharch layak</span>
            <b className="num" style={safe.amt < 0 ? { color: '#FFB4A6' } : undefined}>{inr(safe.amt)}</b>
            <div className="safe-rows">
              <div><span>Kharch ke liye paisa</span><em className="num">{inr(T.liquid)}</em></div>
              {T.cardDue > 0 && <div><span>− Card ka bill</span><em className="num">{inr(T.cardDue)}</em></div>}
              {safe.p.fixed > 0 && <div><span>− Is mahine ke baaki bills</span><em className="num">{inr(safe.p.fixed)}</em></div>}
              {safe.p.save > 0 && <div><span>− Is mahine ki baaki SIP</span><em className="num">{inr(safe.p.save)}</em></div>}
              {safe.giveBack > 0 && <div><span>− Udhaar lautana</span><em className="num">{inr(safe.giveBack)}</em></div>}
              {salaryPending(data) > 0 && <div><span>+ Salary abhi aani hai</span><em className="num">{inr(salaryPending(data))}</em></div>}
            </div>
            <small>Bachat wala paisa isme nahi. Salary tabhi judti hai jab tum batao.</small>
          </div>
          {st.income > 0 && <SalaryCard />}
        </>
      )}

      {GROUPS.map(([g, title]) => {
        const list = accs.filter((a) => groupOf(a) === g);
        if (!list.length) return null;
        return (
          <div key={g}>
            <div className="day-h"><span>{title}</span></div>
            <div className="acc-list">
              {list.map((a) => (form.id === a.id ? (
                <AccountForm key={a.id} form={form} setForm={setForm} onSave={save} onCancel={() => setForm(blank())} onDelete={del} />
              ) : (
                <AccRow key={a.id} a={a} bal={bal} main={a.id === main.id} onEdit={() => edit(a)} />
              )))}
            </div>
          </div>
        );
      })}

      {!accs.length && (
        <Empty title="Paisa kahan rakha hai?">Bank, UPI, cash, savings aur credit card add karo. Fir har kharche ke saath "kahan se gaya" chuno, aur yahan hamesha pata rahega kitna kahan hai.</Empty>
      )}

      {adding || !accs.length ? (
        <AccountForm form={form.id ? blank() : form} setForm={setForm} onSave={save} onCancel={accs.length ? () => setAdding(false) : null} />
      ) : (
        <button className="btn sm ghost" onClick={() => { setForm(blank()); setAdding(true); }}>+ Naya account</button>
      )}

    </>
  );
}

function SalaryCard() {
  const { data, bal, apply, toast } = useApp();
  const st = data.settings;
  const liquid = data.accounts.filter((a) => groupOf(a) === 'liquid');
  const state = salaryState(data);
  const [adding, setAdding] = useState(false);
  const [amt, setAmt] = useState(String(st.income || ''));
  const [acc, setAcc] = useState('');
  const to = liquid.some((a) => a.id === acc) ? acc : liquid.some((a) => a.id === st.incomeAcc) ? st.incomeAcc : (liquid[0] || {}).id || '';
  const mn = mName(CUR, { month: 'long' });

  const mark = (v) => {
    const prev = st.salary || {};
    const next = { ...prev };
    if (v) next[CUR] = v;
    else delete next[CUR];
    apply({ type: 'setSettings', patch: { salary: next } });
    setAdding(false);
    if (v) toast(v === 'in' ? 'Theek hai, salary balance mein hai. Kuch extra nahi joda.' : 'Salary "aani hai" maan ke hisaab mein judi.', () => apply({ type: 'setSettings', patch: { salary: prev } }));
  };
  const add = () => {
    const a = parseAmt(amt);
    if (!(a > 0) || !to) return;
    const item = { id: uid(), d: TODAY, a, c: 'inc', n: 'Salary', t: 'i', sal: true, acc: to };
    apply({ type: 'addTx', mk: CUR, item });
    setAdding(false);
    toast(inr(a) + ' salary ' + (liquid.find((x) => x.id === to) || {}).n + ' mein judi.', () => apply({ type: 'removeTx', mk: CUR, id: item.id }));
  };

  return (
    <div className={'salary-card ' + (state || 'ask')}>
      <div className="salary-h">
        <div>
          <span>{mn} ki salary</span>
          <b className="num">{inr(st.income)}</b>
        </div>
        <em>{state === 'in' ? '✓ Aa gayi' : state === 'pending' ? 'Aani hai' + (st.incomeDay ? ' · ' + st.incomeDay + ' tareekh' : '') : 'Aayi ya nahi?'}</em>
      </div>
      {!state && <p className="sub">Batao toh "abhi kharch layak" sahi banega. Tab tak salary nahi jodi.</p>}
      {adding ? (
        <div className="salary-add">
          <div className="field"><label htmlFor="sal_amt">Kitni aayi (₹)</label><NumField id="sal_amt" value={amt} onChange={setAmt} /></div>
          <AccountChips label="Kis account mein" accounts={data.accounts} bal={bal} value={to} onChange={setAcc} only={(a) => groupOf(a) === 'liquid'} />
          <div className="btnrow"><button className="btn sm" onClick={add}>Add karo</button><button className="btn sm ghost" onClick={() => setAdding(false)}>Rehne do</button></div>
        </div>
      ) : state === 'in' ? (
        (st.salary || {})[CUR] === 'in' && <button className="linkbtn" onClick={() => mark('')}>Galat mark hua? Badlo</button>
      ) : (
        <div className="btnrow">
          {!state && <button className="btn sm" onClick={() => mark('in')}>Haan, balance mein hai</button>}
          <button className={'btn sm' + (state ? '' : ' ghost')} onClick={() => setAdding(true)}>{state ? 'Aa gayi, add karo' : 'Haan, ab add karo'}</button>
          {state === 'pending' ? (
            <button className="btn sm ghost" onClick={() => mark('in')}>Balance mein pehle se hai</button>
          ) : (
            <button className="btn sm ghost" onClick={() => mark('pending')}>Abhi nahi aayi</button>
          )}
        </div>
      )}
      <details className="salary-set">
        <summary>Salary kahan aur kab aati hai</summary>
        <SalaryRow />
      </details>
    </div>
  );
}

function SalaryRow() {
  const { data, apply } = useApp();
  const st = data.settings;
  const opts = data.accounts.filter((a) => groupOf(a) === 'liquid');
  const set = (patch) => apply({ type: 'setSettings', patch });
  return (
    <div className="grid2">
      <div className="field">
        <label htmlFor="sal_a">Usually kis account mein</label>
        <select className="inp" id="sal_a" value={st.incomeAcc || ''} onChange={(e) => set({ incomeAcc: e.target.value })}>
          <option value="">Set nahi</option>
          {opts.map((a) => <option key={a.id} value={a.id}>{a.n}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="sal_d">Tareekh (1–31)</label>
        <NumField id="sal_d" day placeholder="jaise 1" value={st.incomeDay || ''} onChange={(v) => set({ incomeDay: parseAmt(v) || 0 })} />
      </div>
    </div>
  );
}
