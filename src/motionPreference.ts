// Storage can be unavailable in private or policy-restricted browsing contexts.
export function readMotionPreference() {
  try { return localStorage.getItem('ak-motion') === 'off'; }
  catch { return false; }
}
export function saveMotionPreference(paused: boolean) {
  try { localStorage.setItem('ak-motion', paused ? 'off' : 'on'); }
  catch { /* The current session still honors the control. */ }
}
