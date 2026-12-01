import { mName } from '../lib/dates.js';
import { adviceLine } from '../lib/calc.js';
import { inr } from '../lib/format.js';
import InfoButton from './InfoButton.jsx';
import { useApp } from '../AppContext.js';

/** Budget health: score, tier, one line of advice and the why. `ws` may be the what-if stats. */
export default function Hud({ data, s, ws, T, wiOn }) {
  const { setTab } = useApp();
  const goal = data.settings.goal;
  const pct = Math.round(ws.health * 100);
  if (!(data.settings.income > 0)) {
    return (
      <section className="hud card">
        <span className="hud-l">Budget health</span>
        <b className="hud-empty">Pehle income set karo</b>
        <p className="why">Monthly income aur bachat goal daaloge, tab budget, health aur roz ka limit dikhega.</p>
        <button className="btn sm" style={{ justifySelf: 'start' }} onClick={() => setTab('setup')}>Setup kholo</button>
      </section>
    );
  }
  return (
    <section className="hud card" aria-live="polite">
      <InfoButton k="health" label="Budget health" />
      <span className="hud-l">Budget health{wiOn && <em className="wi-badge">What-if</em>}</span>
      <div className="hud-top">
        <div className="score num">{pct}<small>/100</small></div>
        <span className="pill" style={{ '--pc': T.c }}><i></i>{T.t}</span>
      </div>
      <div className="meter"><div style={{ width: pct + '%', background: T.c }}></div></div>
      {s.hasData && <p className="advice">{adviceLine(data, ws)}</p>}
      <p className="why">
        {s.isCur ? (
          <>Is pace pe mahine mein <b>{inr(ws.projected)}</b> kharch hoga. Budget <b>{inr(s.budget)}</b> hai (income {inr(s.income)} − bachat goal {inr(goal)}).</>
        ) : s.hasData ? (
          <><b>{mName(s.k)}</b> ka record, final kharche pe based.</>
        ) : (
          'Is mahine ka koi data nahi hai.'
        )}
      </p>
    </section>
  );
}
