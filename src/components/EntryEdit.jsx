import { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext.js';
import { CATS } from '../lib/categories.js';
import { TODAY } from '../lib/dates.js';
import { inr, parseAmt } from '../lib/format.js';
import { groupOf } from '../lib/money.js';
import NumField from './NumField.jsx';
import AccountChips from './AccountChips.jsx';

/** Edit one entry in place: amount, note, category, date and the account(s) it moved. */
export default function EntryEdit({ item, onClose }) {
  const { data, bal, apply, toast } = useApp();
  const [f, setF] = useState({ a: String(item.a), n: item.n || '', c: item.c, d: item.d, acc: item.acc || '', to: item.to || '' });
  const [err, setErr] = useState('');
  const box = useRef(null);
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, []);
  const set = (k) => (v) => {
    setF((x) => ({ ...x, [k]: v }));
    setErr('');
  };
  const isExp = item.t === 'e';
  const isX = item.t === 'x';
  const nonCard = (a) => groupOf(a) !== 'card';
  const mk = item.d.slice(0, 7);

  const save = () => {
    const a = parseAmt(f.a);
    if (!(a > 0) || a > 1e8) return setErr('Amount daalo, sirf number.');
    if (isX && (!f.acc || !f.to || f.acc === f.to)) return setErr('Transfer ke liye alag-alag do account chuno.');
    const d = !f.d || f.d > TODAY ? TODAY : f.d;
    const next = { ...item, a, d, n: f.n.trim().slice(0, 60), c: isExp ? f.c : item.c };
    if (data.accounts.length) next.acc = f.acc;
    if (isX) next.to = f.to;
    apply({ type: 'updateTx', from: mk, item: next });
    toast('Entry update ho gayi: ' + inr(a), () => apply({ type: 'updateTx', from: next.d.slice(0, 7), item }));
    onClose();
  };
  const remove = () => {
    apply({ type: 'removeTx', mk, id: item.id });
    toast('Entry hata di: ' + inr(item.a), () => apply({ type: 'addTx', mk, item }));
    onClose();
  };

  return (
    <div className="tx-edit" ref={box}>
      <div className="grid2">
        <div className="field"><label htmlFor="ee_a">Amount (₹)</label><NumField id="ee_a" value={f.a} onChange={set('a')} /></div>
        <div className="field"><label htmlFor="ee_d">Date</label><input className="inp" id="ee_d" type="date" max={TODAY} value={f.d} onChange={(e) => set('d')(e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="ee_n">Kya tha?</label><input className="inp" id="ee_n" maxLength={60} value={f.n} onChange={(e) => set('n')(e.target.value)} /></div>
      {isExp && (
        <div className="cats" role="group" aria-label="Category">
          {CATS.map((c) => (
            <button key={c.id} type="button" className="cat" style={{ '--cc': c.c }} aria-pressed={f.c === c.id} onClick={() => set('c')(c.id)}><i></i>{c.n}</button>
          ))}
        </div>
      )}
      {data.accounts.length > 0 && (
        <>
          <AccountChips label={isExp ? 'Kahan se gaya' : isX ? 'Kahan se' : 'Kahan aaya'} accounts={data.accounts} bal={bal} value={f.acc} onChange={set('acc')} only={isExp ? null : nonCard} />
          {isX && <AccountChips label="Kahan gaya" accounts={data.accounts} bal={bal} value={f.to} onChange={set('to')} only={(a) => a.id !== f.acc} />}
        </>
      )}
      <div className="err" hidden={!err}>{err}</div>
      <div className="btnrow">
        <button className="btn sm" onClick={save}>Save karo</button>
        <button className="btn sm ghost" onClick={onClose}>Rehne do</button>
        <button className="btn sm danger" onClick={remove}>Hatao</button>
      </div>
    </div>
  );
}
