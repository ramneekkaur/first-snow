// The walker, painted frame by frame from behind, and the lantern with its glow.
import * as THREE from 'three';
import { common } from '../shaders/common.js';
import { canvas, softDot } from '../paint.js';
import { APART, feetAt } from '../timeline.js';

const CW = 460, CH = 674, UNIT = 300;                 // canvas size, pixels per metre
export const FIG = { w: CW / UNIT, h: CH / UNIT, foot: 0.2 };
const HAND = { x: 0.40, y: 0.93 };                    // where the lantern hangs from
const mix = (a, b, t) => a + (b - a) * t;
export const handAt = (lift) => ({ x: mix(HAND.x, 0.47, lift), y: mix(HAND.y, 1.31, lift) });   // lift: 1 = arm raised to the post

// scarf colours: shadow, tail, wrap, light edge, fold
const SCARF = {
  red: ['#5c1420', '#8a2130', '#7d1c2b', '#a8323f', '#551120'],
  gold: ['#6b4410', '#b57a1e', '#a56c18', '#d39a3a', '#5f3b0c'],
  green: ['#123a2a', '#23684a', '#1d5a40', '#3b8a66', '#0f3022'],
  blue: ['#101f4a', '#1f418f', '#1a377b', '#3a60b8', '#0c1a3d'],
  cream: ['#7d7466', '#cfc4b0', '#bdb19c', '#ece2cf', '#74695a'],
  pink: ['#80364a', '#dc7690', '#c86680', '#eb9cb0', '#6e2c3f'],
  peach: ['#80402c', '#dd8562', '#c97452', '#eaa585', '#6e3624'],
  mint: ['#2c6e50', '#7ddca8', '#6ac896', '#adf2cc', '#255d44'],
  sky: ['#2f7088', '#84d8f2', '#70c4e0', '#b8eefc', '#275f74'],
  lilac: ['#6a3a86', '#c88af0', '#b47adc', '#e2b8ff', '#5a3073'],
};

