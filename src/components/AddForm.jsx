import { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext.js';
import { CAT, CATS, guessCat } from '../lib/categories.js';
import { TODAY } from '../lib/dates.js';
import { inr, parseAmt, uid } from '../lib/format.js';
import { stats } from '../lib/calc.js';
import { topCats } from '../lib/quick.js';
import NumField from './NumField.jsx';
import AccountChips from './AccountChips.jsx';
import { defaultAcc, groupOf } from '../lib/money.js';

const nonCard = (a) => groupOf(a) !== 'card';

/** Amount first. Category, account and date are guessed and only shown in full on request. */
export default function AddForm() {
  const { data, bal, mode, month, ui, apply, setMonth, toast, closeAdd } = useApp();
  const pre = (ui.sheet && ui.sheet.prefill) || {};
  const accounts = data.accounts;
  const [type, setType] = useState('e');
  const [cat, setCat] = useState(pre.c || 'food');
  const [catManual, setCatManual] = useState(!!pre.c);
  const [amt, setAmt] = useState(pre.a ? String(pre.a) : '');
  const [note, setNote] = useState(pre.n || '');
  const [date, setDate] = useState(TODAY);
  const [acc, setAcc] = useState(() => (accounts.some((a) => a.id === pre.acc) ? pre.acc : defaultAcc(data)));
  const [to, setTo] = useState('');
  const [isSal, setIsSal] = useState(false);
  const [full, setFull] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [err, setErr] = useState('');
  const amtRef = useRef(null);
  const isExp = type === 'e';
  const isX = type === 'x';
  const open = !!ui.sheet;

  useEffect(() => {
    if (open) amtRef.current?.focus();
  }, [open]);

  const accOk = (id, f) => accounts.some((a) => a.id === id && (!f || f(a)));
  const fromAcc = accOk(acc, isExp ? null : nonCard) ? acc : defaultAcc(data, type);
  const toAcc = accOk(to) && to !== fromAcc ? to : (accounts.find((a) => a.id !== fromAcc && groupOf(a) === 'card') || accounts.find((a) => a.id !== fromAcc) || {}).id || '';
  const canTransfer = accounts.length >= 2;
  const showAcc = mode !== 'demo' && accounts.length > 0;
  const details = full || isX;
  const accName = (accounts.find((a) => a.id === fromAcc) || {}).n;
  const quickCats = [...new Set([cat, ...topCats(data)])].slice(0, 5);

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
    const hTxt = Math.round(before * 100) !== Math.round(after * 100) && !wasDemo && stats(data, mk).hasData && data.settings.income > 0 ? ' · Health ' + Math.round(before * 100) + ' → ' + Math.round(after * 100) : '';
    toast((wasDemo ? 'Apna data shuru! ' : '') + inr(a) + ' ' + label + ' add hua' + hTxt, () => apply({ type: 'removeTx', mk, id: item.id }));
    setAmt('');
    setNote('');
    setCatManual(false);
    setIsSal(false);
    setFull(false);
    setDate(TODAY);
    closeAdd();
    amtRef.current?.focus();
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
      <div className="field">
        <label htmlFor="note">Kya tha?</label>
        <input className="inp" id="note" placeholder={isExp ? 'Swiggy, chai, Uber…' : isX ? 'Card bill, SIP…' : 'Freelance, bonus, cashback…'} maxLength={60} value={note} onChange={(e) => onNote(e.target.value)} />
      </div>
      {isExp && (
        <div className="cats" role="group" aria-label="Category">
          {(details ? CATS.map((c) => c.id) : quickCats).map((id) => (
            <button key={id} type="button" className="cat" style={{ '--cc': CAT[id].c }} aria-pressed={cat === id} onClick={() => { setCat(id); setCatManual(true); }}>
              <i></i>{CAT[id].n}
            </button>
          ))}
        </div>
      )}
      {!details && (
        <div className="summary">
          {showAcc && <button type="button" className="chip" onClick={() => setFull(true)}>Se: {accName} ▾</button>}
          <button type="button" className="chip" onClick={() => setFull(true)}>{date === TODAY ? 'Aaj' : date} ▾</button>
          {isExp && <button type="button" className="chip" onClick={() => setFull(true)}>Aur categories</button>}
        </div>
      )}
      {details && showAcc && (
        <>
          <AccountChips label={isExp ? 'Kahan se gaya' : isX ? 'Kahan se' : 'Kahan aaya'} accounts={accounts} bal={bal} value={fromAcc} onChange={setAcc} only={isExp ? (a) => showSaved || groupOf(a) !== 'saved' || a.id === fromAcc : nonCard} />
          {isExp && !showSaved && accounts.some((a) => groupOf(a) === 'saved') && <button type="button" className="linkbtn" onClick={() => setShowSaved(true)}>Savings se nikala?</button>}
          {isX && <AccountChips label="Kahan gaya (card bill, savings…)" accounts={accounts} bal={bal} value={toAcc} onChange={setTo} only={(a) => a.id !== fromAcc} />}
        </>
      )}
      {type === 'i' && (
        <button type="button" className="chip salchip" aria-pressed={isSal} onClick={() => setIsSal(!isSal)}>
          {isSal ? '✓ ' : ''}Yeh meri monthly salary hai
        </button>
      )}
      {isX && <p className="sub">Card ka bill bharna ya savings mein daalna kharcha nahi hai, bas paisa ek jagah se dusri jagah gaya.</p>}
      {details && (
        <div className="field">
          <label htmlFor="date">Date</label>
          <input className="inp" id="date" type="date" max={TODAY} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      )}
      <div className="err" hidden={!err}>{err}</div>
      <button className="btn go" type="submit">Add karo</button>
    </form>
  );
}
