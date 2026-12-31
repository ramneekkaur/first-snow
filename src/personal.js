// What makes one copy of the film personal. Everything travels in the link after the #,
// so it never reaches a server: #to=Mum&msg=...&from=...&walk=hood&scarf=gold&lit=...&n=2&cut=...
// A friend link is short: #friend=... Only its code is sent to the database, to find out whose link it is
import { dayOf, pack as packFlake, unpack as unpackFlake } from './flake.js';

export const LIMIT = { to: 24, msg: 80, from: 24 };
export const SCARVES = ['red', 'gold', 'green', 'blue', 'cream', 'pink', 'peach', 'mint', 'sky', 'lilac'];      // the colours are in scenes/lantern.js
export const WALKERS = ['hair', 'hood'];              // who walks, drawn in scenes/lantern.js. The first one is used when nobody has chosen
export const KEEP = 24;                               // lanterns a link can carry, the newest ones stay

// one line of plain text: no control or direction-changing characters, no long gaps
const letters = (s) => (globalThis.Intl?.Segmenter ? [...new Intl.Segmenter().segment(s)].map((o) => o.segment) : [...s]);
export const clean = (s, max) => letters(String(s ?? '').replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max * 12)).slice(0, max).join('').trim();

// A lantern is two letters: how far across the valley, and how far up
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const VALLEY = { left: -0.46, right: 0.43, low: -0.055, high: 0.15 };
const pack = (v, a, b) => ABC[Math.round(Math.min(1, Math.max(0, (v - a) / (b - a))) * 63)];
const unpack = (c, a, b) => a + (ABC.indexOf(c) / 63) * (b - a);
const packAll = (list) => list.map((o) => pack(o.a, VALLEY.left, VALLEY.right) + pack(o.e, VALLEY.low, VALLEY.high)).join('');
const unpackAll = (s) => (/^([\w-]{2})+$/.test(s) ? s.match(/../g).slice(-KEEP).map((p) => ({ a: unpack(p[0], VALLEY.left, VALLEY.right), e: unpack(p[1], VALLEY.low, VALLEY.high) })) : []);

// A letter somebody wrote to themselves: #letter=...&since=2026-12-28&walk=hood&scarf=gold&lit=...&on=2027-12-31
// "on" is the day it opens. It stands last: when it is missing, the end of the link got lost on the way
export const LETTER = { letters: 500, bytes: 3000 };       // more doesn't fit well into a link. Some alphabets need three bytes for a letter
const bytes = (s) => new TextEncoder().encode(s), packText = (s) => btoa(String.fromCharCode(...bytes(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpackText = (s) => { const c = s.replace(/[^\w-]/g, ''); try { return new TextDecoder().decode(Uint8Array.from(atob(c.slice(0, c.length - (c.length % 4 === 1)).replace(/-/g, '+').replace(/_/g, '/')), (b) => b.charCodeAt(0))).replace(/\ufffd+$/, ''); } catch { return ''; } };
// like clean, but the lines stay
const tidy = (s) => String(s ?? '').replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/[^\P{Cc}\n]|[\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/ +\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
export const measure = (s) => ({ letters: letters(tidy(s)).length, bytes: bytes(tidy(s)).length });
const dayFrom = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''), d = m && new Date(+m[1], m[2] - 1, +m[3], 12); return d && dayOf(d) === s ? d : null; };
export function readLetter(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), text = letters(tidy(unpackText(q.get('letter') ?? '')).slice(0, LETTER.bytes)).slice(0, LETTER.letters).join(''), on = dayFrom(q.get('on'));
  return text ? { text, on, since: dayFrom(q.get('since')), torn: !on, hash } : null;
}
// lanterns: only the visitor's own
export function buildLetter({ text, since, on, walk, scarf }, lanterns) {
  const q = new URLSearchParams({ letter: packText(tidy(text)), since: dayOf(since) });
  if (walk !== WALKERS[0]) q.set('walk', walk); if (scarf !== SCARVES[0]) q.set('scarf', scarf); if (lanterns.length) q.set('lit', packAll(lanterns.slice(-KEEP)));
  q.set('on', dayOf(on)); return `#${q}`;
}

export function read(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), n = parseInt(q.get('n'), 10), lit = unpackAll(q.get('lit') ?? '');
  const to = clean(q.get('to'), LIMIT.to), msg = clean(q.get('msg'), LIMIT.msg), from = clean(q.get('from'), LIMIT.from);
  const letter = readLetter(hash), scarf = SCARVES.includes(q.get('scarf')) ? q.get('scarf') : SCARVES[0], walk = WALKERS.includes(q.get('walk')) ? q.get('walk') : WALKERS[0];
  return {
    to, msg, from, scarf, walk, letter,
    sent: !!(letter || to || msg || from || scarf !== SCARVES[0] || walk !== WALKERS[0]),      // somebody made this film for the viewer, or they did it themselves a year ago
    cut: unpackFlake(q.get('cut')),                   // a paper snowflake somebody cut, see flake.js
    lit, people: lit.length ? Math.min(9999, Math.max(1, n || 1)) : 0,
    friend: /^[\da-f]{12}$/.exec(q.get('friend') ?? '')?.[0] ?? '',      // the link of somebody who wants to be friends, see friends.js
  };
}

// mine: the lanterns this viewer has lit. The ones from earlier people come along too.
export function build({ to, msg, from, walk, scarf, cut }, mine) {
  const q = new URLSearchParams(), put = (k, v) => v && q.set(k, v), lit = [...personal.lit, ...mine].slice(-KEEP);
  put('to', clean(to, LIMIT.to)); put('msg', clean(msg, LIMIT.msg)); put('from', clean(from, LIMIT.from));
  if (walk !== WALKERS[0]) put('walk', walk);
  if (scarf !== SCARVES[0]) put('scarf', scarf);
  if (cut) put('cut', packFlake(cut));
  if (lit.length) { put('lit', packAll(lit)); put('n', String(personal.people + (mine.length ? 1 : 0))); }
  return location.origin + location.pathname + ([...q].length ? '#' + String(q).replace(/\+/g, '%20').replace(/\.$/, '%2E') : '');      // chat apps drop a full stop at the end of a link
}

export const personal = read(location.hash);