// The bones of one leg, seen by the camera. foot comes from feetAt() in timeline.js, see() turns a point in the world into a point on the walker's canvas.
const HIP = 0.86, BONE = 0.435, SINK = 0.035;         // height of the hip, length of thigh and shin, how deep a boot stands in the snow
function legOf(foot, see, bob) {
  const a = (foot.pitch * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), ball = [foot.z - 0.07, foot.up - SINK + 0.2 * Math.max(0, -s)];
  const on = (z, y) => [ball[0] + z * c - y * s, ball[1] + y * c + z * s];                          // a point on the boot, measured from the ball of the foot
  const ankle = on(0.13, 0.09), hip = [0, HIP + bob], d = Math.min(BONE * 1.998, Math.hypot(ankle[0] - hip[0], ankle[1] - hip[1])), dir = Math.atan2(ankle[0] - hip[0], hip[1] - ankle[1]);
  const bend = Math.acos(d / 2 / BONE), knee = [hip[0] + Math.sin(dir - bend) * BONE, hip[1] - Math.cos(dir - bend) * BONE];      // a knee bends forwards, away from the camera
  const x = foot.side * APART, at = ([z, y], dx = 0) => see(x + dx, y, z);
  return { ...foot, near: foot.z, hip: at(hip), knee: at(knee), ankle: at(ankle), heel: at(on(0.19, 0)), toe: at(on(-0.085, 0)), ground: at([foot.z + 0.12, 0]), k: at(ankle)[2] };
}
function drawLeg(g, o, shape, line, look) {
  const [kx, ky] = o.knee, [ax, ay] = o.ankle, [hx, hy] = o.heel, [tx, ty] = o.toe, k = o.k, sole = hy - ty;
  // trousers from the hip down under a shorter coat, otherwise only the shin
  if (look.hem > 0.45) shape(look.cloth, () => { const [x, y] = o.hip; g.moveTo(x - 0.084, y); g.lineTo(x + 0.084, y); g.quadraticCurveTo((x + kx) / 2 + 0.074 * k, (y + ky) / 2, kx + 0.06 * k, ky); g.lineTo(ax + 0.046 * k, ay); g.lineTo(ax - 0.046 * k, ay); g.lineTo(kx - 0.06 * k, ky); g.quadraticCurveTo((x + kx) / 2 - 0.074 * k, (y + ky) / 2, x - 0.084, y); });
  else shape(look.cloth, () => { g.moveTo(kx - 0.056 * k, ky + 0.12); g.lineTo(kx + 0.056 * k, ky + 0.12); g.lineTo(ax + 0.043 * k, ay); g.lineTo(ax - 0.043 * k, ay); });
  // the boot: its shaft follows the shin, the heel is round, and the sole shows when the heel comes up
  const n = Math.hypot(kx - ax, ky - ay) || 1, up = Math.min(0.15 * k, n * 0.75), cx = ax + ((kx - ax) / n) * up, cy = ay + ((ky - ay) / n) * up;
  if (sole > 0.012) {
    shape('#262a36', () => { g.moveTo(hx - 0.036 * k, hy); g.quadraticCurveTo(tx - 0.056 * k, (hy + ty) / 2, tx - 0.044 * k, ty + 0.012); g.quadraticCurveTo(tx, ty - 0.012, tx + 0.044 * k, ty + 0.012); g.quadraticCurveTo(tx + 0.056 * k, (hy + ty) / 2, hx + 0.036 * k, hy); });
    for (let i = 1; i < 6; i++) { const e = i / 6, y = hy + (ty - hy) * e, w = (0.03 + 0.012 * Math.sin(e * 3)) * k; line(i === 2 ? '#0d0f16' : '#59657e', i === 2 ? 0.012 : 0.0055, () => { g.moveTo(hx + (tx - hx) * e - w, y); g.lineTo(hx + (tx - hx) * e + w, y); }); }      // tread with snow in it
  }
  shape('#1a1518', () => { g.moveTo(cx - 0.05 * k, cy); g.lineTo(cx + 0.05 * k, cy); g.quadraticCurveTo(ax + 0.043 * k, ay + 0.02, ax + 0.046 * k, ay - 0.03 * k); g.quadraticCurveTo(hx + 0.05 * k, hy + 0.02, hx + 0.038 * k, hy); g.lineTo(hx - 0.038 * k, hy); g.quadraticCurveTo(hx - 0.05 * k, hy + 0.02, ax - 0.046 * k, ay - 0.03 * k); g.quadraticCurveTo(ax - 0.043 * k, ay + 0.02, cx - 0.05 * k, cy); });
  line('#0a090d', 0.012 * k, () => { g.moveTo(hx - 0.036 * k, hy + 0.012 * k); g.lineTo(hx + 0.036 * k, hy + 0.012 * k); });
  line('#39323a', 0.014 * k, () => { g.moveTo(cx - 0.048 * k, cy); g.quadraticCurveTo(cx, cy - 0.014 * k, cx + 0.048 * k, cy); });
  line('#2c262c', 0.006 * k, () => { g.moveTo(ax, cy - 0.012); g.lineTo(hx, hy + 0.03); });
  // snow in front of a boot that stands in it
  if (o.down) { const y = o.ground[1], r = 0.09 * k; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(hx - r, y + 0.006); g.quadraticCurveTo(hx - 0.03, y - 0.008, hx + 0.004, y + 0.004); g.quadraticCurveTo(hx + 0.03, y - 0.006, hx + r, y + 0.008); g.lineTo(hx + r, y - 0.09); g.lineTo(hx - r, y - 0.09); g.fill(); g.restore(); }
}

