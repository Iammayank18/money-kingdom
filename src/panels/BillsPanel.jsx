import { useState } from 'react';
import { useApp } from '../AppContext.js';
import { CAT, CATS } from '../lib/categories.js';
import { CUR, NOW, TODAY, addMonth, daysUntilDay, dim, mName, monthDiff } from '../lib/dates.js';
import { inr, parseAmt, uid } from '../lib/format.js';
import { blankRecForm } from '../lib/forms.js';
import { REC_KIND, REC_KINDS, emisLeft, isSave, kindOf, recActive } from '../lib/recurring.js';
import { defaultAcc, groupOf, shownBalance } from '../lib/money.js';
import NumField from '../components/NumField.jsx';
import AccountChips from '../components/AccountChips.jsx';
import Empty from './Empty.jsx';

function RecForm({ onDone }) {
  const { data, bal, apply, toast, recForm: f, setRecForm: setF } = useApp();
  const [err, setErr] = useState(null);
  const accs = data.accounts;
  const k = REC_KIND[f.kind];
  const save = f.kind === 'save';
  const set = (key) => (v) => {
    setF((x) => ({ ...x, [key]: v }));
    setErr(null);
  };
  const pickKind = (id) => setF((x) => ({ ...x, kind: id, c: REC_KIND[id].c }));
  const acc = accs.some((a) => a.id === f.acc) ? f.acc : defaultAcc(data);
  const savings = accs.filter((a) => groupOf(a) === 'saved');
  const to = savings.some((a) => a.id === f.to) ? f.to : (savings[0] || {}).id || '';

  const submit = () => {
    const n = f.n.trim() || k.n;
    const a = parseAmt(f.a);
    const day = parseInt(f.d, 10);
    const months = f.kind === 'emi' ? parseAmt(f.months) : 0;
    const bad = !(a > 0)
      ? ['rA', 'Amount daalo, sirf number, jaise 999.']
      : !(day >= 1 && day <= 31)
        ? ['rD', 'Tareekh 1 se 31 ke beech honi chahiye.']
        : f.kind === 'emi' && !(months >= 1)
          ? ['rM', 'Kitni EMI baaki hain? Is mahine wali mila ke likho.']
          : save && !to
            ? ['rA', 'Pehle Paisa tab mein ek Savings account add karo.']
            : null;
    if (bad) {
      setErr(bad[1]);
      document.getElementById(bad[0])?.focus();
      return;
    }
    const prev = data.settings.recurring.find((r) => r.id === f.id);
    const item = { id: f.id || uid(), n: n.slice(0, 40), a, c: save ? 'other' : f.c, day, kind: f.kind };
    if (acc) item.acc = acc;
    if (save) item.to = to;
    if (months) {
      const start = prev && prev.months > 0 && prev.start < CUR ? prev.start : CUR;
      item.start = start;
      item.months = monthDiff(start, CUR) + months;
    }
    apply({ type: 'putRecurring', item });
    setF(blankRecForm());
    const msg = prev ? n + ' update ho gaya.' : n + ' (' + inr(a) + ') har mahine ' + day + ' tareekh ko judega' + (months ? ', ' + months + ' mahine tak.' : '.');
    toast(msg, prev ? () => apply({ type: 'putRecurring', item: prev }) : () => apply({ type: 'delRecurring', id: item.id }));
    onDone && onDone();
  };

  return (
    <div className="rec-form">
      <div className="filters" role="group" aria-label="Kya hai">
        {REC_KINDS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={f.kind === x.id} onClick={() => pickKind(x.id)}>{x.n}</button>)}
      </div>
      <div className="grid2">
        <div className="field"><label htmlFor="rN">Naam</label><input className="inp" id="rN" placeholder={k.ph} maxLength={40} value={f.n} onChange={(e) => set('n')(e.target.value)} /></div>
        <div className="field"><label htmlFor="rA">Har mahine (₹)</label><NumField id="rA" placeholder="jaise 999" value={f.a} onChange={set('a')} /></div>
        <div className="field"><label htmlFor="rD">Kis tareekh ko</label><NumField id="rD" day placeholder="1–31" value={f.d} onChange={set('d')} /></div>
        {f.kind === 'emi' ? (
          <div className="field"><label htmlFor="rM">Kitni EMI baaki (is mahine ki mila ke)</label><NumField id="rM" placeholder="jaise 8" value={f.months} onChange={set('months')} /></div>
        ) : !save ? (
          <div className="field">
            <label htmlFor="rC">Category</label>
            <select className="inp" id="rC" value={f.c} onChange={(e) => set('c')(e.target.value)}>
              {CATS.map((c) => <option key={c.id} value={c.id}>{c.n}</option>)}
            </select>
          </div>
        ) : null}
      </div>
      <AccountChips label={save ? 'Kahan se katta hai' : 'Kahan se bharte ho'} accounts={accs} bal={bal} value={acc} onChange={set('acc')} only={save ? (a) => groupOf(a) === 'liquid' : null} />
      {save && <AccountChips label="Kahan jaata hai" accounts={accs} bal={bal} value={to} onChange={set('to')} only={(a) => groupOf(a) === 'saved'} />}
      <div className="err" hidden={!err}>{err}</div>
      <div className="btnrow">
        <button className="btn sm" onClick={submit}>{f.id ? 'Update karo' : 'Har mahine wala add karo'}</button>
        {f.id && <button className="btn sm ghost" onClick={() => { setF(blankRecForm()); onDone && onDone(); }}>Rehne do</button>}
      </div>
    </div>
  );
}

