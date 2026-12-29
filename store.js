// שמירה במכשיר בלבד. אם האחסון חסום, האתר עובד בלי זיכרון.
const PRE = 'malilbosh:';
export function load(key) {
  try { return JSON.parse(localStorage.getItem(PRE + key)); } catch { return null; }
}
export function save(key, value) {
  try { localStorage.setItem(PRE + key, JSON.stringify(value)); } catch { /* אין אחסון */ }
}
export function wipe() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(PRE)) localStorage.removeItem(k); } catch { /* אין אחסון */ }
}
