// The shape of the land. The same formulas exist in shaders/common.js.
export const CLEARING = { x: 0, z: -62 };
export const RIDGE_X = 500;     // the last shot is a separate place, far away from the forest

export const pathX = (z) => Math.sin(z * 0.085) * 1.5 + Math.sin(z * 0.031 + 1) * 1.1;
CLEARING.x = pathX(CLEARING.z);
export const POST = { x: 0, z: -80 };   // the old post by the path, with a lantern nobody has lit
POST.x = pathX(POST.z) + 1.06;

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function groundY(x, z) {
  const off = Math.abs(x - pathX(z));
  const bank = Math.min(1, Math.max(0, (off - 1.1) / 4));
  return (noise(x * 0.16 + 9, z * 0.16) - 0.5) * 1.1 * bank + bank * bank * 0.55
    + (noise(x * 0.7, z * 0.7) - 0.5) * 0.1 * (0.25 + bank);
}

export function ridgeY(x, z) {
  const drop = Math.max(0, -z - 4.2);
  const side = Math.min(1, Math.max(0, (Math.abs(x) - 3) / 7));
  return -drop * drop * 0.09 + (noise(x * 0.2 + 3, z * 0.2) - 0.5) * 0.7 * (0.3 + side) + side * side * 1.0;
}

export function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// the old wishing tree, further along the same ridge as the last shot
export const TREE = { x: RIDGE_X + 22, y: 0, z: -3, h: 4.8 };
TREE.y = ridgeY(TREE.x - RIDGE_X, TREE.z) - 0.12;
