const LS = 'paisaMahal.v1';

// localStorage can throw (private mode, blocked site data), so every access is guarded.
const get = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const set = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable: the app keeps working in memory */
  }
};


export function lsSave(data) {
  set(LS, JSON.stringify({ settings: data.settings, months: data.months, loans: data.loans, accounts: data.accounts }));
}
export function lsLoad() {
  try {
    const s = JSON.parse(get(LS) || 'null');
    if (s && s.settings && s.settings.started) return s;
  } catch {
    /* corrupt payload: fall through to demo data */
  }
  return null;
}
export function lsClear() {
  try {
    localStorage.removeItem(LS);
  } catch {
    /* nothing to clear */
  }
}
