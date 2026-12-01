import { useApp } from '../AppContext.js';
import EntriesPanel from '../panels/EntriesPanel.jsx';
import UdhaarPanel from '../panels/UdhaarPanel.jsx';
import ComparePanel from '../panels/ComparePanel.jsx';
import ProjectionPanel from '../panels/ProjectionPanel.jsx';
import WhatIfPanel from '../panels/WhatIfPanel.jsx';
import SetupPanel from '../panels/SetupPanel.jsx';
import PaisaPanel from '../panels/PaisaPanel.jsx';
import BillsPanel from '../panels/BillsPanel.jsx';

const TABS = [
  ['entries', 'Entries', EntriesPanel],
  ['paisa', 'Paisa', PaisaPanel],
  ['bills', 'Bills & EMI', BillsPanel],
  ['proj', 'Aage', ProjectionPanel],
  ['udhaar', 'Udhaar', UdhaarPanel],
  ['compare', 'Compare', ComparePanel],
  ['whatif', 'What-if', WhatIfPanel],
  ['setup', 'Setup', SetupPanel],
];

export default function Dock() {
  const { tab, setTab } = useApp();
  const Panel = TABS.find(([id]) => id === tab)[2];

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex(([id]) => id === tab);
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0];
    setTab(next);
    document.getElementById('tab-' + next)?.focus();
  };

  return (
    <section className="work card" aria-label="Hisaab">
        <div className="tablist" role="tablist" aria-label="Tools" onKeyDown={onKeyDown}>
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" id={'tab-' + id} aria-selected={tab === id} aria-controls={'p-' + id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <div className="panel" role="tabpanel" id={'p-' + tab} aria-labelledby={'tab-' + tab}>
          <Panel />
        </div>
    </section>
  );
}
