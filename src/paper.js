// Draws the paper of the snowflake puzzle on a 2D canvas: folded, opening fold by fold, falling apart, and as a picture to send.
// Angles are in degrees from the point of the star that looks up, clockwise. The rules are in flake.js.
import { CORNER, holes, MIDDLE, outline, POINT, spot, WEDGE } from './flake.js';

const D = Math.PI / 180, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const canvasOf = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const trace = (g, line) => { g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const star = Array.from({ length: 6 }, (_, k) => [POINT, CORNER].map(([x, y]) => { const a = k * 2 * WEDGE; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; })).flat();
// a slice of the paper between two angles, a little larger than the star
const slice = (a, b) => [[0, 0], ...Array.from({ length: Math.ceil((b - a) / 30) + 1 }, (_, i) => { const an = Math.min(b, a + i * 30) * D; return [Math.cos(an) * 1.3, Math.sin(an) * 1.3]; })];

let grain;
function fibres() {
  if (grain) return grain; grain = canvasOf(160); const g = grain.getContext('2d'), d = g.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < 0.5 ? 60 : 255; d.data[i + 3] = Math.abs(v - 0.5) * 34; } g.putImageData(d, 0, 0); return grain;
}

// The opened snowflake with radius r in pixels, in the middle of its own canvas
export function sheet(flake, r, { plain = false } = {}) {
  const c = canvasOf(2 * r + 8), g = c.getContext('2d'), m = c.width / 2, on = () => g.setTransform(0, -r, r, 0, m, m);
  on(); trace(g, star); const light = g.createRadialGradient(0, 0, 0, 0, 0, 1); light.addColorStop(0, '#fdf4e3'); light.addColorStop(0.6, '#f6eddd'); light.addColorStop(1, '#ece8e4'); g.fillStyle = plain ? '#fff' : light; g.fill();
  if (!plain) {
    g.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < 12; k++) { trace(g, slice(k * 30, k * 30 + 30)); g.fillStyle = k % 2 ? 'rgb(58 78 132 / .17)' : 'rgb(255 250 238 / .25)'; g.fill(); }      // the folds leave a soft relief
    g.lineWidth = 0.006; g.strokeStyle = 'rgb(44 60 108 / .2)'; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(k * WEDGE), Math.sin(k * WEDGE)); g.stroke(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(fibres(), 'repeat'); g.fillRect(0, 0, c.width, c.height); on();
  }
  const cut = holes(flake);
  if (!plain) { g.lineWidth = 0.018; g.strokeStyle = 'rgb(56 72 120 / .3)'; g.lineJoin = 'round'; for (const line of cut) { trace(g, line); g.stroke(); } }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const line of cut) { trace(g, line); g.fill(); }
  return c;
}
const darker = (img) => { const c = canvasOf(img.width), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgb(38 50 92 / .62)'; g.fillRect(0, 0, c.width, c.height); return c; };

// draws the part of a sheet between two angles. axis and s fold it over that line: s = 1 is open, -1 is folded over
function part(g, img, r, a, b, axis = 0, s = 1) {
  const c = Math.cos(axis * D), n = Math.sin(axis * D), m = img.width / 2;
  g.save(); if (s !== 1) g.transform(c * c + s * n * n, c * n * (1 - s), c * n * (1 - s), n * n + s * c * c, 0, 0);
  if (b - a < 360) { trace(g, slice(a, b)); g.clip(); }
  g.transform(0, 1 / r, -1 / r, 0, m / r, -m / r); g.drawImage(img, 0, 0); g.restore();
}

// How the paper opens: what lies still, and which parts swing over which line
const FOLD = { still: [0, 15], flaps: [[15, 30, 15]] };
const OPENING = [{ still: [0, 30], flaps: [[30, 60, 30]] }, { still: [0, 60], flaps: [[60, 120, 60], [-60, 0, 0]] }, { still: [-60, 120], flaps: [[120, 300, 120]] }];
const EACH = 0.62;                                    // seconds for each fold
const ROOM = 0.22;                                    // the canvas is this much larger than the paper on every side, so nothing is cut off while it moves

// The folded paper people cut. It keeps one canvas up to date and moves only when something happens.
export function createPaper(canvas, calm) {
  const g = canvas.getContext('2d'), buffer = canvasOf(2), b = buffer.getContext('2d');
  let flake = { first: [], after: [] }, folded = false, open = 0, size = 0, off = 0, dpr = 1, img = null, dark = null, r = 1, ghost = null, scraps = [], loose = [], frame = 0, run = null, seen = 1, flat = false;
  const now = () => performance.now() / 1000;

  // where the tip of the paper is, how large it is and how it is turned. v: 0 folded, 1 open
  const pose = (v) => ({ x: size / 2, y: mix(size * 0.955, size / 2, v), r: mix(size * 0.885, size * 0.47, v), turn: mix(-15, 0, v) });
  const base = (c) => c.setTransform(dpr, 0, 0, dpr, off * dpr, off * dpr);
  const enter = (c, p) => { base(c); c.translate(p.x, p.y); c.rotate(p.turn * D); c.transform(0, -p.r, p.r, 0, 0, 0); };
  const toScreen = ([x, y], p = pose(0)) => { const c = Math.cos(p.turn * D), s = Math.sin(p.turn * D), X = y * p.r, Y = -x * p.r; return [p.x + X * c - Y * s, p.y + X * s + Y * c]; };

  function paint() { r = size * 0.885 * dpr * 0.8; img = sheet(flake, r); dark = darker(img); }
  // swing: how far the flaps of a step have opened, 0 to 1 each
  function step(c, { still, flaps }, swing) {
    part(c, img, r, ...still);
    flaps.forEach(([from, to, axis], i) => { const s = -Math.cos(Math.PI * swing[i]); if (s > 0.999) return part(c, img, r, from, to); part(c, img, r, from, to, axis, s); c.globalAlpha = 0.16 + 0.75 * (1 - Math.abs(s)); part(c, dark, r, from, to, axis, s); c.globalAlpha = 1; });
  }
  const list = () => (folded ? [FOLD, ...OPENING] : OPENING);
  function draw() {
    const t = now(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, buffer.width, buffer.height);
    const steps = list(), all = steps.length, at = Math.min(all, open * all), i = Math.min(all - 1, Math.floor(at)), here = open === 1 ? 1 : at - i, v = flat ? 0 : ease((open * all - (folded ? 0.7 : 0)) / (all - (folded ? 1 : 0.4))), p = pose(v);
    if (open === 1 && loose.length) for (const o of loose) piece(o, t);
    else if (open === 1) { enter(b, p); part(b, img, r, 0, 360); } else {
      if (v < 0.5) for (let k = 3; k; k--) { enter(b, { ...p, x: p.x + k * 1.3 * (1 - v * 2), y: p.y + k * 0.9 * (1 - v * 2) }); part(b, dark, r, ...(folded && open === 0 ? [0, 15] : steps[i].still)); }      // the other layers underneath
      enter(b, p); const flaps = steps[i].flaps.length; step(b, steps[i], steps[i].flaps.map((_, k) => ease(flaps > 1 ? here * 1.5 - k * 0.5 : here)));
      if (open < 0.06 && !flat) { b.globalAlpha = 1 - open / 0.06; if (!folded) part(b, img, r, 0, 30); b.globalAlpha = 1; }      // the outermost layer catches the light
    }
    base(g); g.globalAlpha = seen; g.shadowColor = 'rgb(2 5 14 / .6)'; g.shadowBlur = 22 * dpr; g.shadowOffsetY = 9 * dpr; g.drawImage(buffer, -off, -off, size + 2 * off, size + 2 * off); g.shadowColor = 'transparent'; g.globalAlpha = 1;
    if (ghost && open === 0) { enter(g, p); g.save(); trace(g, [[0, 0], [POINT[0] * 1.01, 0], ...(folded ? [MIDDLE] : [CORNER])]); g.clip(); trace(g, outline(ghost)); g.lineWidth = 0.007; g.setLineDash([0.02, 0.014]); g.strokeStyle = '#a4481f'; g.fillStyle = 'rgb(226 132 60 / .3)'; g.fill(); g.stroke(); g.restore(); }
    scraps = scraps.filter((o) => t - o.born < 1.1);
    for (const o of scraps) { const age = t - o.born; base(g); g.translate(o.x + o.push * age * 46, o.y + age * age * 190 - age * 24); g.rotate(o.spin * age); g.scale(1, 0.55 + 0.45 * Math.cos(age * 7)); g.globalAlpha = 1 - ease((age - 0.6) / 0.5); trace(g, o.line); g.fillStyle = '#e9e4da'; g.fill(); g.globalAlpha = 1; }
  }
  // loose pieces drift down like snow, the middle stays
  function piece(o, t) {
    const age = o.stays ? 0 : Math.max(0, t - o.born), a = 1 - ease((age - 1.3) / 1); if (a <= 0) return; const k = size / o.of;
    base(b); b.globalAlpha = a; b.translate(o.x * k + Math.sin(age * 2.2 + o.sway) * 14 * Math.min(1, age), o.y * k + age * age * 46 + age * 10); b.rotate(o.spin * age); b.drawImage(o.img, -o.img.width / 2 * k, -o.img.height / 2 * k, o.img.width * k, o.img.height * k); b.globalAlpha = 1;
  }
  const tick = () => { cancelAnimationFrame(frame); if (run && !run()) run = null; draw(); if (run || scraps.length) frame = requestAnimationFrame(tick); };
  // plays something from 0 to 1 and waits until it is done
  const play = (sec, each) => new Promise((done) => { const from = now(); run = () => { const v = Math.min(1, (now() - from) / sec); each(v); if (v === 1) done(); return v < 1; }; tick(); });

  function fit() {
    const s = canvas.clientWidth / (1 + 2 * ROOM); dpr = Math.min(2, window.devicePixelRatio || 1); if (!s || (s === size && canvas.width === Math.round(s * (1 + 2 * ROOM) * dpr))) return false;
    size = s; off = s * ROOM; canvas.width = canvas.height = buffer.width = buffer.height = Math.round(s * (1 + 2 * ROOM) * dpr); paint(); if (loose.length) loose = [];
    if (!run) draw(); return true;
  }
  return {
    fit,
    // where a cutting place is on the canvas, and which way leads away from the paper
    place(p) { const { at, v } = spot(p), [x, y] = toScreen(at), [x2, y2] = toScreen([at[0] - v[0], at[1] - v[1]]), n = Math.hypot(x2 - x, y2 - y); return { x: x / size, y: y / size, dx: (x2 - x) / n, dy: (y2 - y) / n }; },
    // cut: the mark that was just made, so its scrap can fall
    show(next, isFolded, cut) {
      run = null; flat = false; flake = next; folded = isFolded; open = 0; loose = []; seen = 1; ghost = null; if (!size) return; paint();      // a movement that was still going on is over
      if (cut && !calm) { const [x, y] = toScreen(spot(cut.slice(0, 2)).at), line = outline(cut).map((q) => { const [a, c] = toScreen(q); return [a - x, c - y]; }); scraps.push({ x, y, line, born: now(), spin: (Math.random() - 0.5) * 7, push: cut[0] === 'a' ? -1 : 1 }); }
      tick();
    },
    sweep() { scraps = []; },                         // no scraps from the last snowflake on the next one
    ghost(mark) { if (mark === ghost) return; ghost = mark; if (!run) draw(); },
    // the extra fold closes (on) or opens again
    async fold(on) { if (calm || !size) { folded = on; draw(); return; } folded = flat = true; await play(0.55, (v) => { open = (on ? 1 - v : v) / 4.001; }); folded = on; flat = false; open = 0; draw(); },
    // folds the open paper until n folds are made, for the first lesson
    async foldTo(n) {
      const from = open, to = (OPENING.length - n) / OPENING.length;
      if (calm) { await play(0.25, (v) => { seen = 1 - v; }); open = to; await play(0.35, (v) => { seen = v; }); } else await play(1.1, (v) => { open = mix(from, to, ease(v)); });
      open = to; draw();
    },
    // opens the paper. onFold runs at every fold
    async open(onFold) {
      ghost = null; const n = list().length; let last = -1;
      if (calm) { await play(0.35, (v) => { seen = 1 - v; }); open = 1; await play(0.6, (v) => { seen = v; }); onFold(0, 1); return; }
      await play(n * EACH, (v) => { open = v; const i = Math.min(n - 1, Math.floor(v * n)); if (i !== last) { last = i; onFold(i, n); } });
    },
    async close() { loose = []; if (calm) { open = 0; seen = 1; draw(); return; } await play(0.6, (v) => { open = 1 - ease(v); }); open = 0; draw(); },
    opened() { open = 1; loose = []; seen = 1; draw(); },
    async apart() {
      loose = pieces(sheet(flake, 200)); if (loose.length < 2) loose = []; const t = now(); loose.forEach((o) => { o.born = t + (o.stays ? 0 : Math.random() * 0.7); });
      if (calm) { loose = loose.filter((o) => o.stays); draw(); return; } await play(3, () => {});
    },
  };
}

// the separate pieces of a sheet, found by filling
function pieces(img) {
  const w = img.width, px = img.getContext('2d').getImageData(0, 0, w, w), a = px.data, seen = new Uint8Array(w * w), out = [], middle = (w >> 1) * w + (w >> 1), full = (w - 8) / 0.94, off = (full - w) / 2;
  for (let s = 0; s < w * w; s++) {
    if (seen[s] || a[s * 4 + 3] < 128) continue; const all = [s], todo = [s]; seen[s] = 1; let x0 = w, x1 = 0, y0 = w, y1 = 0;
    while (todo.length) { const q = todo.pop(), x = q % w, y = (q / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const n of [q + 1, q - 1, q + w, q - w]) if (n >= 0 && n < w * w && !seen[n] && a[n * 4 + 3] >= 128) { seen[n] = 1; all.push(n); todo.push(n); } }
    if (all.length < 12) continue; const c = canvasOf(x1 - x0 + 1, y1 - y0 + 1), g = c.getContext('2d'), d = g.createImageData(c.width, c.height);
    for (const q of all) { const i = (((q / w) | 0) - y0) * c.width + (q % w) - x0; for (let k = 0; k < 4; k++) d.data[i * 4 + k] = a[q * 4 + k]; } g.putImageData(d, 0, 0);
    out.push({ img: c, x: off + (x0 + x1 + 1) / 2, y: off + (y0 + y1 + 1) / 2, of: full, stays: all.includes(middle), spin: (Math.random() - 0.5) * 2.4, sway: Math.random() * 6 });
  }
  return out;
}

// The finished snowflake people try to copy. lines: shows which piece of it the folded paper is. glow: a cut whose holes light up
export function drawGoal(canvas, flake, lines, glow) {
  const s = canvas.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1); if (!s) return; canvas.width = canvas.height = Math.round(s * dpr);
  const g = canvas.getContext('2d'), r = s * 0.47 * dpr, m = canvas.width / 2, img = sheet(flake, r); g.shadowColor = 'rgb(2 5 14 / .6)'; g.shadowBlur = 22 * dpr; g.shadowOffsetY = 9 * dpr; g.drawImage(img, m - img.width / 2, m - img.height / 2);
  g.shadowColor = 'transparent'; g.setTransform(0, -r, r, 0, m, m);
  if (glow) { g.save(); trace(g, star); g.clip(); g.fillStyle = 'rgb(240 150 70 / .85)'; for (const line of holes(glow)) { trace(g, line); g.fill(); } g.restore(); }
  if (!lines) return; trace(g, [[0, 0], POINT, CORNER]); g.fillStyle = 'rgb(233 142 62 / .3)'; g.fill(); g.lineWidth = 0.014; g.strokeStyle = '#c05f25'; g.stroke();
}

