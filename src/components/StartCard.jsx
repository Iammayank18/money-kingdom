import { useState } from 'react';
import { useApp } from '../AppContext.js';
import { parseAmt } from '../lib/format.js';
import NumField from './NumField.jsx';

const Step = ({ done, n, title, sub, children }) => (
  <li className={'step' + (done ? ' done' : '')}>
    <span className="step-n">{done ? '✓' : n}</span>
    <div>
      <b>{title}</b>
      {sub && <p className="sub">{sub}</p>}
      {children}
    </div>
  </li>
);

/** First-run checklist shown until a monthly income is set. */
export default function StartCard() {
  const { data, apply, setTab } = useApp();
  const st = data.settings;
  const [inc, setInc] = useState('');
  const [goal, setGoal] = useState('');
  const [err, setErr] = useState('');
  const save = () => {
    const i = parseAmt(inc);
    const g = parseAmt(goal) || 0;
    if (!(i > 0)) return setErr('Monthly salary daalo, sirf number.');
    if (g >= i) return setErr('Bachat goal salary se chhota hona chahiye.');
    apply({ type: 'setNumber', key: 'income', value: i });
    apply({ type: 'setNumber', key: 'goal', value: g });
  };
  return (
    <section className="hud card start">
      <span className="hud-l">Shuruaat</span>
      <b className="hud-empty">3 steps mein ready</b>
      <ol className="steps">
        <Step done={data.accounts.length > 0} n="1" title="Paisa kahan hai" sub="Bank, UPI, cash, credit card, jahan bhi paisa hai.">
          <button className="btn sm" onClick={() => setTab('paisa')}>{data.accounts.length ? 'Aur account add karo' : 'Accounts add karo'}</button>
        </Step>
        <Step done={false} n="2" title="Salary aur bachat goal" sub="Isse budget aur roz ka limit banta hai.">
          <div className="grid2">
            <div className="field"><label htmlFor="st_i">Monthly salary (₹)</label><NumField id="st_i" value={inc} onChange={(v) => { setInc(v); setErr(''); }} placeholder="jaise 40000" /></div>
            <div className="field"><label htmlFor="st_g">Har mahine bachat (₹)</label><NumField id="st_g" value={goal} onChange={(v) => { setGoal(v); setErr(''); }} placeholder="jaise 10000" /></div>
          </div>
          <div className="err" hidden={!err}>{err}</div>
          <button className="btn sm" onClick={save}>Save karo</button>
        </Step>
        <Step done={st.recurring.length > 0} n="3" title="Rent, EMI, bills" sub="Optional. Har mahine wale kharche ek baar daalo, baaki app sambhalega.">
          <button className="btn sm ghost" onClick={() => setTab('bills')}>Bills & EMI kholo</button>
        </Step>
      </ol>
    </section>
  );
}
