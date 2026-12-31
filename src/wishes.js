// The wishes: loading them tree by tree, hanging one, giving light. They live in a database, see base.js and supabase/schema.sql.
import { call, connected } from './base.js';
import { clean } from './personal.js';
import { isTune } from './song.js';

export const WISH = { name: 24, text: 100 };
export const COLOURS = ['red', 'gold', 'green', 'blue', 'white', 'pink', 'peach', 'mint', 'sky', 'lilac'];      // the lights are in scenes/tree.js. The database knows the same names in the same order
export const FULL = 54;                               // wishes on one tree. More would be too close together to tap on a phone. The database uses the same number
const AROUND = 12;                                    // trees to each side whose colours come along

// Things that don't belong on a public tree. Returns the name of the problem, or nothing. The database checks the same things again.
export function problem({ name, text }) {
  const all = `${name} ${text}`;
  if (!name) return 'name'; if (!text) return 'text';
  if (/\S+@\S+\.\S+|@\w{3,}/.test(all) || (all.match(/\+?\d[\d\s().-]{6,}\d/) ?? []).length) return 'contact';
  if (/https?:|www\.|\b[\w-]+\.(com|net|org|io|me|in|co|app|link|xyz|ru)\b/i.test(all)) return 'link';
}
export const tidy = (w) => ({ name: clean(w.name, WISH.name), text: clean(w.text, WISH.text), colour: COLOURS.includes(w.colour) ? w.colour : 'gold', tune: isTune(w.tune) ? w.tune : '024320' });

// The trees around tree k, the nearest ones first. colours: one digit for every wish, beginning at tree "from"
export function around(k, trees, colours, from) {
  const of = (n) => [...colours.slice((n - from) * FULL, (n - from + 1) * FULL)].map((c) => COLOURS[c]);
  return Array.from({ length: AROUND }, (_, i) => [k + i + 1, k - i - 1]).flat().filter((n) => n >= from && n < trees).map((n) => ({ tree: n, colours: of(n) })).filter((t) => t.colours.length);
}
export const first = (k) => Math.max(0, k - AROUND);

// The tree with number 0 carries the newest wishes. A wish: { id, name, text, colour, tune, lights, given }. given: this visitor has already lit it.
// store.look(k) returns { tree, trees, total, wishes, behind }. store.own is the visitor's own wish.
// Every function that changes something can fail with an Error whose message is a key in TREE.trouble (text.js).
export async function openWishes() {
  if (connected) return openBase();
  if (import.meta.env.DEV) return (await import('./samples.js')).openSamples();
  return null;                                        // the tree rests until the database is connected
}

const safe = (w) => ({ ...w, ...tidy(w) });           // whatever comes back is never longer than a wish may be
async function openBase() {
  let since = null, known = new Map();                // since: the newest wish when the visitor came. While they walk from tree to tree, no wish changes its place
  const store = {
    own: null,
    // again: look once more, with everything that is new since then
    async look(k, again) {
      if (again) { since = null; known = new Map(); } if (known.has(k)) return known.get(k);
      const { newest, total, own, wishes, colours } = await call('forest', { tree: k, upto: since }), trees = Math.max(1, Math.ceil(total / FULL)), here = { tree: k, trees, total, wishes: wishes.map(safe), behind: around(k, trees, colours, first(k)) };
      since ??= newest; store.own = own && safe(own); known.set(k, here); return here;
    },
    find: async (name) => (await call('wish_find', { called: name })).map(safe),
    async hang(wish) { store.own = safe(await call('wish_hang', tidy(wish), true)); return store.own; },
    async remove() { await call('wish_take_down', {}, true); store.own = null; },
    light: async (id) => safe(await call('wish_light', { wish: id }, true)),
    report: (id) => call('wish_report', { wish: id }, true),
  };
  await store.look(0); return store;
}
