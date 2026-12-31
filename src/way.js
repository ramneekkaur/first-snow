// Signing in with Google leaves this page and comes back to it. The address stays behind in this browser meanwhile, because its end can hold a personal link that is nobody's business.
// This file is the first one main.js loads, so the address is whole again before anything reads it.
const KEY = 'first-snow-way', HOUR = 3600000;
const q = new URLSearchParams(location.search), said = q.get('error') ?? new URLSearchParams(location.hash.slice(1)).get('error');
let left = null; try { left = JSON.parse(localStorage.getItem(KEY)); } catch { /* private browsing */ }

// what they came back with: { code } or { trouble }, and everything that was given to leave()
export const back = left && (q.has('code') || said) ? { ...left.more, code: q.get('code'), trouble: said } : null;
if (back) history.replaceState(null, '', left.path);
if (back || (left && Date.now() - left.at > HOUR)) try { localStorage.removeItem(KEY); } catch { /* private browsing */ }

export function leave(more) { try { localStorage.setItem(KEY, JSON.stringify({ path: location.pathname + location.search + location.hash, at: Date.now(), more })); } catch { /* private browsing */ } }
