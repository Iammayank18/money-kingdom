import { useRef, useState } from 'react';
import { useApp } from '../AppContext.js';
import { CAT, CATS, guessCat } from '../lib/categories.js';
import { TODAY } from '../lib/dates.js';
import { inr, parseAmt, uid } from '../lib/format.js';
import { stats } from '../lib/calc.js';
import NumField from './NumField.jsx';
import AccountChips from './AccountChips.jsx';
import { defaultAcc, groupOf } from '../lib/money.js';

export default function AddForm() {
  const { data, bal, mode, month, apply, setMonth, toast, onFormSubmitted } = useApp();
  const [type, setType] = useState('e');
  const [cat, setCat] = useState('food');
  const [catManual, setCatManual] = useState(false);
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(TODAY);
  const [err, setErr] = useState('');
  const [acc, setAcc] = useState(() => defaultAcc(data));
  const [to, setTo] = useState('');
  const [isSal, setIsSal] = useState(false);
  const amtRef = useRef(null);
  const isExp = type === 'e';
  const isX = type === 'x';
  const accounts = data.accounts;
  const nonCard = (a) => groupOf(a) !== 'card';
  const accOk = (id, f) => accounts.some((a) => a.id === id && (!f || f(a)));
  const fromAcc = accOk(acc, isExp ? null : nonCard) ? acc : defaultAcc(data, type);
  const toAcc = accOk(to) && to !== fromAcc ? to : (accounts.find((a) => a.id !== fromAcc && groupOf(a) === 'card') || accounts.find((a) => a.id !== fromAcc) || {}).id || '';
  const canTransfer = accounts.length >= 2;

  const onNote = (v) => {
    setNote(v);
    if (catManual || !isExp) return;
    const g = guessCat(v);
    if (g && g !== cat) setCat(g);
  };

  const submit = (e) => {
    e.preventDefault();
    const a = parseAmt(amt);
    if (!(a > 0) || a > 1e8) {
      setErr('Amount daalo, sirf number, jaise 450.');
      amtRef.current.focus();
      return;
    }
    if (isX && (!fromAcc || !toAcc)) {
      setErr('Transfer ke liye dono account chuno.');
      return;
    }
    setErr('');
    let d = date || TODAY;
    if (d > TODAY) d = TODAY;
    const wasDemo = mode === 'demo';
    const mk = d.slice(0, 7);
    const before = stats(data, month).health;
    const item = { id: uid(), d, a, c: isExp ? cat : isX ? 'other' : 'inc', n: note.trim().slice(0, 60), t: type };
    if (fromAcc && !wasDemo) item.acc = fromAcc;
    if (isX) item.to = toAcc;
    if (type === 'i' && isSal) {
      item.sal = true;
      if (!item.n) item.n = 'Salary';
    }
    const next = apply({ type: 'addTx', mk, item });
    setMonth(mk);
    const after = stats(next.data, mk).health;
    const name = (id) => (accounts.find((x) => x.id === id) || {}).n;
    const label = isX ? 'transfer: ' + name(fromAcc) + ' → ' + name(toAcc) + ' (kharche mein nahi gina)' : isExp ? CAT[item.c].n + ' mein' : 'income mein';
    const hTxt = Math.round(before * 100) !== Math.round(after * 100) && !wasDemo ? ' · Health ' + Math.round(before * 100) + ' → ' + Math.round(after * 100) : '';
    if (fromAcc && !wasDemo && fromAcc !== data.settings.lastAcc && !isX) apply({ type: 'setSettings', patch: { lastAcc: fromAcc } });
    toast((wasDemo ? 'Apna data shuru! ' : '') + inr(a) + ' ' + label + ' add hua' + hTxt, () => apply({ type: 'removeTx', mk, id: item.id }));
    setAmt('');
    setNote('');
    setCatManual(false);
    setIsSal(false);
    amtRef.current.focus();
    onFormSubmitted();
  };

  return (
    <form className="add" id="addForm" autoComplete="off" onSubmit={submit}>
      <div className="add-top">
        <h2>{isExp ? 'Naya kharcha' : isX ? 'Transfer' : 'Nayi income'}</h2>
        <div className="seg" role="group" aria-label="Entry type">
          <button type="button" aria-pressed={isExp} onClick={() => setType('e')}>Kharcha</button>
          <button type="button" aria-pressed={type === 'i'} onClick={() => setType('i')}>Income</button>
          {canTransfer && <button type="button" aria-pressed={isX} onClick={() => setType('x')}>Transfer</button>}
        </div>
      </div>
      <div className="amount">
        <span>₹</span>
        <NumField id="amt" ref={amtRef} className="" value={amt} onChange={setAmt} placeholder="0" aria-label="Amount (sirf number)" />
      </div>
      <div className="cats" role="group" aria-label="Category" hidden={!isExp}>
        {CATS.map((c) => (
          <button key={c.id} type="button" className="cat" style={{ '--cc': c.c }} aria-pressed={cat === c.id} onClick={() => { setCat(c.id); setCatManual(true); }}>
            <i></i>{c.n}
          </button>
        ))}
      </div>
      {mode !== 'demo' && (
        <>
          <AccountChips label={isExp ? 'Kahan se gaya' : isX ? 'Kahan se' : 'Kahan aaya'} accounts={accounts} bal={bal} value={fromAcc} onChange={setAcc} only={isExp ? null : nonCard} />
          {isX && <AccountChips label="Kahan gaya (card bill, savings…)" accounts={accounts} bal={bal} value={toAcc} onChange={setTo} only={(a) => a.id !== fromAcc} />}
        </>
      )}
      {type === 'i' && (
        <button type="button" className="chip salchip" aria-pressed={isSal} onClick={() => setIsSal(!isSal)}>
          {isSal ? '✓ ' : ''}Yeh meri monthly salary hai
        </button>
      )}
      {isX && <p className="sub">Card ka bill bharna ya savings mein daalna kharcha nahi hai, bas paisa ek jagah se dusri jagah gaya.</p>}
      <div className="row2">
        <div className="field">
          <label htmlFor="note">Kya tha?</label>
          <input className="inp" id="note" placeholder={isExp ? 'Swiggy, chai, Uber…' : isX ? 'Card bill, SIP…' : 'Freelance, bonus, cashback…'} maxLength={60} value={note} onChange={(e) => onNote(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input className="inp" id="date" type="date" max={TODAY} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div className="err" hidden={!err}>{err}</div>
      <button className="btn go" type="submit">Add karo</button>
    </form>
  );
}