// The walkers people can choose from. All of them share the legs, arms, scarf and lantern, and a look adds what is different:
// hem: how far above the snow the coat ends. broad: extra width at the shoulders. neck: width of the scarf. cloth: colour of the legs
// coat: its outline. inside: its folds and seams. head: under the scarf. top: over the scarf. edge: the outline that catches the sunrise
// m is the moment: the canvas tools g, shape and line, how far the hem swings (hem, and hl, hr for its left and right corner), and the wind
const LOOKS = {
  hair: {
    hem: 0.39, broad: 0, neck: 1, cloth: '#0b0d14',
    coat({ g, hem, hl, hr }) {
      g.moveTo(-0.075, 1.455); g.quadraticCurveTo(-0.19, 1.43, -0.212, 1.33); g.quadraticCurveTo(-0.185, 1.16, -0.158, 1.04);
      g.bezierCurveTo(-0.185, 0.82, -0.235 + hem * 0.5, 0.6, -0.262 + hem, 0.38 + hl);
      g.quadraticCurveTo(-0.12 + hem, 0.345, hem, 0.362); g.quadraticCurveTo(0.13 + hem, 0.342, 0.262 + hem, 0.385 + hr);
      g.bezierCurveTo(0.235 + hem * 0.5, 0.6, 0.185, 0.82, 0.158, 1.04); g.quadraticCurveTo(0.185, 1.16, 0.212, 1.33); g.quadraticCurveTo(0.19, 1.43, 0.075, 1.455);
    },
    inside({ g, shape, line, hem }) {
      [[-0.17, 0.09], [-0.1, 0.05], [0.09, 0.05], [0.17, 0.09]].forEach(([x, w], i) => {   // folds of the skirt
        shape(i % 2 ? '#0e1322' : '#10162790', () => { g.moveTo(x * 0.55, 1.0); g.quadraticCurveTo(x * 0.9 + hem * 0.4, 0.7, x * 1.15 + hem - w * 0.35, 0.33); g.lineTo(x * 1.15 + hem + w * 0.4, 0.33); g.quadraticCurveTo(x * 0.95 + hem * 0.4, 0.7, x * 0.55, 1.0); });
      });
      line('#0a0e19', 0.007, () => { g.moveTo(0, 1.44); g.lineTo(0, 1.05); });
      line('#080b14', 0.013, () => { g.moveTo(0.002, 0.8); g.quadraticCurveTo(hem * 0.5, 0.6, hem * 1.1, 0.33); });
      shape('#262d45', () => g.roundRect(-0.115, 1.02, 0.23, 0.046, 0.012));                 // half belt
      for (const s of [-1, 1]) shape('#77694f', () => g.arc(s * 0.088, 1.043, 0.0105, 0, 7));
    },
    head({ g, shape, line, wind }) {
      shape('#160f10', () => { g.moveTo(-0.098, 1.62); g.bezierCurveTo(-0.135, 1.5, -0.12 + wind * 0.01, 1.36, -0.085 + wind * 0.02, 1.235); g.quadraticCurveTo(wind * 0.02, 1.19, 0.08 + wind * 0.02, 1.245); g.bezierCurveTo(0.12 + wind * 0.01, 1.37, 0.135, 1.5, 0.098, 1.62); });
      for (let i = -3; i <= 3; i++) line(i % 2 ? '#2c1e1b' : '#221716', 0.007, () => { g.moveTo(i * 0.026, 1.6); g.quadraticCurveTo(i * 0.034, 1.42, i * 0.024 + wind * 0.02, 1.24); });
    },
    top({ g, shape, line }) {
      shape('#4a4d58', () => { g.moveTo(-0.116, 1.6); g.bezierCurveTo(-0.128, 1.73, -0.092, 1.792, -0.034, 1.818); g.bezierCurveTo(-0.012, 1.832, 0.014, 1.832, 0.036, 1.818); g.bezierCurveTo(0.092, 1.792, 0.128, 1.73, 0.116, 1.6); g.quadraticCurveTo(0, 1.56, -0.116, 1.6); });
      for (let i = -4; i <= 4; i++) line('#343742', 0.007, () => { g.moveTo(i * 0.026, 1.62); g.bezierCurveTo(i * 0.031, 1.72, i * 0.022, 1.79, i * 0.004, 1.826); });
      shape('#5b5f6c', () => { g.moveTo(-0.12, 1.578); g.quadraticCurveTo(-0.13, 1.615, -0.119, 1.645); g.quadraticCurveTo(0, 1.6, 0.119, 1.645); g.quadraticCurveTo(0.13, 1.615, 0.12, 1.578); g.quadraticCurveTo(0, 1.535, -0.12, 1.578); });
    },
    edge({ g, line, hem }, sun) {
      line(`rgba(255,190,120,${0.95 * sun})`, 0.034, () => { g.moveTo(0.262 + hem, 0.385); g.bezierCurveTo(0.235, 0.6, 0.185, 0.82, 0.158, 1.04); g.quadraticCurveTo(0.185, 1.16, 0.212, 1.33); g.quadraticCurveTo(0.19, 1.43, 0.09, 1.455); });
      line(`rgba(255,205,140,${0.95 * sun})`, 0.026, () => { g.moveTo(0.116, 1.57); g.bezierCurveTo(0.128, 1.77, 0.06, 1.822, -0.03, 1.82); });
    },
  },
  hood: {
    hem: 0.54, broad: 0.014, neck: 1.2, cloth: '#11141d',
    coat({ g, hem, hl, hr }) {
      const h = hem * 0.7;
      g.moveTo(-0.08, 1.455); g.quadraticCurveTo(-0.2, 1.435, -0.226, 1.335); g.quadraticCurveTo(-0.212, 1.16, -0.2, 1.0);
      g.bezierCurveTo(-0.202, 0.85, -0.214 + h * 0.5, 0.68, -0.224 + h, 0.53 + hl);
      g.quadraticCurveTo(-0.11 + h, 0.504, h, 0.518); g.quadraticCurveTo(0.11 + h, 0.502, 0.224 + h, 0.534 + hr);
      g.bezierCurveTo(0.214 + h * 0.5, 0.68, 0.202, 0.85, 0.2, 1.0); g.quadraticCurveTo(0.212, 1.16, 0.226, 1.335); g.quadraticCurveTo(0.2, 1.435, 0.08, 1.455);
    },
    inside({ g, shape, line, hem }) {
      const h = hem * 0.7;
      for (const [x, w] of [[-0.13, 0.05], [0.125, 0.055]]) shape('#0f1424', () => { g.moveTo(x, 1.16); g.quadraticCurveTo(x * 1.02 + h * 0.3, 0.8, x * 1.08 + h - w * 0.5, 0.48); g.lineTo(x * 1.08 + h + w * 0.5, 0.48); g.quadraticCurveTo(x * 1.1 + h * 0.3, 0.8, x, 1.16); });
      line('#0a0e19', 0.007, () => { g.moveTo(-0.25, 1.245); g.quadraticCurveTo(0, 1.21, 0.25, 1.245); });            // seams across the shoulders and down the back
      line('#0a0e19', 0.006, () => { g.moveTo(0, 1.227); g.quadraticCurveTo(h * 0.3, 0.85, h, 0.5); });
      line('#080b14', 0.013, () => { g.moveTo(h * 0.6, 0.7); g.lineTo(h * 1.05, 0.48); });
      line('#2a3049', 0.006, () => { g.moveTo(-0.24 + h, 0.565); g.quadraticCurveTo(h, 0.54, 0.24 + h, 0.568); });
    },
    head({ g, shape, line, wind }) {
      const w = wind * 0.008, c = g.createLinearGradient(-0.15, 0, 0.15, 0); c.addColorStop(0, '#2a3452'); c.addColorStop(0.5, '#1f2741'); c.addColorStop(1, '#313955');
      const rim = (e) => { const a = Math.PI * (1.12 - e * 1.24), up = Math.sin(a); return [Math.cos(a) * 0.144 + w * up, 1.665 + up * (up > 0 ? 0.168 : 0.42), a]; };      // around the hood, from the left side of the neck to the right
      line('#a58a66', 0.06, () => { for (let i = 0; i <= 30; i++) g.lineTo(...rim(i / 30).slice(0, 2)); });
      for (let i = 0; i <= 120; i++) {                                                          // its fluffy edge
        const [x, y, a] = rim(i / 120), r = 0.03 + 0.009 * Math.sin(i * 2.4) + 0.005 * Math.sin(i * 5.1), d = a + 0.5 * Math.sin(i * 1.7);
        line(['#cdb28a', '#8f7859', '#dcc39c', '#b0946d'][i % 4], 0.007, () => { g.moveTo(x, y); g.lineTo(x + Math.cos(d) * r + wind * 0.004, y + Math.sin(d) * r); });
      }
      shape('#1a2138', () => { g.moveTo(-0.15, 1.44); g.quadraticCurveTo(-0.2, 1.4, -0.182, 1.362); g.quadraticCurveTo(0, 1.268, 0.182, 1.362); g.quadraticCurveTo(0.2, 1.4, 0.15, 1.44); });      // where it lies on the shoulders
      shape(c, () => {
        g.moveTo(-0.122, 1.44); g.bezierCurveTo(-0.118, 1.52, -0.142, 1.56, -0.14, 1.66); g.bezierCurveTo(-0.136, 1.77, -0.072 + w, 1.828, w, 1.83);
        g.bezierCurveTo(0.072 + w, 1.828, 0.136, 1.77, 0.14, 1.66); g.bezierCurveTo(0.142, 1.56, 0.118, 1.52, 0.122, 1.44);
      });
      line('#121930', 0.007, () => { g.moveTo(w, 1.828); g.bezierCurveTo(0.008 + w, 1.74, 0.004, 1.62, 0, 1.48); });
      for (const k of [-1, 1]) for (const [x, y, o] of [[0.094, 1.61, 0.022], [0.05, 1.575, 0.012]]) line('#141b30', 0.009, () => { g.moveTo(k * x, 1.49); g.quadraticCurveTo(k * (x + o * 0.4), 1.54, k * (x + o), y); });      // the cloth is gathered at the neck
    },
    top({ g, shape, wind }) { const w = wind * 0.008; shape('#aebcd6', () => { g.moveTo(-0.07 + w, 1.832); g.quadraticCurveTo(w, 1.878, 0.074 + w, 1.828); g.quadraticCurveTo(w, 1.846, -0.07 + w, 1.832); }); },      // a little snow
    edge({ g, line, hem, wind }, sun) {
      const h = hem * 0.7, w = wind * 0.008;
      line(`rgba(255,190,120,${0.95 * sun})`, 0.034, () => { g.moveTo(0.224 + h, 0.534); g.bezierCurveTo(0.214 + h * 0.5, 0.68, 0.202, 0.85, 0.2, 1.0); g.quadraticCurveTo(0.212, 1.16, 0.226, 1.335); g.quadraticCurveTo(0.2, 1.435, 0.12, 1.45); });
      line(`rgba(255,205,140,${0.95 * sun})`, 0.026, () => { g.moveTo(0.152, 1.55); g.bezierCurveTo(0.172, 1.72, 0.1 + w, 1.845, -0.03 + w, 1.846); });
    },
  },
};
export const hemOf = (look) => LOOKS[look].hem;

