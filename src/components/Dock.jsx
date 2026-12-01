import { useApp } from '../AppContext.js';
import HomePanel from '../panels/HomePanel.jsx';
import EntriesPanel from '../panels/EntriesPanel.jsx';
import UdhaarPanel from '../panels/UdhaarPanel.jsx';
import ComparePanel from '../panels/ComparePanel.jsx';
import ProjectionPanel from '../panels/ProjectionPanel.jsx';
import WhatIfPanel from '../panels/WhatIfPanel.jsx';
import SetupPanel from '../panels/SetupPanel.jsx';
import PaisaPanel from '../panels/PaisaPanel.jsx';
import BillsPanel from '../panels/BillsPanel.jsx';
import MorePanel, { MORE } from '../panels/MorePanel.jsx';

const MAIN = [
  ['home', 'Aaj', '🏠'],
  ['entries', 'Kharche', '🧾'],
  ['paisa', 'Paisa', '👛'],
  ['bills', 'Bills', '📅'],
  ['more', 'Aur', '⋯'],
];
const PANELS = { home: HomePanel, entries: EntriesPanel, paisa: PaisaPanel, bills: BillsPanel, udhaar: UdhaarPanel, more: MorePanel, proj: ProjectionPanel, compare: ComparePanel, whatif: WhatIfPanel, setup: SetupPanel };
const inMore = (tab) => MORE.some(([id]) => id === tab);

export default function Dock() {
  const { tab, setTab } = useApp();
  const Panel = PANELS[tab];
  const active = inMore(tab) ? 'more' : tab;

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = MAIN.findIndex(([id]) => id === active);
    const next = MAIN[(i + (e.key === 'ArrowRight' ? 1 : MAIN.length - 1)) % MAIN.length][0];
    setTab(next);
    document.getElementById('tab-' + next)?.focus();
  };

  return (
    <section className="work card" aria-label="Hisaab">
      <div className="tablist" role="tablist" aria-label="Tools" onKeyDown={onKeyDown}>
        {MAIN.map(([id, label, icon]) => (
          <button key={id} role="tab" id={'tab-' + id} aria-selected={active === id} aria-controls={'p-' + tab} tabIndex={active === id ? 0 : -1} onClick={() => setTab(id)}>
            <span aria-hidden="true">{icon}</span>{label}
          </button>
        ))}
      </div>
      <div className="panel" role="tabpanel" id={'p-' + tab} aria-labelledby={'tab-' + active}>
        {inMore(tab) && <button className="linkbtn back" onClick={() => setTab('more')}>‹ Aur</button>}
        <Panel />
      </div>
    </section>
  );
}
