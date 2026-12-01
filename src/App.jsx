import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppContext } from './AppContext.js';
import { CUR } from './lib/dates.js';
import { stats, tier } from './lib/calc.js';
import { blankLoanForm, blankRecForm } from './lib/forms.js';
import { loanSum } from './lib/loans.js';
import { balances } from './lib/money.js';
import { cleanSettings } from './lib/backup.js';
import { clampMonth, initState, reducer } from './lib/reducer.js';
import { lsLoad, lsSave } from './lib/storage.js';
import favSvg from './assets/favicon.svg?raw';
import TopBar from './components/TopBar.jsx';
import Hud from './components/Hud.jsx';
import StatsRow from './components/StatsRow.jsx';
import AddForm from './components/AddForm.jsx';
import Dock from './components/Dock.jsx';
import Toast from './components/Toast.jsx';
import InfoPopover from './components/InfoPopover.jsx';

const isPhone = () => matchMedia('(max-width:860px)').matches;

function loadInitial() {
  const stored = lsLoad();
  return initState(stored && { ...stored, settings: cleanSettings(stored.settings) });
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, loadInitial);
  const { data, mode } = state;
  const [viewMonth, setMonth] = useState(CUR);
  const [tab, setTab] = useState('entries');
  const [filter, setFilter] = useState('all');
  const [wi, setWi] = useState({});
  const [adding, setAdding] = useState(false); // phone: add-entry sheet open
  const [toastState, setToastState] = useState(null);
  const [info, setInfo] = useState(null);
  // drafts live here so they survive switching tabs
  const [udForm, setUdForm] = useState(() => blankLoanForm('diya'));
  const [partId, setPartId] = useState(null);
  const [recForm, setRecForm] = useState(blankRecForm);
  const [acForm, setAcForm] = useState({ id: '', type: 'bank', n: '', bal: '', limit: '', dueDay: '', target: '' });
  const toastId = useRef(0);

  const month = clampMonth(viewMonth, data);
  const s = useMemo(() => stats(data, month), [data, month]);
  const wiOn = tab === 'whatif' && Object.values(wi).some(Boolean);
  const ws = useMemo(() => (wiOn ? stats(data, month, wi) : s), [wiOn, data, month, wi, s]);
  const T = tier(ws.health);
  const loans = useMemo(() => loanSum(data.loans), [data.loans]);
  const bal = useMemo(() => balances(data), [data]);

  const toast = useCallback((msg, undo, ms) => setToastState({ id: ++toastId.current, msg, undo, ms }), []);
  const apply = (action) => {
    const next = reducer(state, action);
    dispatch(action);
    return next;
  };
  const startOwn = (silent) => {
    dispatch({ type: 'startOwn' });
    setMonth(CUR);
    if (!silent) toast('Sab khaali hai. Setup mein income aur goal, fir Paisa tab mein accounts daalo.');
  };
  const openInfo = useCallback((key, id, el) => setInfo((cur) => (cur && cur.id === id ? null : { key, id, el })), []);
  const closeInfo = useCallback(() => setInfo(null), []);

  useEffect(() => {
    if (mode !== 'demo') lsSave(data);
  }, [data, mode]);

  // the "kaise calculate hua" popover is positioned on screen, so any change or scroll closes it
  useEffect(() => closeInfo(), [data, month, tab, closeInfo]);
  useEffect(() => {
    window.addEventListener('scroll', closeInfo, { passive: true });
    return () => window.removeEventListener('scroll', closeInfo);
  }, [closeInfo]);

  useEffect(() => {
    const dot = '<circle cx="53" cy="11" r="8.5" fill="' + ({ Mazboot: '#23A06F', 'Theek hai': '#4FB98C', 'Dhyaan do': '#DD8A0B' }[T.t] || '#D94A35') + '" stroke="#fff" stroke-width="3"/>';
    const el = document.getElementById('favSvg');
    if (el) el.href = 'data:image/svg+xml,' + encodeURIComponent(favSvg.replace('</svg>', dot + '</svg>'));
  }, [T.t]);

  useEffect(() => {
    if (!adding) return undefined;
    const onKey = (e) => e.key === 'Escape' && setAdding(false);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('lock');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('lock');
    };
  }, [adding]);

  const resetUi = () => {
    setUdForm(blankLoanForm('diya'));
    setRecForm(blankRecForm());
    setAcForm({ id: '', type: 'bank', n: '', bal: '', limit: '', dueDay: '', target: '' });
    setPartId(null);
    setFilter('all');
    setWi({});
    setMonth(CUR);
  };

  const ctx = {
    data, bal, mode, month, tab, setTab, filter, setFilter, wi, setWi, info,
    udForm, setUdForm, partId, setPartId, recForm, setRecForm, acForm, setAcForm,
    apply, toast, startOwn, resetUi, openInfo, closeInfo, setMonth,
    onFormSubmitted: () => isPhone() && setAdding(false),
  };

  return (
    <AppContext.Provider value={ctx}>
      <TopBar mode={mode} month={month} startMonth={data.settings.startMonth} onMonth={(m) => { setMonth(m); setWi({}); }} />
      <main className="shell">
        {mode === 'demo' && (
          <div className="banner">
            <p><b>Yeh example data hai.</b> Pehli entry ya account add karte hi tumhara apna data shuru hoga.</p>
            <button className="btn sm" onClick={() => startOwn(false)}>Apna data shuru karo</button>
          </div>
        )}
        <section className="overview">
          <Hud data={data} s={s} ws={ws} T={T} wiOn={wiOn} />
          <StatsRow s={s} loans={loans} goal={data.settings.goal} data={data} bal={bal} />
        </section>
        <div className="cols">
          <aside className={'side' + (adding ? ' open' : '')} onClick={(e) => e.target === e.currentTarget && setAdding(false)}>
            <div className="card addcard">
              <button className="sheet-x" aria-label="Band karo" onClick={() => setAdding(false)}>×</button>
              <AddForm />
            </div>
          </aside>
          <Dock />
        </div>
      </main>
      <button className="fab" aria-label="Nayi entry" onClick={() => setAdding(true)}>+</button>
      <Toast toast={toastState} onUndo={() => {
        const u = toastState && toastState.undo;
        setToastState((t) => t && { ...t, undo: null });
        if (u) u();
      }} />
      <InfoPopover info={info} data={data} month={month} onClose={closeInfo} />
    </AppContext.Provider>
  );
}