// look: one of LOOKS. scarf: its colours. phase: position in the step cycle. carry: is the lantern in hand. sun: 0 night, 1 morning light
// gust: strength of the wind gust. flame: how well the lantern burns
// feet: where the feet are, see: how the camera sees a point next to the walker
function drawWalker(g, look, scarf, phase, t, moving, carry, sun, swing, gust, flame, lift, feet, see) {
  const hand = handAt(lift), at = (x0, y0, x1, y1) => [mix(x0, x1, lift), mix(y0, y1, lift)];
  const S = Math.sin(phase), wind = Math.sin(t * 1.7) * 0.5 + Math.sin(t * 2.9 + 1) * 0.3 - gust * 1.6;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH);
  g.setTransform(UNIT, 0, 0, -UNIT, CW / 2 - 0.1 * UNIT, CH - FIG.foot * UNIT);
  g.lineCap = g.lineJoin = 'round';
  // the body is highest when one leg stands straight under it, lowest with both feet on the ground, and leans over the foot that carries it
  const bob = moving * (0.012 - 0.024 * Math.cos(phase) ** 2), lean = moving * -S * 0.014, stride = moving * Math.cos(phase);
  const shape = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
  const line = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };

  feet.map((o) => legOf(o, see, bob)).sort((a, b) => a.near - b.near).forEach((o) => drawLeg(g, o, shape, line, look));
  g.save(); g.translate(lean, bob);
  const hem = moving * -S * 0.02 + wind * 0.012, hl = stride * 0.012, hr = -stride * 0.012;      // the leg at the back pushes its side of the coat down

  const m = { g, shape, line, hem, hl, hr, wind }, b = look.broad, n = look.neck;

  // left arm
  const la = -moving * S * 0.012 + stride * 0.014, ly = 0.8 + 0.026 * stride ** 2 - 0.02 * stride;                  // it swings against the left leg
  shape('#141a2b', () => { g.moveTo(-0.17 - b, 1.37); g.quadraticCurveTo(-0.275 - b, 1.3, -0.285 - b + la * 0.4, 1.02); g.quadraticCurveTo(-0.29 - b + la, ly + 0.06, -0.262 - b + la, ly); g.lineTo(-0.195 - b + la, ly); g.quadraticCurveTo(-0.19, 1.0, -0.14, 1.18); });
  shape('#0a0c12', () => g.ellipse(-0.228 - b + la, ly - 0.025, 0.036, 0.048, 0, 0, 7));

  // coat
  const coat = () => look.coat(m);
  const cg = g.createLinearGradient(-0.27, 0, 0.27, 0); cg.addColorStop(0, '#1b2338'); cg.addColorStop(0.45, '#161c2e'); cg.addColorStop(1, '#242a40');
  shape(cg, coat);
  g.save(); g.beginPath(); coat(); g.clip(); look.inside(m); g.restore();

  // right arm and hand
  if (carry) {
    shape('#1b2236', () => { g.moveTo(0.12, 1.42); g.quadraticCurveTo(0.225 + b, 1.41, ...at(0.262 + b, 1.26, 0.29 + b, 1.33)); g.quadraticCurveTo(...at(0.305, 1.13, 0.36, 1.29), ...at(0.422, 1.005, 0.45, 1.385)); g.lineTo(...at(0.355, 0.955, 0.455, 1.3)); g.quadraticCurveTo(...at(0.24, 1.05, 0.33, 1.15), 0.175, 1.17); });
    shape('#0b0d14', () => g.ellipse(hand.x + 0.002, hand.y + 0.028, 0.036, 0.04, 0.4, 0, 7));
  } else {
    shape('#1b2236', () => { g.moveTo(0.17 + b, 1.37); g.quadraticCurveTo(0.275 + b, 1.3, 0.283 + b, 1.02); g.quadraticCurveTo(0.29 + b, 0.86, 0.262 + b, 0.8); g.lineTo(0.195 + b, 0.8); g.quadraticCurveTo(0.19, 1.0, 0.14, 1.18); });
    shape('#0a0c12', () => g.ellipse(0.23 + b, 0.775, 0.036, 0.048, 0, 0, 7));
  }

  // hair or hood, then the scarf, then the hat
  look.head(m);
  const tail = (o, c, w) => { g.strokeStyle = c; for (let i = 0; i < 16; i++) { const f = i / 16, f2 = (i + 1.4) / 16, p = (e) => [-0.09 - e * 0.36, 1.43 + o - e * 0.08 + Math.sin(e * 6 - t * 3.2) * 0.045 * e - e * e * 0.13 + gust * e * (0.17 + Math.sin(e * 5 - t * 13) * 0.05)]; g.lineWidth = w * (1 + f * 0.35); g.lineCap = 'butt'; g.beginPath(); g.moveTo(...p(f)); g.lineTo(...p(f2)); g.stroke(); } g.lineCap = 'round'; };
  tail(-0.012, scarf[0], 0.062); tail(0.004, scarf[1], 0.046);
  shape(scarf[2], () => { g.moveTo(-0.122 * n, 1.505); g.quadraticCurveTo(0, 1.44, 0.122 * n, 1.505); g.quadraticCurveTo(0.14 * n, 1.44, 0.112 * n, 1.405); g.quadraticCurveTo(0, 1.345, -0.112 * n, 1.405); g.quadraticCurveTo(-0.14 * n, 1.44, -0.122 * n, 1.505); });
  line(scarf[3], 0.012, () => { g.moveTo(-0.112 * n, 1.487); g.quadraticCurveTo(0, 1.425, 0.112 * n, 1.487); });
  line(scarf[4], 0.01, () => { g.moveTo(-0.115 * n, 1.44); g.quadraticCurveTo(0, 1.378, 0.115 * n, 1.44); });
  look.top(m);

  // snow that has settled on hat and shoulders
  for (const [x, y, w, a] of [[-0.165 - b, 1.405, 0.045, 0.6], [0.165 + b, 1.41, 0.045, -0.6]]) shape('#aebcd6', () => g.ellipse(x, y, w, 0.011, a, 0, 7));

  // light: cool from the sky on the left, warm from the lantern or the sun
  g.globalCompositeOperation = 'source-atop';
  const sky = g.createLinearGradient(-0.3, 0, -0.12, 0); sky.addColorStop(0, 'rgba(110,150,215,.38)'); sky.addColorStop(1, 'rgba(110,150,215,0)');
  g.fillStyle = sky; g.fillRect(-1, -0.2, 2, 2.4);
  if (sun < 1) {
    const [lx, ly] = carry ? [hand.x + 0.02, hand.y - 0.12] : [0.62, 0.12], q = g.createRadialGradient(lx, ly, 0.03, lx, ly, 0.72);
    q.addColorStop(0, `rgba(255,176,84,${0.95 * (1 - sun) * flame})`); q.addColorStop(0.35, `rgba(255,140,56,${0.42 * (1 - sun) * flame})`); q.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = q; g.fillRect(-1, -0.2, 2, 2.4);
  }
  if (sun > 0) {
    g.fillStyle = `rgba(14,14,30,${0.42 * sun})`; g.fillRect(-1, -0.2, 2, 2.4);
    look.edge(m, sun);
  }
  g.globalCompositeOperation = 'source-over';
  g.restore();
  if (carry) drawLantern(g, hand.x + lean, hand.y + bob, 1, (1 - sun * 0.75) * flame, swing);
}

