// Everything here is painted with a 2D canvas brush once, then used as a texture.
// Tree colours are not real colours. They are instructions for the tree shader:
//   red = snow, green = how bright the needles are, blue = which way the branch faces
import * as THREE from 'three';
import { rng } from './world.js';

export function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
const data = (snow, shade, side) => `rgb(${(snow * 255) | 0},${(shade * 255) | 0},${(side * 255) | 0})`;

function trunk(g, x, y0, y1, w0, w1, r, wobble = 0) {
  const n = 26, pts = [];
  for (let i = 0; i <= n; i++) { const f = i / n; pts.push([x + Math.sin(f * 5 + wobble) * w0 * 0.35 * wobble, y0 + (y1 - y0) * f, w0 + (w1 - w0) * f]); }
  g.fillStyle = data(0, 0.2, 0.5); g.beginPath();
  pts.forEach(([a, b, w], i) => (i ? g.lineTo(a - w / 2, b) : g.moveTo(a - w / 2, b)));
  pts.reverse().forEach(([a, b, w]) => g.lineTo(a + w / 2, b)); g.fill(); pts.reverse();
  g.lineCap = 'round';
  for (let i = 0; i < n * w0 * 0.5; i++) {                       // bark
    const p = pts[(r() * n) | 0], u = r() - 0.5, len = Math.abs(y1 - y0) / n * (0.5 + r() * 1.6);
    g.strokeStyle = data(0, 0.08 + r() * 0.5, 0.5 + u * 0.95); g.lineWidth = 0.6 + r() * w0 * 0.09;
    g.beginPath(); g.moveTo(p[0] + u * p[2] * 0.9, p[1]); g.lineTo(p[0] + u * p[2] * 0.9 + (r() - 0.5) * 2, p[1] - len); g.stroke();
  }
  return pts;
}

function spruce(g, W, H, seed, { levels = 34, low = 0.13, snow = 0.6, wide = 0.45, needle = 1 } = {}) {
  const r = rng(seed), cx = W / 2, k = W / 512;
  trunk(g, cx, H, H * 0.03, W * 0.042, W * 0.004, r);
  g.lineCap = 'round';
  for (let i = 0; i < levels; i++) {
    const f = i / (levels - 1), y = H * (1 - low) * (1 - f) + H * 0.02 + (r() - 0.5) * H * 0.012;
    const L = W * wide * Math.pow(1 - f, 0.82) * (0.72 + r() * 0.4) + W * 0.016;
    const n = 4 + Math.round((1 - f) * 5), list = [];
    for (let j = 0; j < n; j++) list.push((j / (n - 1)) * 2 - 1 + (r() - 0.5) * 0.35);
    list.sort((a, b) => Math.abs(b) - Math.abs(a));
    for (const s of list) {
      const len = L * (0.8 + r() * 0.35), dx = Math.max(-1, Math.min(1, s)) * len, front = 1 - Math.min(1, Math.abs(s));
      const x0 = cx, y0 = y - len * 0.05, x1 = cx + dx, y1 = y + len * (0.24 + front * 0.3) + r() * H * 0.008;
      const mx = (x0 + x1) / 2, my = y0 + (y1 - y0) * 0.28;
      const at = (e) => [(1 - e) ** 2 * x0 + 2 * (1 - e) * e * mx + e * e * x1, (1 - e) ** 2 * y0 + 2 * (1 - e) * e * my + e * e * y1 - Math.max(0, e - 0.75) * len * 0.12];
      const m = Math.round((8 + len / (7 * k)) * needle);
      for (let q = 0; q <= m; q++) {                               // hanging needles
        const e = q / m, [px, py] = at(e), drop = len * (0.2 - e * 0.09) * (0.6 + r() * 0.7) + 3 * k;
        g.strokeStyle = data(0, 0.1 + r() * 0.45 + e * 0.25, 0.5 + s * 0.42 + (r() - 0.5) * 0.15);
        g.lineWidth = (1.4 + r() * 2.6) * k;
        g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + dx * 0.05 + (r() - 0.5) * 5 * k, py + drop * 0.5, px + dx * 0.07 + (r() - 0.5) * 9 * k, py + drop); g.stroke();
      }
      if (r() < snow + 0.2) {                                      // snow lying along the branch
        const a = 0.18 + r() * 0.25, b = Math.min(1, a + 0.35 + r() * 0.5), z = Math.max(4, Math.round((b - a) * len / (5 * k)));
        for (let q = 0; q <= z; q++) {
          const [px, py] = at(a + (b - a) * q / z), t = Math.sin(Math.PI * (q + 0.5) / (z + 1));
          const rad = (1.2 + t * (2.6 + r() * 3.4)) * k * (0.55 + (1 - f) * 0.6);
          g.fillStyle = data(0.72 + r() * 0.28, 0.75 + r() * 0.25, 0.5 + s * 0.4);
          g.beginPath(); g.ellipse(px + (r() - 0.5) * 3 * k, py - rad * 0.35, rad * 1.7, rad * 0.8, Math.atan2(y1 - y0, dx) * 0.5, 0, 7); g.fill();
        }
      }
    }
  }
}

