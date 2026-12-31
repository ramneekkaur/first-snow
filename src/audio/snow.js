// Footsteps in snow, made from noise. There is no recording in here, only the shape of real steps, written down as letters:
// how loud each of ten tone ranges is, from deep to high, every 8 thousandths of a second. One letter is one decibel, from A (silent) up to _.
// Measured from "4 dry snow steps" by Iwan "qubodup" Gabovitch, free for everyone (CC0), opengameart.org
const RANGES = [60, 110, 200, 350, 600, 1000, 1700, 2800, 4500, 7000, 11000], EVERY = 0.008, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// dry snow: a boot sinks in, soft and deep. Four steps, ten tone ranges each
const DRY = [
  'VccfkmnochjjnhihZdgghccTTaZTSQSXQVWNAPIFAGAA RhppvxyxorqnrhgbYdcbgdcXPggbAWZQZMARYSOQLCAA Ocnrty0sssnfidiaeccXRVVXTXaXZZbYXWTPPAAAGAAA OYkorstjmlhbacaWQRTQQMQORQSRVSRJKNEAJBAAAAAA JfnvxvxroolidZeaUUXaaWVWUVYSbVWPRPKAFAJCAAAA AeinsprlghcaXTYXSRTWRTRQSQRQSNQQPPJGHAEEAAAA AKRZZXWSRPLKJKJHFGHEDNMADABABBAAAAAAAAAAAAAA AEKQQQNMMKIHFDDDEDBBBFHAAAAAAAAAAAAAAAAAAAAA ALMSRTRROOPMKHIIJIIIGMOAECCFDBBCCAAAAAAAAAAA ANPUUXXUSSROLJKMLKKIMPMFJHIJHFEGEAAAAAAAAAAA',
  'AfiffimnrttoqpohprqpnjeVeiloqpggjeAhgbdZSADA ARaXUipqknrokbfdecYbXAWTXQVPVcRTVLAXSMSNNAAA Aepmeotvru1uvodccaSagXVTXMYNTZNAWTAQVPAMNAAA AhpninsxvwutqnbYRRSReZUYYTaXTUVRRRATQOAJBCAA AbfabhqspspmheaSOMOOdWGUWSdVRPMNOJANMNMAABAA AagbglrrrqomfgfRTOPRfYOUYUbTRQQSQNKRQQOAAAAA AMTOPWZZdcaaUSQEFADBNHBHJJKFEDCDFCCFEECAAAAA AHKIJOQSSUVVOMJDCAAADAADFFFECACFECBEEAAAAAAA AHGFGLMNPPQPMJHDDBAAAACEFGDDCDDFGDEHGCAAAAAA AMNJLOPQPRQSPNNJHGGCABIIIHEFEFJLOKJNMKFAAAAA',
  'AejmnnjhXdknjklfcddWbZHVOAAXbWAdeTWQZUWYRKIA TputvsflmmjibfgdYccYXZXXSQZYbYAYaZTASMAFAJJA AmtsqqnfhjmfZgecaXaXcdadZTMXZYRPUTAQJPJAAAAA Oq20ysshmskkedfgZXZVWidgbZWXYWWQLNAAOALFEAAA LkyzvtnajliidZZgebbWUiYbYUUUTVVVQJMFHAFAAAAA AhprnkmVYdbaSSUcYRTKJdMRSPNPQQNQQPILFEABAAAA AVgecacPOSTQKKKOLFIGJSFEGEEEFGCDCCAAAAAAAAAA ANUURPOIIJLKFEDFFDDDBIAAABACDAAAAAAAAAAAAAAA APTVURQPPRPNKJILJHGGINHIIJLJKFECAAAAAAAAAAAA AUWWVUTSWWSQNNNOLKHJLOJKMPQPPLJEDAAAAAAAAAAA',
  'YimpmrkhgjlhknkZhlkialjbeknkibZAAVXRRbYQVQAA MXekkmjebbWYfaaTaZXYVdYATZcUVGAATRAONPPQOHAA bmuvs00rkiaioejYfgZcaYNAaihUAZUVcfAASaWLROAA VfszwwvqkichggjehgaaTYXSXgbAJPSPWUUQVOSOAAAA AlvuuwuwrlahdchdfibYVZUUcfbPBNQARRDMQTNHAAAA AdmnhkklgXRWURXSXXRTKQNPUaVFAHAAHEADHJCCAAAA ASbgXaaaVPLLNMOMMMJKHHGFIPJFGFBAAAAAAAAAAAAA AQXcVWXZVQLLOMLMLKGJHJGIIIGGGFDCAAAABAAAAAAA ASYbUVVURPLKKNLKLLIIHHGHKJHHDFEAAAAAAAAAAAAA HTYYYZXVTTPPNUQOOOLJJIIJJKJIHGGAAAAAACBAAAAA',
];

const read = (step) => step.split(' ').map((row) => [...row].map((c) => { const n = ABC.indexOf(c); return n ? 10 ** ((n - 45) / 20) : 0; }));
// one long noise for every tone range, all equally loud. Each step takes another piece of it
function hiss(rate) {
  const noise = Float32Array.from({ length: Math.ceil(rate * 1.2) }, () => Math.random() * 2 - 1);
  return RANGES.slice(1).map((to, r) => {
    const from = RANGES[r], f = Math.sqrt(from * to), w = (2 * Math.PI * f) / rate, al = Math.sin(w) / 2 / ((f / (to - from)) * 0.8), b = al / (1 + al), a1 = (-2 * Math.cos(w)) / (1 + al), a2 = (1 - al) / (1 + al), out = noise.slice();
    for (let pass = 0; pass < 2; pass++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < out.length; i++) { const x = out[i], y = b * x - b * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; } }
    let sum = 0; for (const v of out) sum += v * v; const k = 1 / Math.sqrt(sum / out.length); return out.map((v) => v * k);
  });
}
// presses one step into out. The higher tones are a little rough, like grains
function press(out, rate, bands, shape) {
  const fine = Math.round(rate * 0.0016), grains = Array.from({ length: Math.ceil(out.length / fine) + 2 }, () => Math.exp((Math.random() + Math.random() + Math.random() - 1.5) * 0.5)), piece = Math.floor(Math.random() * (bands[0].length - out.length));
  shape.forEach((row, r) => {
    const band = bands[r], end = Math.min(out.length, Math.floor(row.length * EVERY * rate));
    for (let i = 0; i < end; i++) {
      const t = i / rate / EVERY, n = Math.floor(t), g = i / fine, m = Math.floor(g);
      out[i] += band[piece + i] * (row[n] + ((row[n + 1] ?? 0) - row[n]) * (t - n)) * (r > 3 ? grains[m] + (grains[m + 1] - grains[m]) * (g - m) : 1);
    }
  });
}
// eight different steps, all equally loud
export function makeSteps(rate) {
  const bands = hiss(rate), shapes = DRY.map(read), start = rate * 0.003;
  return Array.from({ length: 8 }, (_, i) => {
    const out = new Float32Array(Math.ceil(rate * 0.36)); press(out, rate, bands, shapes[i % 4]);
    let sum = 0; for (const v of out) sum += v * v; const k = 0.14 / Math.sqrt(sum / out.length); return out.map((v, j) => v * k * Math.min(1, j / start));
  });
}