// A small storm lantern hanging from (x, y)
function drawLantern(g, x, y, k, on, swing) {
  g.save(); g.translate(x, y); g.rotate(swing); g.scale(k, k); g.lineCap = 'round';
  const metal = '#1c1712', line = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); }, shape = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
  line(metal, 0.009, () => g.arc(0, -0.05, 0.05, 0.15, Math.PI - 0.15));
  shape(metal, () => { g.moveTo(-0.022, -0.045); g.lineTo(0.022, -0.045); g.lineTo(0.066, -0.092); g.lineTo(-0.066, -0.092); });
  const q = g.createLinearGradient(0, -0.09, 0, -0.245); q.addColorStop(0, `rgb(${120 + 100 * on},${72 + 60 * on},${50 + 10 * on})`); q.addColorStop(0.6, `rgb(${120 + 135 * on},${90 + 120 * on},${70 + 70 * on})`); q.addColorStop(1, `rgb(${110 + 130 * on},${70 + 70 * on},${50 + 10 * on})`);
  shape(q, () => { g.moveTo(-0.052, -0.09); g.lineTo(0.052, -0.09); g.lineTo(0.058, -0.24); g.lineTo(-0.058, -0.24); });
  shape(`rgba(255,250,225,${on})`, () => { g.moveTo(0, -0.12); g.bezierCurveTo(0.03, -0.17, 0.024, -0.215, 0, -0.22); g.bezierCurveTo(-0.024, -0.215, -0.03, -0.17, 0, -0.12); });
  for (const s of [-1, 1]) line(metal, 0.009, () => { g.moveTo(s * 0.054, -0.09); g.lineTo(s * 0.061, -0.245); });
  line(metal, 0.005, () => { g.moveTo(-0.02, -0.09); g.lineTo(-0.022, -0.24); }); line(metal, 0.005, () => { g.moveTo(0.02, -0.09); g.lineTo(0.022, -0.24); });
  shape(metal, () => g.roundRect(-0.072, -0.272, 0.144, 0.034, 0.008));
  g.restore();
}