function bareTrunk(g, W, H, seed) {
  const r = rng(seed), pts = trunk(g, W / 2, H, 0, W * 0.2, W * 0.13, r, 0.25);
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const p = pts[(4 + r() * 20) | 0], s = r() < 0.5 ? -1 : 1, l = W * (0.08 + r() * 0.26);
    g.strokeStyle = data(0, 0.2, 0.5 + s * 0.3); g.lineWidth = 2 + r() * 5;
    g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + s * l * 0.6, p[1] - l * 0.05, p[0] + s * l, p[1] + l * (0.1 + r() * 0.3)); g.stroke();
    g.strokeStyle = data(0.9, 0.9, 0.5 + s * 0.3); g.lineWidth = 2;
    g.beginPath(); g.moveTo(p[0] + s * W * 0.07, p[1] - 3); g.quadraticCurveTo(p[0] + s * l * 0.6, p[1] - l * 0.05 - 3, p[0] + s * l * 0.9, p[1] + l * 0.1); g.stroke();
  }
  for (let i = 0; i < 230; i++) {                                  // snow blown against one side
    const p = pts[(r() * 26) | 0], u = -0.5 + Math.pow(r(), 2.4) * 0.5;
    g.fillStyle = data(0.65 + r() * 0.35, 0.8, 0.2); g.beginPath();
    g.ellipse(p[0] + u * p[2] * 0.96, p[1] + r() * H / 26, 1.5 + r() * 5, 3 + r() * 12, 0, 0, 7); g.fill();
  }
}

const texture = (c) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
};

// Four trees side by side: three spruces and one bare trunk
export function paintForest() {
  const W = 512, H = 1024, [c, g] = canvas(W * 4, H);
  [11, 27, 43].forEach((seed, i) => {
    g.save(); g.beginPath(); g.rect(i * W, 0, W, H); g.clip(); g.translate(i * W, 0);
    spruce(g, W, H, seed, [{}, { low: 0.24, wide: 0.36, levels: 30 }, { low: 0.06, wide: 0.47, snow: 0.8 }][i]); g.restore();
  });
  g.save(); g.translate(3 * W, 0); bareTrunk(g, W, H, 5); g.restore();
  return texture(c);
}

