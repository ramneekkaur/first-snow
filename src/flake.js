// The rules of the paper snowflake. No drawing here, so everything in this file can be tested on its own.
//
// The paper is a six-pointed star folded into 12 layers: a wedge of 30 degrees with its tip in the middle of the star.
// Its left fold (a) runs out to a point of the star, its right fold (b) to the corner between two points, and e is the open edge.
// Folding once more brings b over to a. The new fold (m) lies halfway, where scissors could not reach before.
import { rng } from './world.js';

export const WEDGE = Math.PI / 6, STAR = 0.74;        // STAR: how far out the corner between two points is, when the points are at 1
export const SHAPES = ['triangle', 'round', 'slit', 'leaf', 'heart'];
export const MOST = 8;                                // cuts in one snowflake
export const PLACES = { first: ['a0', 'a1', 'a2', 'a3', 'b0', 'b1', 'b2', 'e0', 'e1'], after: ['a1', 'a2', 'a3', 'm1', 'm2'] };

export const POINT = [1, 0], CORNER = [STAR * Math.cos(WEDGE), STAR * Math.sin(WEDGE)];
export const MIDDLE = (() => { const t = Math.tan(WEDGE / 2), k = t / (CORNER[1] + t * (1 - CORNER[0])); return [1 - (1 - CORNER[0]) * k, CORNER[1] * k]; })();      // where the new fold meets the open edge
const ALONG = [0.28, 0.44, 0.61, 0.82], SIZE = [0.58, 0.72, 1, 0.8], EDGE = [0.34, 0.7];
const round = Array.from({ length: 13 }, (_, i) => [-0.09 * Math.cos((i * Math.PI) / 12), 0.09 * Math.sin((i * Math.PI) / 12)]);
// half of each shape: [along the edge, into the paper]. On a fold it opens into a whole one.
const HALF = {
  triangle: [[-0.09, 0], [0, 0.128], [0.09, 0]],
  round,
  slit: [[-0.032, 0], [0, 0.14], [0.032, 0]],
  leaf: [[-0.122, 0], [-0.075, 0.036], [0, 0.056], [0.075, 0.036], [0.122, 0]],
  heart: [[-0.108, 0], [-0.05, 0.056], [0.006, 0.097], [0.046, 0.107], [0.078, 0.092], [0.092, 0.062], [0.084, 0.027], [0.057, 0]],
};

// where a place is on the wedge, which way its edge runs, and which way leads into the paper
export function spot(place) {
  const side = place[0], i = +place[1];
  if (side === 'e') {
    const t = EDGE[i], d = [CORNER[0] - 1, CORNER[1]], n = Math.hypot(...d), u = [d[0] / n, d[1] / n];
    return { at: [1 + d[0] * t, d[1] * t], u, v: [-u[1], u[0]], size: 0.8 };
  }
  const an = side === 'a' ? 0 : side === 'b' ? WEDGE : WEDGE / 2, u = [Math.cos(an), Math.sin(an)], turn = side === 'a' ? 1 : -1;
  return { at: [u[0] * ALONG[i], u[1] * ALONG[i]], u, v: [-u[1] * turn, u[0] * turn], size: SIZE[i] };
}

// ---- marks ----
// What one cut leaves on the 30 degree wedge. A cut made after the extra fold goes through both halves.
const marksOf = ({ p, s }, after) => (after && p[0] === 'a' && p !== 'a3' ? [p, `b${p[1]}`] : [p]).map((q) => `${q}${s}`);
export const marks = (flake) => new Set([...flake.first.flatMap((c) => marksOf(c, false)), ...flake.after.flatMap((c) => marksOf(c, true))]);
export const count = (flake) => flake.first.length + flake.after.length;

// the outline of one mark, whole on both sides of its fold
export function outline(mark) {
  const { at, u, v, size } = spot(mark.slice(0, 2)), half = HALF[mark.slice(2)].map(([x, y]) => [x * size, y * size]);
  const all = mark[0] === 'e' ? [[half[0][0], -0.06], ...half, [half.at(-1)[0], -0.06]] : [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
  return all.map(([x, y]) => [at[0] + u[0] * x + v[0] * y, at[1] + u[1] * x + v[1] * y]);
}

// a small picture of each shape: the edge of the paper with the shape cut out of it
export function drawIcon(shape) {
  const make = (tag, set) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in set) n.setAttribute(k, set[k]); return n; };
  const half = HALF[shape].map(([u, v]) => `${(6 + v * 150).toFixed(1)} ${(20 - u * 150).toFixed(1)}`), svg = make('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' });
  svg.append(make('path', { d: `M6 37L${half.join('L')}L6 3H34V37Z` })); return svg;
}