// A small picture of a walker standing still, for the people who choose one. c: a canvas
export function portrait(c, look, scarf) {
  const [all, g] = canvas(CW, CH); c.width = 380; c.height = 612;
  drawWalker(g, LOOKS[look], SCARF[scarf], 0, 1.2, 0, true, 0, 0.04, 0, 1, 0, feetAt(0, true), (x, y) => [x, y + 0.03, 1]);
  c.getContext('2d').drawImage(all, -10, -34);
}

// The old post by the path. lit: is its lantern burning. near: light from the walker's own lantern
export const HOOK = { x: -0.34, y: 1.56 };            // where its lantern hangs, measured from the foot of the post
const PW = 420, PH = 640, PU = 290;
function drawPost(g, lit, near, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH); g.setTransform(PU, 0, 0, -PU, PW * 0.62, PH - 0.1 * PU); g.lineCap = g.lineJoin = 'round';
  const line = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); }, shape = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
  line('#1f1a1c', 0.045, () => { g.moveTo(0.03, 1.68); g.lineTo(HOOK.x - 0.06, 1.7); });                 // arm and brace
  line('#1f1a1c', 0.03, () => { g.moveTo(0, 1.38); g.lineTo(-0.2, 1.67); });
  shape('#2a2224', () => { g.moveTo(-0.055, 0); g.lineTo(-0.045, 1.86); g.lineTo(0.04, 1.89); g.lineTo(0.06, 0); });
  for (let i = 0; i < 9; i++) line(i % 2 ? '#161214' : '#3b3031', 0.006, () => { const x = -0.04 + i * 0.0105, a = (i * 0.37) % 1; g.moveTo(x, a); g.quadraticCurveTo(x + 0.006, a + 0.3, x, a + 0.45 + (i % 3) * 0.15); });
  line('#15110f', 0.008, () => { g.moveTo(HOOK.x, 1.69); g.lineTo(HOOK.x, HOOK.y - 0.01); });
  const snow = '#aebcd6';
  shape(snow, () => { g.moveTo(-0.07, 1.865); g.quadraticCurveTo(-0.05, 1.96, 0.005, 1.955); g.quadraticCurveTo(0.065, 1.95, 0.065, 1.88); g.quadraticCurveTo(0, 1.85, -0.07, 1.865); });
  shape(snow, () => { g.moveTo(-0.05, 1.7); g.quadraticCurveTo(-0.2, 1.77, HOOK.x - 0.07, 1.725); g.quadraticCurveTo(HOOK.x - 0.09, 1.7, HOOK.x - 0.05, 1.708); g.lineTo(-0.05, 1.695); });
  shape(snow, () => { g.moveTo(-0.17, -0.04); g.quadraticCurveTo(-0.09, 0.1, 0.0, 0.09); g.quadraticCurveTo(0.12, 0.09, 0.19, -0.04); });
  g.globalCompositeOperation = 'source-atop';                                                       // warm light on the wood
  const q = g.createRadialGradient(HOOK.x, HOOK.y - 0.17, 0.03, HOOK.x, HOOK.y - 0.17, 0.95), a = Math.min(1, near * 0.45 + lit * 0.7);
  q.addColorStop(0, `rgba(255,176,84,${0.95 * a})`); q.addColorStop(0.35, `rgba(255,140,56,${0.42 * a})`); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(-2, -1, 4, 4);
  g.globalCompositeOperation = 'source-over';
  drawLantern(g, HOOK.x, HOOK.y, 1, lit, Math.sin(t * 1.1) * 0.03);
  shape(snow, () => g.ellipse(HOOK.x, HOOK.y - 0.05, 0.03 * (1 - lit), 0.012 * (1 - lit), 0, 0, 7));    // a little snow, gone once it burns
}