// A picture to send: the question, never the answer
export async function picture(flake, { title, line, from, site }) {
  const W = 1080, H = 1350, c = canvasOf(W, H), g = c.getContext('2d'); await Promise.all(['200 84px Spectral', 'italic 300 42px Spectral'].map((f) => document.fonts.load(f).catch(() => {})));
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0a1430'); sky.addColorStop(0.6, '#1a2b58'); sky.addColorStop(1, '#33447a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const warm = g.createRadialGradient(W / 2, 560, 40, W / 2, 560, 620); for (const [at, a] of [[0, 0.62], [0.35, 0.46], [0.7, 0.14], [1, 0]]) warm.addColorStop(at, `rgb(232 138 66 / ${a})`); g.globalCompositeOperation = 'lighter'; g.fillStyle = warm; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  const r = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }, small = sheet(flake, 60, { plain: true });
  for (let i = 0; i < 90; i++) { const s = 2 + r(i + 7) ** 3 * 7, y = r(i + 90) * H; if (y > 990 && y < 1320 && Math.abs(r(i) * W - W / 2) < 430) continue; g.globalAlpha = 0.2 + 0.5 * r(i + 40); g.fillStyle = '#fff'; g.beginPath(); g.arc(r(i) * W, y, s, 0, 7); g.fill(); }
  for (const [x, y, s, a] of [[120, 190, 74, 0.5], [970, 150, 58, 0.4], [70, 860, 60, 0.4], [1000, 930, 84, 0.5], [890, 1240, 56, 0.35]]) { g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate(x); g.drawImage(small, -s / 2, -s / 2, s, s); g.restore(); }
  g.globalAlpha = 1; const big = sheet(flake, 410); g.shadowColor = 'rgb(2 5 14 / .6)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.drawImage(big, W / 2 - big.width / 2, 545 - big.height / 2); g.shadowColor = 'transparent';
  g.textAlign = 'center'; g.fillStyle = '#f3ece0'; const write = (text, font, y) => { g.font = font; g.fillText(text, W / 2, y, W - 120); };
  write(title, '200 84px Spectral, Georgia, serif', 1090); write(line, 'italic 300 42px Spectral, Georgia, serif', 1160); if (from) write(from, '300 38px Spectral, Georgia, serif', 1226); if (site) { g.globalAlpha = 0.75; write(site, '300 32px Spectral, Georgia, serif', 1296); }
  return new Promise((done) => c.toBlob(done, 'image/png'));
}