// every hole in the opened snowflake
export function holes(flake) {
  const out = [];
  for (const mark of marks(flake)) {
    const line = outline(mark), twice = mark[0] === 'm' || mark[0] === 'e';
    for (let k = 0; k < 6; k++) { const c = Math.cos(k * 2 * WEDGE), s = Math.sin(k * 2 * WEDGE); for (const f of twice ? [1, -1] : [1]) out.push(line.map(([x, y]) => [x * c - y * f * s, x * s + y * f * c])); }
  }
  return out;
}

// ---- comparing, on a fine grid over the wedge ----
const N = 100, grid = [], index = new Int32Array(N * N).fill(-1);
for (let i = 0; i < N; i++) for (let j = 0; j < N / 2; j++) {
  const x = (i + 0.5) / N, y = (j + 0.5) / N, inside = y < x * Math.tan(WEDGE) && (x - 1) * CORNER[1] - y * (CORNER[0] - 1) < 0;
  if (inside) { index[i * N + j] = grid.length; grid.push([x, y, i, j]); }
}
const within = (x, y, line) => {
  let c = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = line[i], [p, q] = line[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c;
};
const known = new Map();
function areaOf(mark) { let a = known.get(mark); if (!a) { const line = outline(mark); a = Uint8Array.from(grid, ([x, y]) => +within(x, y, line)); known.set(mark, a); } return a; }
function cutAway(flake) { const out = new Uint8Array(grid.length); for (const mark of marks(flake)) areaOf(mark).forEach((v, i) => { if (v) out[i] = 1; }); return out; }
const differ = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0);

// true if the opened paper stays in one piece: everything has to hang together with the middle
export function whole(flake) {
  const gone = cutAway(flake), seen = new Uint8Array(grid.length), todo = [0]; let n = 1; seen[0] = 1;
  while (todo.length) { const [, , i, j] = grid[todo.pop()]; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = a < 0 || b < 0 || a >= N || b >= N ? -1 : index[a * N + b]; if (k >= 0 && !gone[k] && !seen[k]) { seen[k] = 1; n++; todo.push(k); } } }
  return grid.length - gone.reduce((s, v) => s + v, 0) - n < 8;      // a few loose grains are only the grid
}

const without = (flake, cut) => ({ first: flake.first.filter((c) => c !== cut), after: flake.after.filter((c) => c !== cut) });
// a cut is hidden when other cuts already took away most of what it takes
const hidden = (flake, cut) => { const rest = without(flake, cut), own = cutAway({ first: flake.first.includes(cut) ? [cut] : [], after: flake.after.includes(cut) ? [cut] : [] }).reduce((s, v) => s + v, 0); return differ(cutAway(flake), cutAway(rest)) < own * 0.5; };
export const clear = (flake) => [...flake.first, ...flake.after].every((c) => !hidden(flake, c));

// Two snowflakes are the same when they look the same. How they were cut doesn't matter.
export const same = (a, b) => { const x = marks(a), y = marks(b); return (x.size === y.size && [...x].every((m) => y.has(m))) || differ(cutAway(a), cutAway(b)) < 4; };

// ---- hints ----
export function right(flake, goal) { const y = marks(goal), ok = (after) => (c) => marksOf(c, after).every((m) => y.has(m)); return { first: flake.first.filter(ok(false)), after: flake.after.filter(ok(true)) }; }
// keeps the right cuts and adds one that is missing
export function help(flake, goal) {
  const kept = right(flake, goal), has = marks(kept);
  for (const when of ['first', 'after']) for (const c of goal[when]) if (!marksOf(c, when === 'after').every((m) => has.has(m))) {
    const next = { ...kept, [when]: [...kept[when].filter((o) => o.p !== c.p), c] }; return tidy(next, count(goal), c);
  }
  return kept;
}
// two single cuts can stand for one double cut, so a kept list may be too long: let the ones go that the new cut covers
function tidy(flake, most, added) { let f = flake; for (const c of [...f.first, ...f.after]) if (c !== added && (count(f) > most || hidden(f, c))) f = without(f, c); return f; }