export function createWalker(U, scarf) {
  let look = 'hair';
  const [c, g] = canvas(CW, CH), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const card = `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`;
  const material = (map) => new THREE.ShaderMaterial({
    uniforms: { ...U, tMap: { value: map }, uLift: { value: 1 } }, transparent: true, vertexShader: card,
    fragmentShader: `${common} varying vec2 vUv; varying vec3 vP; uniform sampler2D tMap; uniform float uLift;
      void main(){ vec4 t = texture2D(tMap, vUv); if(t.a < .02) discard; float hot = smoothstep(.45,.95,t.r)*step(t.b,t.r);
        vec3 c = t.rgb*(uAmb*4.2+vec3(.10))+t.rgb*hot*vec3(1.5,1.15,.8)*uLift; gl_FragColor = vec4(mist(c, vP), t.a); }`,
  });
  const body = new THREE.Mesh(new THREE.PlaneGeometry(FIG.w, FIG.h, 1, 12), material(tex)); body.renderOrder = 5;
  // the walker is a flat picture, so the snow nearer to the camera would hide the boot at the back. Only the depth of the legs comes forward
  body.material.vertexShader = card.replace(/}\s*$/, `float near = .7*(1.-smoothstep(${(FIG.foot + 0.25).toFixed(2)}, ${(FIG.foot + 0.6).toFixed(2)}, uv.y*${FIG.h.toFixed(3)})); vec4 q = projectionMatrix*(viewMatrix*vec4(vP,1.)+vec4(0.,0.,near,0.)); gl_Position.z = q.z/q.w*gl_Position.w; }`);

  // the lantern on its own, standing in the snow
  const [lc, lg] = canvas(256, 420); lg.setTransform(1400, 0, 0, -1400, 128, 16); drawLantern(lg, 0, 0, 1, 1, 0);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(256 / 1400 * 1.25, 420 / 1400 * 1.25), material(lt)); lamp.renderOrder = 7;

  const [pc, pg] = canvas(PW, PH), pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.generateMipmaps = false; pt.minFilter = THREE.LinearFilter;
  const post = new THREE.Mesh(new THREE.PlaneGeometry(PW / PU, PH / PU), material(pt)); post.renderOrder = 4;
  post.place = (x, y, z) => post.position.set(x - 0.12 * PW / PU, y + PH / PU / 2 - 0.1, z);

  const glowMat = (map, push) => new THREE.ShaderMaterial({
    uniforms: { ...U, tMap: { value: map }, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec4 mv = viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); mv.xy += position.xy*vec2(length(modelMatrix[0].xyz)); mv.z += ${push.toFixed(2)}; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `${common} varying vec2 vUv; uniform sampler2D tMap; uniform float uA;
      void main(){ float a = texture2D(tMap, vUv).a; float n = .75+.5*fbm(vUv*5.+vec2(uTime*.06,-uTime*.03)); gl_FragColor = vec4(uLc*a*n*uA, 1.); }`,
  });
  const plane = new THREE.PlaneGeometry(1, 1);
  const halo = new THREE.Mesh(plane, glowMat(softDot(128, 2.6), -0.35)), core = new THREE.Mesh(plane, glowMat(softDot(64, 1.6), 0.3));
  halo.scale.setScalar(5.2); core.scale.setScalar(0.34); halo.renderOrder = 4.5; core.renderOrder = 9;
  halo.frustumCulled = core.frustumCulled = false;

  // the glow of the lantern on the post
  const halo2 = halo.clone(), core2 = core.clone();
  for (const m of [halo2, core2]) { m.material = m.material.clone(); m.material.uniforms = { ...(m === halo2 ? halo : core).material.uniforms, uA: { value: 0 } }; }

  return {
    body, lamp, halo, core, post, halo2, core2,
    wear(o) { look = o; U.uHem.value = hemOf(o); },
    draw(...a) { drawWalker(g, LOOKS[look], SCARF[scarf], ...a); tex.needsUpdate = true; },
    drawPost(...a) { drawPost(pg, ...a); pt.needsUpdate = true; },
  };
}
