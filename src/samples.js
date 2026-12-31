// Invented wishes and friends for trying everything on your own computer. This file is never part of the published site.
import { dayOf } from './flake.js';
import { nameTune } from './song.js';
import { around, COLOURS, first, FULL, problem, tidy } from './wishes.js';

const WISHES = `Asha|I hope Dad gets well soon.
Leo|To finally learn to swim.
Noor|A quieter mind.
Sam|To call my sister more often.
Mei|That the shop makes it through the year.
Jonas|To run ten kilometres without stopping.
Priya|One whole week by the sea.
Tomás|To be braver about saying no.
Amara|A home with a small garden.
Kiran|That Nani dances at my wedding.
Ella|To finish the book I started.
Yusuf|Peace, for everyone I love.
Hana|To sleep well again.
Oliver|A dog. Please.
Zara|To pass my exams and breathe.
Mateo|To play guitar for my mother.
Ingrid|More slow mornings.
Dev|To come home for Diwali this year.
Chloe|To forgive myself.
Ravi|A job I am proud of.
Sofia|That my best friend stays.
Ben|To see the northern lights.
Leila|To paint again.
Arjun|To be a good father.
Freya|Snow on my birthday.
Omar|To hear my brother laugh.
Lucy|To say it out loud.
Simran|To open my own bakery.
Hugo|A year without hospitals.
Anya|To dance like nobody is filming.
Theo|To beat Grandpa at chess.
Maya|To feel at home here.
Jin|To cook for all my friends.
Rosa|That the baby arrives safely.
Karan|To stop being so tired.
Nina|To write one good song.
Emil|To keep my promises.
Fatima|For the rain to come on time.
Jack|To make Mum smile every day.
Isla|To be kinder in traffic.`.split('\n').map((l) => l.split('|'));

export function openSamples() {
  const extra = Number(new URLSearchParams(location.search).get('wishes') ?? WISHES.length);     // ?wishes=700 shows a forest
  const all = Array.from({ length: extra }, (_, i) => { const [name, text] = WISHES[i % WISHES.length]; return { id: `sample${i}`, name, text, colour: COLOURS[(i * 7) % COLOURS.length], tune: nameTune(name), lights: (i * i * 5) % 23 > 12 ? (i * 3) % 19 : 0, given: false }; });
  const find = (id) => all.find((w) => w.id === id), plain = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  return {
    sample: true, own: null,
    async look(k) {
      const trees = Math.max(1, Math.ceil(all.length / FULL)), from = first(k), colours = all.slice(from * FULL, (k + 13) * FULL).map((w) => COLOURS.indexOf(w.colour)).join('');
      return { tree: k, trees, total: all.length, wishes: all.slice(k * FULL, (k + 1) * FULL), behind: around(k, trees, colours, from) };
    },
    async find(name) { return all.filter((w) => plain(w.name).includes(plain(name))).slice(0, 50); },
    async hang(wish) {
      const bad = problem(tidy(wish)); if (bad) throw new Error(bad); if (this.own) return Object.assign(this.own, tidy(wish));
      this.own = { id: 'mine', lights: 0, given: false, ...tidy(wish) }; all.unshift(this.own); return this.own;
    },
    async remove() { all.splice(all.indexOf(this.own), 1); this.own = null; },
    async light(id) { const w = find(id); if (!w.given && w !== this.own) { w.given = true; w.lights++; } return w; },
    async report(id) { all.splice(all.indexOf(find(id)), 1); },
  };
}

// The functions of supabase/schema.sql for people who join, with three friends who play every day. Everything is kept in this browser
export const people = (() => {
  const KEY = 'first-snow-samples', wait = (it) => new Promise((r) => setTimeout(r, 250, it));
  let me; try { me = JSON.parse(localStorage.getItem(KEY)); } catch { /* private browsing */ }
  me ??= { on: false, google: false, name: '', code: '5a3e1e5a3e1e', days: {}, friends: ['Asha', 'Leo', 'Noor'] };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private browsing */ } return wait(null); };
  const later = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12)); }, today = () => dayOf(new Date());
  const played = (name, key) => { const n = [...name + key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 9; return key > today() || !n ? null : [Math.min(n, 5), n > 6 ? 1 : 0]; };
  function week(monday) {
    const line = (name, id, of) => { const days = Array.from({ length: 7 }, (_, i) => { const s = of(later(monday, i)); return s ? Math.max(1, 7 - s[0] - s[1]) : 0; }); return { id, me: !id, name, days, points: days.reduce((a, b) => a + b) }; };
    const all = [line(me.name, null, (key) => me.days[key]), ...me.friends.map((name) => line(name, name, (key) => played(name, key)))].sort((a, b) => b.points - a.points);
    return all.map((o) => ({ ...o, place: 1 + all.filter((x) => x.points > o.points).length }));
  }
  return {
    person: async () => (me.on ? { user: { is_anonymous: !me.google, user_metadata: { name: 'Sample Person' } } } : null),
    async me_sync({ days, monday }) { if (!me.name) return wait({ google: me.google }); me.days = { ...days, ...me.days }; await save(); return { name: me.name, google: me.google, code: me.code, days: me.days, week: week(monday), last: week(later(monday, -7)) }; },
    me_join({ name }) { const bad = problem({ name, text: name }); if (bad) throw new Error(bad); Object.assign(me, { on: true, name }); return save(); },
    me_new_link() { me.code = Math.random().toString(16).slice(2, 14).padEnd(12, '0'); return save(); }, me_delete() { Object.assign(me, { on: false, google: false, name: '', days: {} }); return save(); },
    friend_who: ({ code }) => wait(code === me.code && me.name ? { name: me.name, me: true } : { name: 'Mei', already: me.friends.includes('Mei') }),
    friend_add() { me.friends.push('Mei'); return save(); }, friend_end({ friend }) { me.friends = me.friends.filter((n) => n !== friend); return save(); },
    google() { Object.assign(me, { on: true, google: true }); return save(); }, leave() { Object.assign(me, { on: false, google: false, name: '', days: {} }); return save(); },
  };
})();
