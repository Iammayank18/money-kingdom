import { mName } from '../lib/dates.js';
import { adviceLine } from '../lib/calc.js';
import { inr } from '../lib/format.js';
import InfoButton from './InfoButton.jsx';
import { useApp } from '../AppContext.js';

/** Budget health: score, tier, one line of advice and the why. */
export default function Hud({ data, s, T }) {
  const { setTab } = useApp();
  const goal = data.settings.goal;
  const pct = Math.round(s.health * 100);
  if (!(data.settings.income > 0)) {
    return (
      <section className="hud card">
        <span className="hud-l">Budget health</span>
        <b className="hud-empty">Pehle income set karo</b>
        <p className="why">Income aur bachat goal daaloge, tab budget aur health dikhegi.</p>
        <button className="btn sm" style={{ justifySelf: 'start' }} onClick={() => setTab('setup')}>Setup kholo</button>
      </section>
    );
  }
  return (
    <section className="hud card" aria-live="polite">
      <InfoButton k="health" label="Budget health" />
      <span className="hud-l">Budget health</span>
      <div className="hud-top">
        <div className="score num">{pct}<small>/100</small></div>
        <span className="pill" style={{ '--pc': T.c }}><i></i>{T.t}</span>
      </div>
      <div className="meter"><div style={{ width: pct + '%', background: T.c }}></div></div>
      {s.hasData && <p className="advice">{adviceLine(data, s)}</p>}
      <p className="why">
        {s.isCur ? (
          <>Is pace pe mahine mein <b>{inr(s.projected)}</b> kharch hoga. Budget <b>{inr(s.budget)}</b> hai (income {inr(s.income)} − bachat goal {inr(goal)}).</>
        ) : s.hasData ? (
          <><b>{mName(s.k)}</b> ka record, final kharche pe based.</>
        ) : (
          'Is mahine ka koi data nahi hai.'
        )}
      </p>
    </section>
  );
}