function PayCard({ a, onClose }) {
  const { data, bal, apply, toast } = useApp();
  const due = shownBalance(a, bal);
  const [amt, setAmt] = useState(String(due));
  const [from, setFrom] = useState(defaultAcc(data, 'x'));
  const pay = () => {
    const v = parseAmt(amt);
    if (!(v > 0) || !from) return;
    const item = { id: uid(), d: TODAY, a: v, c: 'other', n: a.n + ' bill', t: 'x', acc: from, to: a.id };
    apply({ type: 'addTx', mk: CUR, item });
    toast(inr(v) + ' ' + a.n + ' ka bill bhara. Kharche mein nahi gina, woh pehle hi gin chuke.', () => apply({ type: 'removeTx', mk: CUR, id: item.id }));
    onClose();
  };
  return (
    <div className="pay">
      <div className="field"><label htmlFor={'pay_' + a.id}>Kitna bhara (₹)</label><NumField id={'pay_' + a.id} value={amt} onChange={setAmt} /></div>
      <AccountChips label="Kahan se bhara" accounts={data.accounts} bal={bal} value={from} onChange={setFrom} only={(x) => groupOf(x) === 'liquid'} />
      <div className="btnrow"><button className="btn sm" onClick={pay}>Bill bhara</button><button className="btn sm ghost" onClick={onClose}>Rehne do</button></div>
    </div>
  );
}

function status(r) {
  const D = dim(CUR);
  const d = Math.min(r.day, D);
  const day = NOW.getDate();
  if (!recActive(r, CUR)) return r.months && CUR >= r.start ? { t: 'Khatam', cls: 'down' } : { t: 'Shuru nahi hua', cls: 'flat' };
  if (d <= day) return { t: isSave(r) ? 'Daal diya' : 'Kat gaya', cls: 'down' };
  return { t: d - day === 1 ? 'Kal' : d - day + ' din mein', cls: d - day <= 3 ? 'warn' : 'flat' };
}