// ---- making puzzles ----
export const STEPS = [[3, 0], [4, 0], [4, 1], [5, 1], [5, 2], [6, 2], [6, 3]];     // Monday to Sunday: all cuts, and how many of them after the extra fold
export const FIRST = [                                                             // the lessons: three that show how, and one to try
  { first: [{ p: 'a2', s: 'heart' }], after: [] },
  { first: [{ p: 'a2', s: 'leaf' }, { p: 'b1', s: 'triangle' }, { p: 'e1', s: 'round' }], after: [] },
  { first: [{ p: 'a2', s: 'heart' }], after: [{ p: 'm1', s: 'round' }] },
  { first: [{ p: 'b2', s: 'leaf' }], after: [{ p: 'm1', s: 'triangle' }] },
];

export function puzzle(seed, [cuts, later]) {
  const r = rng(seed), pick = (list) => list[Math.floor(r() * list.length)];
  for (;;) {
    const draw = (when, n) => { const places = [...PLACES[when]]; return Array.from({ length: n }, () => ({ p: places.splice(Math.floor(r() * places.length), 1)[0], s: pick(SHAPES) })); };
    const flake = { first: draw('first', cuts - later), after: draw('after', later) }, all = [...flake.first, ...flake.after];
    const most = Math.max(...SHAPES.map((s) => all.filter((c) => c.s === s).length));
    if (most > 2 || new Set(all.map((c) => c.p[0])).size < 2 || (later && !flake.after.some((c) => c.p[0] === 'm' || c.p === 'a1' || c.p === 'a2'))) continue;      // enough variety, and a reason to fold
    if (whole(flake) && clear(flake)) return flake;
  }
}
// the same puzzle for everyone who has the same date on their calendar
export const dayOf = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
export function daily(date) { return puzzle(Math.imul(+dayOf(date).replaceAll('-', ''), 0x9e3779b1) >>> 0, STEPS[(date.getDay() + 6) % 7]); }

// ---- in a link ----
// One letter for each cut, a dash where the paper was folded once more, and a letter in front that notices damage.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', Z = ABC.length;
const check = (first, after) => [...first, 61, ...after].reduce((n, v) => (n * 7 + v + 11) % 7919, 5) % Z;
export function pack(flake) {
  const list = (when) => flake[when].map((c) => PLACES[when].indexOf(c.p) * SHAPES.length + SHAPES.indexOf(c.s)).sort((a, b) => a - b), first = list('first'), after = list('after'), k = check(first, after);
  const write = (l) => l.map((v, i) => ABC[(v + k + i * 5) % Z]).join('');
  return ABC[k] + write(first) + (after.length ? `-${write(after)}` : '');
}
export function unpack(text) {
  if (!/^[A-Za-z0-9]{1,9}(-[A-Za-z0-9]{1,8})?$/.test(text ?? '')) return null;
  const k = ABC.indexOf(text[0]), [one, two = ''] = text.slice(1).split('-'), read = (part) => [...part].map((c, i) => (((ABC.indexOf(c) - k - i * 5) % Z) + Z) % Z), first = read(one), after = read(two);
  if (check(first, after) !== k) return null;
  const cuts = (list, when) => list.map((v) => ({ p: PLACES[when][Math.floor(v / SHAPES.length)], s: SHAPES[v % SHAPES.length] })), flake = { first: cuts(first, 'first'), after: cuts(after, 'after') }, all = [flake.first, flake.after];
  const good = count(flake) > 0 && count(flake) <= MOST && all.every((l) => l.every((c) => c.p) && new Set(l.map((c) => c.p)).size === l.length);
  return good && whole(flake) && clear(flake) ? flake : null;
}
// before sending: leave out cuts nobody can see
export const prune = (flake) => { let f = flake; for (const c of [...f.first, ...f.after]) if (hidden(f, c)) f = without(f, c); return f; };