// The old wishing tree: a short heavy trunk, wide twisting limbs, snow lying on the branches.
// spots are places under the branches where a wish can hang, ordered so that any number of them looks evenly spread.
export function paintWishTree() {
  const S = 1280, [c, g] = canvas(S, S), r = rng(23), parts = [], ends = [];
  // the tree grows as a list of short pieces first, so it can be fitted to the canvas before painting
  function limb(x, y, a, len, w, depth) {
    const n = Math.max(3, Math.round(len / 0.02)), bend = (r() - 0.5) * 1.0; let px = x, py = y;
    for (let i = 1; i <= n; i++) {
      const e = i / n; a += bend / n + (r() - 0.5) * 0.2; if (depth) a += (Math.sin(a) > -0.1 ? -0.10 : 0);      // tips turn up again
      const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n, ww = w * (1 - e * 0.42);
      parts.push([px, py, nx, ny, ww, depth, a]); if (depth >= 2 || (depth === 1 && e > 0.45)) ends.push([nx, ny + ww * 0.5]);
      if (depth && depth < 4 && i > 1 && i < n && r() < 0.24) limb(nx, ny, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.55), len * (0.42 + r() * 0.25), ww * 0.5, depth + 1);
      px = nx; py = ny;
    }
    if (depth && depth < 5) for (const side of [-1, 1]) if (depth < 4 || r() < 0.6) limb(px, py, a + side * (0.25 + r() * 0.4), len * (0.6 + r() * 0.22), w * 0.55, depth + 1);
    return [px, py];
  }
  const [x, y] = limb(0, 0, -Math.PI / 2 + 0.06, 0.25, 0.085, 0);
  for (const [a, len, w] of [[-2.95, 0.21, 0.036], [-2.45, 0.22, 0.044], [-1.85, 0.21, 0.050], [-1.25, 0.22, 0.046], [-0.68, 0.22, 0.044], [-0.2, 0.20, 0.034]]) limb(x + Math.cos(a) * 0.006, y + 0.018, a, len, w, 1);
  const xs = parts.map((p) => p[2]), top = Math.min(...parts.map((p) => p[3])), left = Math.min(...xs), right = Math.max(...xs), k = Math.min(0.94 / (right - left), 0.95 / -top) * S, ox = S / 2 - ((left + right) / 2) * k, oy = S * 0.985;
  const X = (v) => ox + v * k, Y = (v) => oy + v * k;

  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {             // roots
    g.strokeStyle = data(0, 0.12 + r() * 0.15, 0.5 + s * 0.2); g.lineWidth = k * (0.03 - i * 0.006); g.beginPath(); g.moveTo(X(s * 0.012 * i), Y(-0.045)); g.quadraticCurveTo(X(s * 0.05), Y(-0.02), X(s * (0.075 + i * 0.022)), Y(0.012)); g.stroke();
  }
  for (const [x0, y0, x1, y1, w0, , a] of parts) {
    const w = Math.max(2.2, w0 * k); g.strokeStyle = data(0, 0.10 + r() * 0.16, 0.5); g.lineWidth = w; g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke();
    for (let q = 0; q < w / 5; q++) {                              // bark
      const u = (r() - 0.5) * 0.9, bx = -Math.sin(a) * w * u, by = Math.cos(a) * w * u;
      g.strokeStyle = data(0, 0.12 + r() * 0.75, 0.5 + (bx / w) * 0.95); g.lineWidth = 0.8 + r() * w * 0.07; g.beginPath(); g.moveTo(X(x0) + bx, Y(y0) + by); g.lineTo(X(x1) + bx * 0.95, Y(y1) + by * 0.95); g.stroke();
    }
  }
  for (const [x0, y0, x1, y1, w0, depth, a] of parts) {            // snow, only where a branch is flat enough to hold it
    const flat = Math.abs(Math.cos(a)); if (!depth || flat < 0.45 || r() > 0.35 + flat * 0.45) continue; const w = Math.max(2.2, w0 * k);
    g.fillStyle = data(0.62 + r() * 0.3, 0.7 + r() * 0.25, 0.5 + (r() - 0.5) * 0.3); g.beginPath(); g.ellipse(X((x0 + x1) / 2), Y((y0 + y1) / 2) - w * 0.42, Math.hypot(x1 - x0, y1 - y0) * k * 0.7, Math.max(1.3, w * 0.26) * (0.7 + r() * 0.5), Math.atan2(y1 - y0, x1 - x0), 0, 7); g.fill();
  }

  const free = ends.map(([ex, ey]) => [X(ex), Y(ey)]).filter(([, ey]) => ey < S * 0.76), spots = [free[Math.floor(free.length * 0.4)]], far = free.map(() => Infinity);
  while (spots.length < 78) {
    const [lx, ly] = spots[spots.length - 1]; let best = 0;
    free.forEach(([ex, ey], i) => { far[i] = Math.min(far[i], Math.hypot(ex - lx, ey - ly)); if (far[i] > far[best]) best = i; });
    if (far[best] < S * 0.03) break; spots.push(free[best]);
  }
  return { texture: texture(c), spots: spots.map(([ex, ey]) => [ex / S - 0.5, 1 - ey / S]) };
}

export function softDot(size = 128, power = 2) {
  const [c, g] = canvas(size, size), im = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2), i = (y * size + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * Math.pow(Math.max(0, 1 - d), power);
  }
  g.putImageData(im, 0, 0); return texture(c);
}
