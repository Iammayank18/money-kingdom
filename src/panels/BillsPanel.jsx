import { useState } from 'react';
import { useApp } from '../AppContext.js';
import { CATS } from '../lib/categories.js';
import { CUR, NOW, TODAY, addMonth, daysUntilDay, dim, mName, monthDiff } from '../lib/dates.js';
import { inr, parseAmt, uid } from '../lib/format.js';
import { blankRecForm } from '../lib/forms.js';
import { REC_KIND, REC_KINDS, emisLeft, isSave, kindOf, recActive } from '../lib/recurring.js';
import { defaultAcc, groupOf, shownBalance } from '../lib/money.js';
import NumField from '../components/NumField.jsx';
import AccountChips from '../components/AccountChips.jsx';
import Empty from './Empty.jsx';

function RecForm({ onDone, onDelete }) {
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
        {f.id && onDelete && <button className="btn sm danger" style={{ marginLeft: 'auto' }} onClick={onDelete}>Hatao</button>}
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

const SHORT = (k) => mName(k, { month: 'short' });
const KIND_ICON = { rent: '🏠', bill: '🧾', emi: '🏷️', sub: '🔁', save: '🐖' };

function BillRow({ r, when, accName, onEdit }) {
  const day = NOW.getDate();
  const d = Math.min(r.day, dim(when));
  const kind = kindOf(r);
  const save = isSave(r);
  const left = emisLeft(r, CUR);
  const done = when === CUR && d <= day;
  const off = !recActive(r, CUR);
  const diff = when === CUR ? d - day : null;
  const status = off
    ? { t: r.months && CUR >= r.start ? 'EMI khatam' : 'Shuru nahi hua', cls: 'muted' }
    : done
      ? { t: save ? '✓ Daal diya' : '✓ Kat gaya', cls: 'ok' }
      : diff === 0
        ? { t: 'Aaj', cls: 'soon' }
        : diff === 1
          ? { t: 'Kal', cls: 'soon' }
          : { t: diff + ' din mein', cls: diff <= 3 ? 'soon' : 'muted' };
  const from = accName(r.acc);
  const sub = [REC_KIND[kind].n, save && accName(r.to) ? (from ? from + ' → ' : '') + accName(r.to) : from ? from + ' se' : ''].filter(Boolean).join(' · ');
  const paidN = r.months > 0 && !off ? r.months - left + (done ? 1 : 0) : null;
  return (
    <button className={'bill' + (done ? ' done' : '') + (off ? ' off' : '')} onClick={onEdit} aria-label={'Badlo: ' + r.n}>
      <span className="bill-date"><b className="num">{d}</b><small>{SHORT(when)}</small></span>
      <span className="bill-mid">
        <span className="bill-n"><i aria-hidden="true">{KIND_ICON[kind]}</i>{r.n}</span>
        <span className="bill-s">{sub}</span>
        {paidN != null && (
          <span className="bill-emi">
            <span className="mbar"><span style={{ width: (paidN / r.months) * 100 + '%' }}></span></span>
            <small className="num">{paidN}/{r.months} EMI · {r.months - paidN ? r.months - paidN + ' baaki' : 'poori'}</small>
          </span>
        )}
      </span>
      <span className="bill-r">
        <b className="num">{inr(r.a)}</b>
        <small className={'bill-st ' + status.cls}>{status.t}</small>
      </span>
    </button>
  );
}

export default function BillsPanel() {
  const { data, bal, mode, apply, toast, recForm, setRecForm } = useApp();
  const st = data.settings;
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState(null);
  const accName = (id) => (data.accounts.find((a) => a.id === id) || {}).n;
  const day = NOW.getDate();
  const D = dim(CUR);
  const nxt = addMonth(CUR, 1);
  const recs = st.recurring.slice().sort((a, b) => a.day - b.day);
  const active = recs.filter((r) => recActive(r, CUR));
  const sum = (arr) => arr.reduce((s, r) => s + r.a, 0);
  const upcoming = active.filter((r) => Math.min(r.day, D) > day);
  const done = active.filter((r) => Math.min(r.day, D) <= day);
  const off = recs.filter((r) => !recActive(r, CUR));
  const fixed = sum(active.filter((r) => !isSave(r)));
  const saving = sum(active.filter(isSave));
  const total = fixed + saving;
  const paid = sum(done);
  const nextList = upcoming.length ? upcoming : recs.filter((r) => recActive(r, nxt));
  const next = nextList[0];
  const nextWhen = upcoming.length ? CUR : nxt;
  const nextIn = next ? (upcoming.length ? Math.min(next.day, D) - day : D - day + Math.min(next.day, dim(nxt))) : null;
  const share = st.income > 0 ? Math.round((fixed / st.income) * 100) : null;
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
    setRecForm(blankRecForm());
    toast(r.n + ' hata diya.', () => apply({ type: 'putRecurring', item: r }));
  };
  const rows = (list, when) =>
    list.map((r) =>
      recForm.id === r.id ? (
        <RecForm key={r.id} onDelete={() => del(r)} />
      ) : (
        <BillRow key={r.id} r={r} when={when} accName={accName} onEdit={() => edit(r)} />
      ),
    );

  return (
    <>
      <div className="panel-head"><h3>Bills & EMI</h3><p className="sub">Har mahine apni tareekh pe khud judte hain</p></div>

      {recs.length > 0 && (
        <div className="bill-sum">
          <div className="bill-sum-top">
            <div>
              <span>Har mahine fixed</span>
              <b className="num">{inr(fixed)}</b>
              {saving > 0 && <small className="num">+ {inr(saving)} saving / SIP</small>}
            </div>
            {share != null && <div className="share"><b className="num">{share}%</b><small>salary ka</small></div>}
          </div>
          <div className="bill-prog"><span style={{ width: total ? (paid / total) * 100 + '%' : 0 }}></span></div>
          <div className="bill-sum-row num">
            <span><i className="dot ok"></i>{inr(paid)} ho gaya</span>
            <span><i className="dot"></i>{upcoming.length ? inr(total - paid) + ' baaki, ' + upcoming.length + ' items' : SHORT(CUR) + ' ka sab ho gaya'}</span>
          </div>
          {next && (
            <div className="bill-next">
              Agla: <b>{next.n}</b> <span className="num">{inr(next.a)}</span> · {Math.min(next.day, dim(nextWhen))} {SHORT(nextWhen)}
              <em>{nextIn === 0 ? 'aaj' : nextIn === 1 ? 'kal' : nextIn + ' din mein'}</em>
            </div>
          )}
        </div>
      )}

      {cards.map((a) => {
        const v = shownBalance(a, bal);
        const due = a.dueDay ? daysUntilDay(a.dueDay) : null;
        return (
          <div className="cardbill" key={a.id}>
            <div className="cardbill-top">
              <span className="bill-date red"><b className="num">{a.dueDay || '—'}</b><small>due</small></span>
              <div style={{ minWidth: 0 }}>
                <b>{a.n} ka bill</b>
                <div className="bill-s">{due == null ? 'Due date Paisa tab mein set karo' : due === 0 ? 'Aaj due hai' : due + ' din mein bharna hai'}</div>
              </div>
              <b className="num amt">{inr(v)}</b>
              {paying !== a.id && <button className="btn sm" onClick={() => setPaying(a.id)}>Bhara</button>}
            </div>
            {paying === a.id && <PayCard a={a} onClose={() => setPaying(null)} />}
          </div>
        );
      })}

      {!recs.length && <Empty title="Abhi koi fixed kharcha nahi">Rent, EMI, WiFi, Netflix, SIP: jo har mahine katta hai, ek baar daal do. Fir yeh khud judega aur agle mahine ke hisaab mein aayega.</Empty>}

      {upcoming.length > 0 && (
        <section className="bill-grp">
          <div className="day-h"><span>Aane wale</span><span className="num">{inr(sum(upcoming))}</span></div>
          <div className="bills">{rows(upcoming, CUR)}</div>
        </section>
      )}
      {done.length > 0 && (
        <section className="bill-grp">
          <div className="day-h"><span>{SHORT(CUR)} mein ho gaye</span><span className="num">{inr(paid)}</span></div>
          <div className="bills">{rows(done, CUR)}</div>
        </section>
      )}
      {off.length > 0 && (
        <section className="bill-grp">
          <div className="day-h"><span>Khatam / band</span></div>
          <div className="bills">{rows(off, CUR)}</div>
        </section>
      )}

      {adding && !recForm.id ? (
        <RecForm onDone={() => setAdding(false)} />
      ) : (
        !recForm.id && <button className="bill-add" onClick={() => setAdding(true)}><span>+</span>Naya fixed kharcha<small>Rent, bill, EMI, subscription ya SIP</small></button>
      )}
      {recs.length > 0 && <p className="sub">Kisi bhi item pe tap karo, badal sakte ho ya hata sakte ho.</p>}
      {!data.accounts.length && recs.length > 0 && <p className="sub">Paisa tab mein accounts add karoge toh har bill kis account se katta hai, woh bhi dikhega.</p>}
    </>
  );
}
