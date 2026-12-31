// The way to the database (Supabase). Reading and counting need nothing but the public key.
// Whoever hangs a wish, gives light, reports something or joins their friends gets a sign-in, without an email unless they use Google. It is kept in this browser. Only then the library for it is loaded.
const BASE = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, ''), KEY = import.meta.env.VITE_SUPABASE_KEY?.trim();
export const connected = !!(BASE && KEY);

const PERSON = 'first-snow-person', WAIT = 12000;
const TROUBLE = ['name', 'text', 'link', 'contact', 'words', 'keeper', 'join', 'gone', 'self', 'many', 'nobody'];      // what the database can say no to, see trouble in TREE and FRIENDS in text.js. keeper: only for the private page
let library = null;
const known = () => { try { return !!localStorage.getItem(PERSON); } catch { return false; } };
export const signing = (key = PERSON) => (library ??= import('@supabase/auth-js').then(({ AuthClient }) => new AuthClient({ url: `${BASE}/auth/v1`, headers: { apikey: KEY }, storageKey: key, detectSessionInUrl: false, flowType: 'pkce' })));

// join: make a sign-in if there is none
async function pass(join) {
  if (!library && !join && !known()) return null;
  const auth = await signing(); let { data: { session }, error: lost } = await auth.getSession();
  if (lost && join) throw lost;                       // the line is bad right now. A second sign-in would cut them off from their own wish
  if (!session && join) { const { data, error } = await auth.signInAnonymously(); if (error) throw new Error(error.status === 429 ? 'busy' : 'lost'); session = data.session; }
  return session?.access_token ?? null;
}
// The sign-in of this browser, or null if there is none. Fails if there is one and the line is too bad to use it
export async function person() {
  if (!library && !known()) return null; const { data: { session } } = await (await signing()).getSession().catch(() => ({ data: {} })); if (!session && known()) throw new Error('lost'); return session ?? null;
}
// is Google switched on in the database? See the README
let google = null;
export const offers = () => (google ??= fetch(`${BASE}/auth/v1/settings`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(WAIT) }).then((r) => r.json()).then((s) => !!s.external?.google).catch(() => { google = null; return false; }));
const ask = (name, what, token, more) => fetch(`${BASE}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(what), ...more });

// Runs one of the functions in supabase/schema.sql. Fails with an Error whose message is a key in TREE.trouble or FRIENDS.trouble
export async function call(name, what = {}, join = false, again = false) {
  let r;
  try {
    const token = await pass(join); r = await ask(name, what, token, { signal: AbortSignal.timeout(WAIT) });
    if (r.status === 401 && token && !join) r = await ask(name, what, null, { signal: AbortSignal.timeout(WAIT) });      // an old sign-in is no reason not to read
  } catch (e) { throw new Error(e.message === 'busy' ? 'busy' : 'lost'); }
  if (r.ok) return r.status === 204 ? null : r.json();
  const { message } = await r.json().catch(() => ({}));
  if (message === 'nobody') { await (await signing()).signOut({ scope: 'local' }); if (join && !again) return call(name, what, join, true); }      // this sign-in was deleted somewhere else, so they begin anew
  throw new Error(TROUBLE.includes(message) ? message : 'lost');
}

// Adds one to today's count of something, such as "film". Nothing about the visitor goes along, and nobody waits for it
export function count(what) { if (connected) ask('seen', { what }, null, { keepalive: true }).catch(() => {}); }
