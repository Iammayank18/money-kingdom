import { useApp } from '../AppContext.js';

export const MORE = [
  ['udhaar', 'Udhaar', 'Kisko diya, kisse liya'],
  ['proj', 'Aage', 'Health score, is mahine ka end, agla mahina'],
  ['compare', 'Compare', 'Mahine ki mahine se tulna'],
  ['whatif', 'What-if', 'Kharcha ghatane se kitna bachega'],
  ['setup', 'Setup', 'Income, goal, budgets, backup aur data hatao'],
];

export default function MorePanel() {
  const { setTab } = useApp();
  return (
    <>
      <div className="panel-head"><h3>Aur</h3></div>
      <div className="more-list">
        {MORE.map(([id, n, s]) => (
          <button key={id} className="more-item" onClick={() => setTab(id)}>
            <b>{n}</b>
            <span>{s}</span>
            <i aria-hidden="true">›</i>
          </button>
        ))}
      </div>
    </>
  );
}
