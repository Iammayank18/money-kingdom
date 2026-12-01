import { useEffect, useState } from 'react';
import { useApp } from '../AppContext.js';
import { CATS } from '../lib/categories.js';
import { CUR } from '../lib/dates.js';
import { inr, parseAmt } from '../lib/format.js';
import { stats } from '../lib/calc.js';
import { backupText, downloadCsv, parseBackup } from '../lib/backup.js';
import { lsClear } from '../lib/storage.js';
import NumField from '../components/NumField.jsx';

function DataTools() {
  const { data, mode, month, apply, toast, startOwn, setMonth, resetUi } = useApp();
  const [area, setArea] = useState(null); // null | 'copy' | 'restore'
  const [text, setText] = useState('');
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const copy = async () => {
    const txt = backupText(data);
    try {
      await navigator.clipboard.writeText(txt);
      toast('Backup clipboard pe copy ho gaya.');
    } catch {
      setText(txt);
      setArea('copy');
    }
  };
  const restore = () => {
    try {
      const next = parseBackup(text);
      apply({ type: 'restore', data: next });
      setMonth(CUR);
      toast('Backup restore ho gaya.');
    } catch {
      toast('Yeh backup text sahi nahi lag raha.');
    }
  };
  const reset = () => {
    if (mode === 'demo') {
      startOwn(false);
      return;
    }
    if (!armed) {
      setArmed(true);
      return;
    }
    const prev = data;
    lsClear();
    apply({ type: 'reset' });
    resetUi();
    setArmed(false);
    setArea(null);
    toast('Sab data hata diya. Ab sab zero hai.', () => apply({ type: 'restore', data: prev }), 8000);
  };

  return (
    <>
      <div className="btnrow">
        <button className="btn sm ghost" onClick={() => downloadCsv(data)}>CSV download</button>
        <button className="btn sm ghost" onClick={copy}>Backup copy karo</button>
        <button className="btn sm ghost" onClick={() => { setText(''); setArea('restore'); }}>Backup se restore</button>
        <button className="btn sm danger" onClick={reset}>{mode === 'demo' ? 'Example data hatao, zero se shuru' : armed ? 'Pakka? Sab zero ho jaayega' : 'Sab data hatao'}</button>
      </div>
      <div>
        {area === 'copy' && (
          <div className="field">
            <label htmlFor="dTxt">Yeh text select karke copy karo</label>
            <textarea className="inp" id="dTxt" readOnly value={text} autoFocus onFocus={(e) => e.target.select()} />
          </div>
        )}
        {area === 'restore' && (
          <>
            <div className="field">
              <label htmlFor="dIn">Backup text yahan paste karo</label>
              <textarea className="inp" id="dIn" autoFocus value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            <div className="btnrow" style={{ marginTop: 8 }}><button className="btn sm" onClick={restore}>Restore karo</button></div>
          </>
        )}
      </div>
      <p className="sub">
        {mode === 'local' ? 'Data abhi sirf is browser mein hai. Backup copy karke rakho.' : 'Abhi example data chal raha hai.'}
      </p>
    </>
  );
}

export default function SetupPanel() {
  const { data, mode, month, apply, toast } = useApp();
  const st = data.settings;
  const budget = st.income - st.goal;
  const sumB = CATS.reduce((s, c) => s + (+st.budgets[c.id] || 0), 0);
  const xi = stats(data, month).extraInc;
  const off = Math.abs(sumB - budget) > 500;

  const demoNote = () => mode === 'demo' && toast('Example data mein badlaav save nahi hote. "Apna data shuru karo" dabao.');
  const setNum = (key) => (v) => {
    const n = parseAmt(v);
    if (!(n >= 0)) return;
    apply({ type: 'setNumber', key, value: n });
    demoNote();
  };
  const setBudget = (id) => (v) => {
    const n = parseAmt(v);
    if (!(n >= 0)) return;
    apply({ type: 'setBudget', id, value: n });
    demoNote();
  };

  return (
    <>
      <div className="panel-head"><h3>Setup</h3><p className="sub">{mode === 'demo' ? 'Example data ki settings' : 'Har badlaav apne aap save hota hai'}</p></div>
      <div className="grid2">
        <div className="field"><label htmlFor="sInc">Monthly income (₹)</label><NumField id="sInc" value={st.income} onChange={setNum('income')} /></div>
        <div className="field"><label htmlFor="sGoal">Har mahine bachat goal (₹)</label><NumField id="sGoal" value={st.goal} onChange={setNum('goal')} /></div>
      </div>
      <div className="note">
        Kharche ka budget: <b className="num">{inr(budget)}</b> har mahine. Health isi se nikalti hai.
        {xi > 0 && <> Is mahine <b className="num">{inr(xi)}</b> extra income bhi judi hai, isliye abhi budget <b className="num">{inr(budget + xi)}</b> hai.</>}
      </div>
      <details className="done" open={sumB > 0}>
      <summary>Category budgets (optional)</summary>
      <div className="budg">
        {CATS.map((c) => (
          <div className="field" key={c.id} style={{ '--cc': c.c }}>
            <label htmlFor={'b_' + c.id}><i></i>{c.n}</label>
            <NumField id={'b_' + c.id} value={st.budgets[c.id] || 0} onChange={setBudget(c.id)} />
          </div>
        ))}
      </div>
      <div className={'note' + (off ? ' warn' : '')}>
        Category budgets ka total <b className="num">{inr(sumB)}</b>
        {off ? ', jabki kharche ka budget ' + inr(budget) + ' hai. Dono ko barabar rakho toh warnings sahi aayengi.' : '. Bilkul sahi.'}
      </div>
      </details>
      <div className="divider"></div>
      <div className="note">Rent, EMI, bills aur SIP ab <b>Bills & EMI</b> tab mein hain. Accounts aur salary ki tareekh <b>Paisa</b> tab mein.</div>
      <div className="divider"></div>
      <h3 style={{ fontSize: 16 }}>Data</h3>
      <DataTools />
    </>
  );
}
