import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppContext } from './AppContext.js';
import { CUR } from './lib/dates.js';
import { stats, tier } from './lib/calc.js';
import { blankLoanForm, blankRecForm } from './lib/forms.js';
import { loanSum } from './lib/loans.js';
import { balances } from './lib/money.js';
import { initUi, uiReducer } from './lib/ui.js';
import { cleanSettings } from './lib/backup.js';
import { clampMonth, initState, reducer } from './lib/reducer.js';
import { lsLoad, lsSave } from './lib/storage.js';
import favSvg from './assets/favicon.svg?raw';
import TopBar from './components/TopBar.jsx';
import AddForm from './components/AddForm.jsx';
import Dock from './components/Dock.jsx';
import Toast from './components/Toast.jsx';
import InfoPopover from './components/InfoPopover.jsx';

function loadInitial() {
  const stored = lsLoad();
  return initState(stored && { ...stored, settings: cleanSettings(stored.settings) });
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, loadInitial);
  const { data, mode } = state;
  const [viewMonth, setMonth] = useState(CUR);
  const [ui, dispatchUi] = useReducer(uiReducer, initUi);
  const { tab } = ui;
  const adding = ui.sheet != null;
  const setTab = useCallback((t) => dispatchUi({ type: 'nav', tab: t }), []);
  const openAdd = useCallback((prefill) => dispatchUi({ type: 'openAdd', prefill }), []);
  const closeAdd = useCallback(() => dispatchUi({ type: 'closeAdd' }), []);
  const [filter, setFilter] = useState('all');
  const [wi, setWi] = useState({});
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
  const T = tier(s.health);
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
    const onKey = (e) => e.key === 'Escape' && closeAdd();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('lock');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('lock');
    };
  }, [adding, closeAdd]);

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
    data, bal, mode, month, s, loans, T, ui, tab, setTab, openAdd, closeAdd, filter, setFilter, wi, setWi, info,
    udForm, setUdForm, partId, setPartId, recForm, setRecForm, acForm, setAcForm,
    apply, toast, startOwn, resetUi, openInfo, closeInfo, setMonth,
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
        <div className="cols">
          <aside className={'side' + (adding ? ' open' : '')} onClick={(e) => e.target === e.currentTarget && closeAdd()}>
            <div className="card addcard">
              <button className="sheet-x" aria-label="Band karo" onClick={closeAdd}>×</button>
              <AddForm key={ui.sheet ? ui.sheet.n : 0} />
            </div>
          </aside>
          <Dock />
        </div>
      </main>
      <button className="fab" aria-label="Nayi entry" onClick={() => openAdd()}>+</button>
      <Toast toast={toastState} onUndo={() => {
        const u = toastState && toastState.undo;
        setToastState((t) => t && { ...t, undo: null });
        if (u) u();
      }} />
      <InfoPopover info={info} data={data} month={month} onClose={closeInfo} />
    </AppContext.Provider>
  );
}
