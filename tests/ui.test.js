import { describe, it, expect } from 'vitest';
import { initUi, uiReducer } from '../src/lib/ui.js';

describe('ui state', () => {
  it('opens the sheet with its prefill and a fresh key every time', () => {
    const a = uiReducer(initUi, { type: 'openAdd', prefill: { a: 20 } });
    expect(a.sheet.prefill).toEqual({ a: 20 });
    const b = uiReducer(uiReducer(a, { type: 'closeAdd' }), { type: 'openAdd' });
    expect(b.sheet.n).not.toBe(a.sheet.n);
    expect(b.sheet.prefill).toBeNull();
  });
  it('navigating closes the sheet', () => {
    const open = uiReducer(initUi, { type: 'openAdd' });
    const s = uiReducer(open, { type: 'nav', tab: 'paisa' });
    expect(s.tab).toBe('paisa');
    expect(s.sheet).toBeNull();
  });
  it('closing twice changes nothing', () => {
    const s = uiReducer(initUi, { type: 'closeAdd' });
    expect(uiReducer(s, { type: 'closeAdd' })).toBe(s);
  });
});
