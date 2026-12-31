// The edit: when each shot starts, where the camera is, and how the light changes.
import { groundY, pathX, CLEARING, POST, RIDGE_X, ridgeY, TREE } from './world.js';
import { personal } from './personal.js';

export const MORNING = 42;      // the valley shot starts here, everything about the sunrise is counted from it
export const END = personal.from ? 62.8 : 59;          // the credit fades in here and the last shot keeps moving
const FADE = 0.9;               // seconds of fade on each side of a cut

const ease = (x) => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;
export const ramp = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

const WALK = 1.05;              // metres per second
export const STEP = 0.62;       // metres per step
export const APART = 0.088;     // how far each foot is from the line the walker walks on

// metres walked after s seconds, easing out to a stop (or, backwards, easing into a walk)
const stopping = (s, until, ease) => (s < until - ease ? s : s < until ? s - (s - until + ease) ** 2 / (2 * ease) : until - ease / 2) * WALK;
const setOff = (s, ease) => (s <= 0 ? 0 : s < ease ? (s * s) / (2 * ease) : s - ease / 2) * WALK;

export const SHOTS = [
  {
    name: 'forest', from: 0, to: 10,
    walkerZ: (t) => -16 - t * WALK,
    camera(t, tall) {
      const u = t / 10, x = pathX(8) - 1.5;
      return {
        pos: [x + mix(0, 0.9, u), groundY(x, 8) + mix(2.3, 1.75, ease(u)), mix(9, 5.4, u)],
        look: [pathX(-18) + mix(-1.4, -0.3, ease(u)) - (tall ? 0 : 2.6), mix(4.6, 2.5, ease(u)), -18],
        fov: tall ? 52 : 36,
      };
    },
  },
  {
    name: 'walk', from: 10, to: 20.5,
    walkerZ: (t) => -6 - (t - 10) * WALK,
    camera(t, tall) {
      const u = (t - 10) / 10.5, z = -6 - (t - 10) * WALK, d = mix(5.6, 4.7, ease(u));
      const x = pathX(z + d) + mix(0.75, 0.3, u);
      return {
        pos: [x, groundY(pathX(z + d), z + d) + 1.15, z + d],
        look: [pathX(z) + 0.12 - (tall ? 0 : 1.3), groundY(pathX(z), z) + (tall ? 1.45 : 1.18), z],
        fov: tall ? 46 : 33,
      };
    },
  },
  {
    name: 'clearing', from: 20.5, to: 32,
    walkerZ: () => CLEARING.z + 0.35,
    camera(t, tall) {
      const u = (t - 20.5) / 11.5, d = mix(8.2, 6.5, ease(u)), y = groundY(CLEARING.x, CLEARING.z);
      return {
        pos: [CLEARING.x + mix(-1.1, -0.35, u), y + mix(0.95, 1.2, u), CLEARING.z + d],
        look: [CLEARING.x - (tall ? 0.24 : 2.0), y + mix(1.25, tall ? 2.3 : 1.62, ease(u)), CLEARING.z],
        fov: tall ? 53 : 32,
      };
    },
  },
  {
    name: 'post', from: 32, to: MORNING, stop: -(POST.z + 0.22) / STEP, goes: 38.7,      // where the walker stands still, counted in steps, and when they walk on
    walkerZ: (t) => POST.z + 0.22 + stopping(3, 3, 1) - stopping(t - 32, 3, 1) - setOff(t - 38.7, 0.9),
    camera(t, tall) {
      const u = (t - 32) / 10, z = POST.z + mix(6.0, 5.2, ease(u)), x = pathX(POST.z), y = groundY(x, POST.z);
      return {
        pos: [x + mix(0.1, 0.55, u), y + 1.25, z],
        look: [x + (tall ? 0.42 : -1.35), y + (tall ? 1.5 : 1.2), POST.z],
        fov: tall ? 46 : 32,
      };
    },
  },
  {
    name: 'sunrise', from: MORNING, to: Infinity,
    walkerZ: () => -2.4,
    camera(t, tall) {
      const u = 1 - Math.exp(-(t - MORNING) / 11), y = ridgeY(0, 7);
      return {
        pos: [RIDGE_X + mix(-1.3, 0.2, u), y + mix(0.75, 1.7, u), mix(7.2, 9.2, u)],
        look: [RIDGE_X + (tall ? mix(0.1, 0.55, u) : -1.7), y + mix(1.1, tall ? 2.6 : 2.15, u), -2.4],
        fov: tall ? 50 : 36,
      };
    },
  },
];

// The view of the wishing tree after the film. v: seconds since the walker arrived
export function treeCamera(v, tall) {
  const u = 1 - Math.exp(-v / 9), { x, y, z } = TREE;
  return tall
    ? { pos: [x - 0.5 + mix(-0.5, 0, u), y + mix(1.2, 1.5, u), z + mix(12.4, 11.4, u)], look: [x - 0.3, y + 2.5, z], fov: 50 }
    : { pos: [x - 1.3 + mix(-0.7, 0, u), y + mix(1.0, 1.35, u), z + mix(10.6, 9.3, u)], look: [x - 1.85, y + 1.72, z], fov: 36 };
}

