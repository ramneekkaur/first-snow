// Who the visitor is, if they joined: their name, their results on every device, and their friends. All of it is optional.
// The rules are in supabase/schema.sql. With "npm run dev" and no database there are invented friends, see samples.js.
import { call, connected, offers, person, signing } from './base.js';
import { dayOf } from './flake.js';
import { back, leave } from './way.js';

export const NAME = 24;                               // letters in a name
const live = connected || !import.meta.env.DEV, lab = import.meta.env.DEV ? () => import('./samples.js').then((m) => m.people) : null;
const ask = live ? call : async (name, what) => (await lab())[name](what), who = live ? person : async () => (await lab()).person();

// me: a note that somebody joined in this browser. code: for one use, it hands everything over to a Google account, see me_take
const ME = 'first-snow-me', CODE = 'first-snow-handover';
const get = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const put = (key, value) => { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); } catch { /* private browsing */ } };
const isDay = (key) => /^\d{4}-\d\d-\d\d$/.test(key), monday = () => { const d = new Date(); return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 12)); };

// Everything can fail with an Error whose message is a key in FRIENDS.trouble (text.js)
export const account = live && !connected ? null : {
  // { name, google } right away, and after sync() also code (their link), days (their results), week and last (the boards of this week and the one before), wish
  me: get(ME),
  google: null,                                       // signed in with Google, but without a name yet: { name } is what Google calls them
  // Sends the results of this browser and gets everything else. scores: { "2026-12-31": [unfolds, hints] }
  async sync(scores = {}) {
    const session = await who(), code = get(CODE); if (!session) return this.forget();
    if (code && !session.user.is_anonymous) { await ask('me_take', { code }); put(CODE); }
    let got; try { got = await ask('me_sync', { days: Object.fromEntries(Object.entries(scores).filter(([key]) => isDay(key))), monday: monday() }); } catch (e) { if (e.message !== 'nobody') throw e; return this.forget(); }
    if (!got.name) { this.forget(); this.google = got.google ? { name: session.user.user_metadata?.name?.split(' ')[0] ?? '' } : null; return null; }
    this.google = null; this.me = got; put(ME, { name: got.name, google: got.google }); return got;
  },
  forget() { this.me = this.google = null; put(ME); return null; },
  join: (name) => ask('me_join', { name }, true),
  who: (code) => ask('friend_who', { code }), add: (code) => ask('friend_add', { code }), end: (id) => ask('friend_end', { friend: id }), renew: () => ask('me_new_link'),
  offers: live ? offers : async () => true,

  // goes to Google. more: what to remember until they are back
  async toGoogle(more) {
    if (!live) return (await lab()).google();
    const session = await who(); put(CODE, session?.user.is_anonymous ? await ask('me_handover') : null); leave(more);
    const { error } = await (await signing()).signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }); if (error) throw new Error('google');
    return new Promise(() => {});                      // the page is about to go
  },
  back,
  async returned() {
    if (back.trouble) throw new Error(back.trouble === 'access_denied' ? 'stopped' : 'google');
    const { error } = await (await signing()).exchangeCodeForSession(back.code).catch((error) => ({ error })); if (error) throw new Error('google');
  },

  // everything is in the database before this browser forgets it
  async leave(scores) { await this.sync(scores); if (live) await (await signing()).signOut({ scope: 'local' }); else (await lab()).leave(); this.forget(); },
  async remove() { await ask('me_delete'); if (live) await (await signing()).signOut({ scope: 'local' }); this.forget(); put(CODE); },
};