export default function BillsPanel() {
  const { data, bal, mode, apply, toast, recForm, setRecForm } = useApp();
  const st = data.settings;
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState(null);
  const accName = (id) => (data.accounts.find((a) => a.id === id) || {}).n;
  const recs = st.recurring.slice().sort((a, b) => a.day - b.day);
  const active = recs.filter((r) => recActive(r, CUR));
  const fixed = active.filter((r) => !isSave(r)).reduce((s, r) => s + r.a, 0);
  const saving = active.filter(isSave).reduce((s, r) => s + r.a, 0);
  const left = active.filter((r) => Math.min(r.day, dim(CUR)) > NOW.getDate());
  const cards = data.accounts.filter((a) => groupOf(a) === 'card' && shownBalance(a, bal) > 0);

  const edit = (r) => {
    setAdding(false);
    setRecForm({ id: r.id, kind: kindOf(r), n: r.n, a: String(r.a), c: r.c, d: String(r.day), acc: r.acc || '', to: r.to || '', months: r.months ? String(Math.max(1, emisLeft(r, CUR) || r.months)) : '' });
  };
  const del = (r) => {
    if (mode === 'demo') {
      toast('Example data hai. Apna data shuru karke badlo.');
      return;
    }
    apply({ type: 'delRecurring', id: r.id });
    if (recForm.id === r.id) setRecForm(blankRecForm());
    toast(r.n + ' hata diya.', () => apply({ type: 'putRecurring', item: r }));
  };

  const groups = [
    ['Rent, bills, EMI', recs.filter((r) => !isSave(r))],
    ['Saving / SIP', recs.filter(isSave)],
  ];

  return (
    <>
      <div className="panel-head"><h3>Bills & EMI</h3><p className="sub">Har mahine apni tareekh pe khud judte hain</p></div>
      <div className="kpis">
        <div className="st"><span>Har mahine fixed</span><b className="num">{inr(fixed)}</b><small>{saving ? '+ ' + inr(saving) + ' saving' : active.length + ' items'}</small></div>
        <div className="st"><span>Is mahine baaki</span><b className="num">{inr(left.reduce((s, r) => s + r.a, 0))}</b><small>{left.length ? left.length + ' items, ' + mName(CUR, { month: 'short' }) + ' end tak' : 'sab ho gaya'}</small></div>
      </div>

      {cards.map((a) => {
        const v = shownBalance(a, bal);
        const due = a.dueDay ? daysUntilDay(a.dueDay) : null;
        return (
          <div className="rec-row cardbill" key={a.id}>
            <div style={{ minWidth: 0 }}>
              <b>{a.n} ka bill</b>
              <div className="s">{due == null ? 'Due date Paisa tab mein set karo' : due === 0 ? 'Aaj due hai' : due + ' din mein due (' + a.dueDay + ' tareekh)'}</div>
            </div>
            <b className="num" style={{ color: 'var(--bad)' }}>{inr(v)}</b>
            {paying === a.id ? null : <button className="btn sm" onClick={() => setPaying(a.id)}>Bhara</button>}
            {paying === a.id && <PayCard a={a} onClose={() => setPaying(null)} />}
          </div>
        );
      })}

      {!recs.length && <Empty title="Abhi koi fixed kharcha nahi">Rent, EMI, WiFi, Netflix, SIP: jo har mahine katta hai, ek baar daal do. Fir yeh khud judega aur agle mahine ke hisaab mein aayega.</Empty>}

      {groups.map(([title, list]) => list.length > 0 && (
        <div key={title}>
          <div className="day-h"><span>{title}</span><span className="num">{inr(list.filter((r) => recActive(r, CUR)).reduce((s, r) => s + r.a, 0))}/mahina</span></div>
          <div className="rec">
            {list.map((r) => {
              if (recForm.id === r.id) return <RecForm key={r.id} />;
              const s = status(r);
              const n = emisLeft(r, CUR);
              const c = CAT[r.c] || CAT.other;
              const bits = [REC_KIND[kindOf(r)].n, r.day + ' tareekh'];
              if (accName(r.acc)) bits.push(accName(r.acc) + (isSave(r) && accName(r.to) ? ' → ' + accName(r.to) : ''));
              if (n != null && n > 0) bits.push(n === 1 ? 'aakhri EMI' : n + ' EMI baaki (' + mName(addMonth(r.start, r.months - 1), { month: 'short', year: 'numeric' }) + ' tak)');
              return (
                <div className="rec-row" key={r.id} style={{ '--cc': isSave(r) ? 'var(--good)' : c.c }}>
                  <button className="rec-main" onClick={() => edit(r)} aria-label={'Badlo: ' + r.n}>
                    <b>{r.n}</b>
                    <div className="s">{bits.join(' · ')}</div>
                  </button>
                  <div style={{ textAlign: 'right' }}>
                    <b className="num">{inr(r.a)}</b>
                    <span className={'delta ' + s.cls}>{s.t}</span>
                  </div>
                  <button className="del btn sm danger" style={{ padding: '4px 9px' }} aria-label={'Hatao ' + r.n} onClick={() => del(r)}>×</button>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {adding && !recForm.id ? (
        <RecForm onDone={() => setAdding(false)} />
      ) : (
        !recForm.id && <button className="btn sm ghost" onClick={() => setAdding(true)}>+ Rent / Bill / EMI / SIP add karo</button>
      )}
      {!data.accounts.length && recs.length > 0 && <p className="sub">Paisa tab mein accounts add karoge toh har bill kis account se katta hai, woh bhi dikhega.</p>}
    </>
  );
}