export const shotAt = (t) => SHOTS.find((s) => t < s.to);

// 1 = picture fully visible, 0 = black
export function fadeAt(t) {
  const s = shotAt(t);
  let f = s.from ? ramp(t, s.from, s.from + FADE) : 0.34 + 0.66 * ramp(t, 0.4, 3.2);
  if (s.to < Infinity) f *= 1 - ramp(t, s.to - FADE, s.to);
  return f;
}

// 1 while the walker walks, 0 while they stand still
export const movingAt = (t) => { const { walkerZ } = shotAt(t); return Math.min(1, (walkerZ(t - 0.05) - walkerZ(t + 0.05)) / 0.1 / WALK); };

// ---- the walker's feet ----
// A foot lands, stays exactly there while the walker goes past it, rolls onto its toes and swings forward to the next place.
// Feet land at half steps: the left one at 0.5, 2.5, 4.5 ... and the right one at 1.5, 3.5, 5.5 ...
const PITCH = [[0, 26], [0.08, 38], [0.3, 60], [0.6, 26], [0.86, -13], [0.94, -9], [1, 0]];      // how far the heel is up during a swing, in degrees
const along = (keys, p) => { const i = Math.max(1, keys.findIndex(([at]) => at >= p)), [a, x] = keys[i - 1], [b, y] = keys[i]; return mix(x, y, ease((p - a) / (b - a))); };
// z: the middle of the foot, up: how high the ball of the foot is, pitch: how far the heel is raised, down: 1 while it stands in the snow
export function feetAt(t, standing) {
  const shot = shotAt(t), z = shot.walkerZ(t);
  if (standing || !movingAt(t) && !shot.stop) return [{ side: -1, z: -0.03, up: 0, pitch: 0, down: 1 }, { side: 1, z: 0.04, up: 0, pitch: 0, down: 1 }];      // measured from where the walker stands
  const u = -z / STEP, n = Math.floor(u), f = u - n, half = shot.stop && Math.floor(shot.stop) === n, end = half ? shot.stop - n : 1, going = half && t >= shot.goes, stops = half && !going;
  // the step where the walker stops is a short one that brings both feet together, and the next one sets off from there
  const p = Math.min(1, stops ? f / end : going ? (f - end) / (1 - end) : f), from = going ? shot.stop : n - 0.5, to = stops ? shot.stop : n + 1.5;
  const q = Math.min(1, Math.max(0, (p - 0.08) / 0.84)), side = n % 2 ? -1 : 1, first = going ? [[0, 0], ...PITCH.slice(1)] : PITCH;
  return [
    { side, z: -mix(from, to, ease(q)) * STEP - z, up: 0.12 * Math.sin(Math.PI * q ** 0.8), pitch: along(first, p) * (stops ? 0.6 : 1), down: q === 0 || q === 1 ? 1 : 0 },
    { side: -side, z: -(n + 0.5) * STEP - z, up: 0, pitch: stops ? 0 : 26 * ramp(f, 0.7, 1), down: 1 },
  ];
}

export const MONTHS = Array.from({ length: 12 }, (_, i) => 22.4 + i * 0.56);     // when each of the twelve lights leaves the lantern
export const liftAt = (t) => ramp(t, 34.7, 36) * (1 - ramp(t, 37.6, 38.8));      // the arm raises the lantern to the post
export const passAt = (t) => ramp(t, 36.1, 37.1);                                // the other lantern catches the flame
export const NIGHT = MORNING + 2.6;                                               // the visit to the wishing tree holds the sky at this second
export const dawnAt = (t) => ramp(t, MORNING + 0.5, MORNING + 13);               // 0 night, 1 sun is up
export const gustAt = (t) => ramp(t, 11.2, 11.9) * (1 - ramp(t, 12.5, 14));    // wind that almost puts the lantern out
export const flameAt = (t) => { const g = gustAt(t); return 1 - g * (0.93 + 0.05 * Math.sin(t * 23)); };   // 1 = burning well
export const lightsAt = (t) => ramp(t, MORNING + 0.7, MORNING + 4) * (1 - ramp(t, MORNING + 7.5, MORNING + 11.5));  // how many of the other lanterns down in the valley are burning, 0 to 1
// Those other people, in the order their lanterns light up: across and up as seen from the ridge, and which way they walk. The fourth and fifth walk together
export const OTHERS = [[0.185, -0.028, 1], [0.250, 0.040, -1], [-0.02, 0.010, 1], [0.345, -0.055, -1], [0.363, -0.052, -1], [-0.15, -0.050, 1], [0.170, 0.085, 1], [0.415, 0.012, -1], [-0.30, -0.018, 1]];
export const TURN = [0.075, 0.35];                    // each lantern waits this much longer than the one before, and needs this long to burn brightly. Both are parts of lightsAt
// the second when each flame can first be seen
export const CATCH = OTHERS.map((_, i) => { let t = MORNING; while (ramp(lightsAt(t), i * TURN[0], i * TURN[0] + TURN[1]) < 0.12) t += 0.01; return t; });
