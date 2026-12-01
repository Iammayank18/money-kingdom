export const initUi = { tab: 'home', sheet: null, opens: 0 };

/** Navigation and the add sheet. Moving to another tab always closes the sheet. */
export function uiReducer(s, e) {
  switch (e.type) {
    case 'nav':
      return { ...s, tab: e.tab, sheet: null };
    case 'openAdd':
      return { ...s, sheet: { prefill: e.prefill || null, n: s.opens + 1 }, opens: s.opens + 1 };
    case 'closeAdd':
      return s.sheet ? { ...s, sheet: null } : s;
    default:
      return s;
  }
}
