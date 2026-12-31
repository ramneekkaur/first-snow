// All sound is made here in code: wind, footsteps, piano, strings and small bells. No recordings.
import { CATCH, feetAt, MONTHS, movingAt, OTHERS, SHOTS } from '../timeline.js';
import { makeSteps } from './snow.js';

// How loud the footsteps are: 0.5 is half as loud, and 0 means no footsteps
const STEPS = 1;
// Tones of a footstep above this, in hertz, fade away: lower is softer
const TOP = 1600;
// A lantern that lights up is a small flame that catches and a soft glass bell. How loud each of the two is, 0 leaves it out
const LIGHT = { flame: 0, bell: 1.2 };

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// ---- the score: [second, midi note, loudness] ----
const PIANO = [
  [1.4, 62, .5], [2.6, 69, .4], [4.0, 65, .45], [5.6, 64, .4], [7.0, 57, .45], [8.4, 60, .3],
  [10.6, 46, .4], [10.6, 65, .5], [11.3, 70, .35], [12.0, 74, .45], [12.7, 72, .35], [13.4, 41, .4], [13.4, 69, .5], [14.1, 72, .35], [14.8, 65, .4], [15.5, 67, .3],
  [16.2, 48, .4], [16.2, 67, .5], [16.9, 72, .35], [17.6, 76, .45], [18.3, 74, .35], [19.0, 45, .4], [19.0, 69, .45], [19.8, 72, .3],
  [22.4, 53, .4], [22.4, 72, .5], [23.6, 77, .45], [24.4, 76, .35], [25.2, 46, .4], [25.2, 74, .5], [26.4, 70, .35], [27.2, 72, .4],
  [28.0, 45, .35], [28.0, 69, .45], [29.0, 72, .4], [30.0, 48, .35], [30.0, 67, .4],
  [32.8, 38, .4], [32.8, 69, .45], [33.6, 74, .35], [34.4, 77, .4], [35.2, 76, .3],
  [36.2, 41, .45], [36.2, 77, .5], [36.8, 81, .45], [37.4, 84, .5], [38.0, 81, .35], [38.8, 48, .4], [38.8, 79, .45], [39.6, 76, .35], [40.4, 74, .35], [41.2, 45, .35], [41.2, 72, .4], [42.4, 69, .3],
  [44.2, 46, .4], [44.2, 70, .4], [45.0, 74, .35], [45.8, 77, .45], [47.0, 48, .45], [47.0, 72, .45], [47.8, 76, .4], [48.6, 79, .5],
  [49.8, 53, .55], [49.8, 77, .55], [50.6, 81, .5], [51.4, 84, .6], [52.6, 50, .5], [52.6, 81, .5], [53.4, 77, .4], [54.2, 74, .45],
  [55.4, 46, .5], [55.4, 74, .5], [56.2, 77, .45], [57.0, 82, .5], [58.2, 48, .45], [58.2, 79, .5], [59.2, 76, .4], [60.6, 41, .5], [60.6, 77, .5], [61.6, 72, .35], [62.8, 69, .35], [64.4, 65, .4],
];
// strings: [start, length, loudness, notes]
const STRINGS = [
  [0.4, 10, .30, [38, 45]], [10.2, 3.6, .32, [46, 53, 58]], [13.3, 3.2, .32, [41, 53, 57]], [16.1, 3.2, .34, [48, 55, 60]], [18.9, 2.8, .30, [45, 52, 57]],
  [21.4, 4.2, .34, [41, 53, 57, 60]], [25.0, 3.4, .36, [46, 53, 58, 62]], [27.9, 2.6, .32, [45, 52, 60]], [29.8, 3.2, .30, [48, 55, 60]],
  [32.7, 3.4, .32, [38, 50, 57, 62]], [36.0, 3.0, .52, [41, 53, 60, 65]], [38.7, 2.8, .40, [48, 55, 60, 64]], [41.1, 2.6, .32, [45, 52, 57, 60]],
  [43.4, 4.0, .42, [46, 53, 58, 62]], [46.8, 3.4, .55, [48, 55, 60, 64]], [49.6, 3.4, .95, [41, 53, 60, 65, 69]], [52.4, 3.4, .70, [50, 57, 62, 65]], [55.2, 3.4, .66, [46, 53, 58, 65]], [58.0, 3.0, .56, [48, 55, 60, 64]], [60.4, 9, .46, [41, 53, 57, 60, 65]],
];
// one bell for each of the twelve lights, then two when the lantern on the post catches
const BELLS = [...[84, 81, 86, 89, 84, 91, 93, 89, 96, 93, 98, 101].map((n, i) => [MONTHS[i], n]), [36.3, 96], [36.5, 101]];
// one note for each of the lanterns that light up in the valley
const LIGHTS = [77, 81, 84, 79, 86, 84, 89, 91, 93].map((n, i) => [CATCH[i], n, OTHERS[i][0] * 1.7]);

// Long noises take a moment to make, so each one is made once and used again
const made = new WeakMap();
const once = (ac, name, make) => { if (!made.has(ac)) made.set(ac, {}); return (made.get(ac)[name] ??= make()); };

// small helpers, a room for the music to ring in, and one bell. live: a list that collects everything that makes sound, so it can be stopped
function kit(ac, out, live) {
  const rate = ac.sampleRate;
  const buffer = (sec, f, ch = 1) => { const b = ac.createBuffer(ch, Math.floor(sec * rate), rate); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / rate, i); } return b; };
  const node = (make, set) => { const n = ac[make](); for (const k in set) { if (n[k] instanceof AudioParam) n[k].value = set[k]; else n[k] = set[k]; } if (live && n.start) live.push(n); return n; };
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[0]; };

  const hall = node('createConvolver', {}); hall.buffer = once(ac, 'hall', () => buffer(3.6, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 1.9) * Math.min(1, t * 60), 2));
  const wet = node('createGain', { gain: 0.42 }), warm = node('createBiquadFilter', { type: 'lowpass', frequency: 3400 });
  chain(hall, warm, wet, out);
  const music = node('createGain', { gain: 1 }); music.connect(out); music.connect(hall);

  let brown = 0; const windNoise = () => once(ac, 'wind', () => buffer(6, () => { brown = (brown + (Math.random() * 2 - 1) * 0.05) / 1.005; return brown * 3 + (Math.random() * 2 - 1) * 0.16; }));
  const bell = (when, n, loud = 1, pan = Math.random() * 1.2 - 0.4) => [[1, 0.028, 2.4], [2.76, 0.010, 1.2]].forEach(([m, a, len]) => {
    const o = node('createOscillator', { frequency: hz(n) * m }), g = node('createGain', { gain: 0 }), p = node('createStereoPanner', { pan });
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(a * loud, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, when + len); chain(o, g, p, music); o.start(when); o.stop(when + len + 0.05);
  });
  // soft felt piano
  const piano = (when, n, v) => {
    const f = hz(n), lp = node('createBiquadFilter', { type: 'lowpass', frequency: Math.min(5200, 700 + f * 2.6) }), p = node('createStereoPanner', { pan: (n - 64) / 60 }); chain(lp, p, music);
    [[1, 1, 3.4], [2.001, 0.34, 2.2], [3.004, 0.13, 1.4], [4.01, 0.06, 0.9]].forEach(([m, a, len]) => {
      const o = node('createOscillator', { frequency: f * m }), g = node('createGain', { gain: 0 }), l = len * (n < 55 ? 1.5 : 1);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v * a * 0.17, when + 0.012); g.gain.exponentialRampToValueAtTime(0.0002, when + l); chain(o, g, lp); o.start(when); o.stop(when + l + 0.05);
    });
  };
  const strings = (when, len, v, notes) => {
    const lp = node('createBiquadFilter', { type: 'lowpass', frequency: 420, Q: 0.3 }), g = node('createGain', { gain: 0 }); chain(lp, g, music);
    lp.frequency.setValueAtTime(420, when); lp.frequency.linearRampToValueAtTime(500 + v * 1700, when + len * 0.55); lp.frequency.linearRampToValueAtTime(420, when + len + 1.2);
    const peak = v * 0.085 / Math.sqrt(notes.length), rise = Math.min(1.6, len * 0.4); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + rise); g.gain.setValueAtTime(peak, when + Math.max(rise, len - 1)); g.gain.linearRampToValueAtTime(0, when + len + 1.3);
    for (const n of notes) for (const d of [-6, 0, 7]) { const o = node('createOscillator', { type: 'sawtooth', frequency: hz(n), detune: d + Math.random() * 2 }); o.connect(lp); o.start(when); o.stop(when + len + 1.4); }
  };
  // A boot that sinks into the snow, see snow.js. It has no echo, because fresh snow swallows sound. Far away it is darker
  const snow = once(ac, 'snow', () => (STEPS ? makeSteps(rate) : []).map((d) => { const b = ac.createBuffer(1, d.length, rate); b.getChannelData(0).set(d); return b; }));
  let trod = Math.floor(Math.random() * 8);
  const step = (when, side, loud, far) => {
    if (!STEPS) return; const s = node('createBufferSource', { buffer: snow[trod++ % 8] }); s.playbackRate.value = 0.95 + Math.random() * 0.1;
    chain(s, node('createBiquadFilter', { type: 'lowpass', frequency: far ? TOP * 0.6 : TOP, Q: 0.5 }), node('createGain', { gain: STEPS * loud * (0.88 + Math.random() * 0.24) }), node('createStereoPanner', { pan: side > 0 ? 0.14 : -0.06 }), out); s.start(when);
  };
  // a lantern lights up: a breath of air as the flame catches, with a little weight under it, and a bell. No hard beginning anywhere
  const air = once(ac, 'air', () => buffer(0.8, () => Math.random() * 2 - 1));
  const light = (when, n, pan, loud = 1) => {
    if (LIGHT.bell) bell(when + 0.05, n, 0.8 * LIGHT.bell * loud, pan); if (!LIGHT.flame) return;
    const v = 0.14 * LIGHT.flame * loud, p = node('createStereoPanner', { pan }), s = node('createBufferSource', { buffer: air }), f = node('createBiquadFilter', { type: 'bandpass', frequency: 300, Q: 0.6 }), g = node('createGain', { gain: 0 }); p.connect(music);
    f.frequency.setValueAtTime(300, when); f.frequency.linearRampToValueAtTime(1000, when + 0.14); f.frequency.exponentialRampToValueAtTime(420, when + 0.6);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v, when + 0.09); g.gain.exponentialRampToValueAtTime(v * 0.22, when + 0.26); g.gain.exponentialRampToValueAtTime(0.0002, when + 0.7); chain(s, f, node('createBiquadFilter', { type: 'lowpass', frequency: 1300, Q: 0.5 }), g, p); s.start(when); s.stop(when + 0.72);
    const o = node('createOscillator', { frequency: 170 }), w = node('createGain', { gain: 0 }); o.frequency.setValueAtTime(170, when); o.frequency.exponentialRampToValueAtTime(105, when + 0.25);
    w.gain.setValueAtTime(0, when); w.gain.linearRampToValueAtTime(v * 0.35, when + 0.05); w.gain.exponentialRampToValueAtTime(0.0002, when + 0.3); chain(o, w, p); o.start(when); o.stop(when + 0.32);
  };
  return { buffer, node, chain, music, windNoise, bell, piano, strings, step, light };
}

// how loud the wind is: [second, loudness]
const WIND = [[0, 0], [2.5, 1], [9, 0.95], [11, 0.7], [11.8, 1.8], [12.6, 1.3], [14.2, 0.58], [20, 0.5], [22, 0.26], [31, 0.3], [42, 0.34], [45, 0.4], [54, 0.14], [68, 0.05], [72, 0]];
const windAt = (t) => { const i = Math.max(1, WIND.findIndex(([s]) => s >= t)), [a, x] = WIND[i - 1], [b, y] = WIND[i]; return x + ((y - x) * (t - a)) / (b - a); };

// every boot that lands in the snow: [second, side, loudness, far away]
let boots = null;
function footsteps() {
  if (boots) return boots; boots = [];
  for (const shot of SHOTS.filter((o) => o.to < Infinity)) {
    const far = shot.name === 'forest';
    for (let t = shot.from + 0.25; t < shot.to - 0.4; t += 0.01) {
      const [foot] = feetAt(t); if (!foot.down || feetAt(t - 0.01)[0].down) continue;
      boots.push([t, foot.side, (far ? 0.20 + 0.08 * (t - shot.from) / (shot.to - shot.from) : 0.30) * (0.5 + 0.5 * movingAt(t)), far]);
    }
  }
  return boots;
}

// The music of the film. at: when second 0 is on the clock of ac. from: the second it starts at, everything before that is left out.
// Returns a function that stops it all
export function compose(ac, out, at, from = 0) {
  const live = [], T = (t) => at + t, { node, chain, windNoise, bell, piano, strings, step, light } = kit(ac, out, live);

  // wind: louder in the forest, one gust at the lantern, almost gone by sunrise
  const noise = windNoise();
  const wind = (freq, q, level, lfo, pan) => {
    const s = node('createBufferSource', { buffer: noise, loop: true }), f = node('createBiquadFilter', { type: 'bandpass', frequency: freq, Q: q }), g = node('createGain', { gain: 0 }), p = node('createStereoPanner', { pan });
    const o = node('createOscillator', { frequency: lfo }), d = node('createGain', { gain: freq * 0.35 }); chain(o, d); d.connect(f.frequency); o.start(T(from)); o.stop(T(74));
    const soon = from + 0.3; g.gain.setValueAtTime(0, T(from)); for (const [t, v] of [[soon, windAt(soon)], ...WIND.filter(([t]) => t > soon)]) g.gain.linearRampToValueAtTime(v * level, T(t));
    chain(s, f, g, p, out); s.start(T(from)); s.stop(T(73));
  };
  wind(320, 0.7, 0.22, 0.07, -0.3); wind(760, 2.2, 0.10, 0.11, 0.4);

  const ahead = ([t]) => t >= from;
  for (const [t, side, loud, far] of footsteps().filter(ahead)) step(T(t), side, loud, far);
  for (const [t, n, v] of PIANO.filter(ahead)) piano(T(t), n, v);
  // a chord that has already begun comes in softly for the time it has left
  for (const [t, len, v, notes] of STRINGS) { const late = Math.max(0, from - t); if (len - late > 0.8) strings(T(t + late), len - late, v, notes); }
  for (const [t, n] of BELLS.filter(ahead)) bell(T(t), n);
  for (const [t, n, pan] of LIGHTS.filter(ahead)) light(T(t), n, pan, 1.35);
  return (when) => live.forEach((n) => n.stop(when));
}

export const master = (ac) => {
  const m = ac.createGain(), c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.01; c.release.value = 0.3; m.connect(c); c.connect(ac.destination); return m;
};

// The part after the film, where the viewer plays the valley like an instrument
const SCALE = [65, 67, 69, 72, 74];                   // five notes that always sound good together
function createValley(ac, out) {
  const bus = ac.createGain(); bus.gain.value = 0; bus.connect(out);
  const { node, chain, buffer, windNoise, music, bell, piano, strings, step, light } = kit(ac, bus), wind = node('createBufferSource', { buffer: windNoise(), loop: true });
  chain(wind, node('createBiquadFilter', { type: 'bandpass', frequency: 360, Q: 0.7 }), node('createGain', { gain: 0.06 }), bus); wind.start();
  const crackle = buffer(1.6, (t) => (Math.random() * 2 - 1) * (Math.random() < 0.02 + 0.5 * Math.exp(-t * 26) ? 1 : 0.02) * Math.exp(-t * 2.6));
  const blade = buffer(0.09, (t) => (Math.random() * 2 - 1) * Math.min(1, t * 900) * Math.exp(-t * 60));
  const paper = buffer(0.42, (t) => (Math.random() * 2 - 1) * Math.min(1, t * 30) * Math.exp(-t * 7) * (0.25 + 0.75 * Math.abs(Math.sin(t * 57 + Math.sin(t * 31) * 2))));
  // a place in the valley as a note. x: 0 left to 1 right, y: 0 near to 1 far
  const tone = (x, y) => { const k = Math.round(x * 9); return SCALE[k % 5] + 12 * Math.floor(k / 5) + 12 * Math.round(y); }, side = (x) => x * 1.4 - 0.7;
  return {
    fade(to) { bus.gain.setTargetAtTime(to, ac.currentTime, 0.7); },
    note(x, y, loud = 1.5, delay = 0) { bell(ac.currentTime + delay + 0.01, tone(x, y), loud, side(x)); },
    // a light that comes on by itself
    light(x, y, delay = 0, loud = 0.8) { light(ac.currentTime + delay + 0.01, tone(x, y), side(x), loud); },
    firework(x, delay, soft) {
      const when = ac.currentTime + delay + 0.01, pan = node('createStereoPanner', { pan: x * 1.4 - 0.7 }); pan.connect(music);
      const o = node('createOscillator', { frequency: 92 }), g = node('createGain', { gain: 0 }); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(soft ? 0.05 : 0.16, when + 0.02); g.gain.exponentialRampToValueAtTime(0.0004, when + 0.7);
      o.frequency.setValueAtTime(92, when); o.frequency.exponentialRampToValueAtTime(44, when + 0.5); chain(o, g, pan); o.start(when); o.stop(when + 0.75);
      if (!soft) { const s = node('createBufferSource', { buffer: crackle }); chain(s, node('createBiquadFilter', { type: 'bandpass', frequency: 2300, Q: 0.5 }), node('createGain', { gain: 0.10 }), pan); s.start(when); }
    },
    // a tune is six digits, each one of the five notes. beats says when each note falls.
    tune(tune, beats, beat, { octave = 1, loud = 1, delay = 0 } = {}) {
      [...tune].forEach((d, i) => { const when = ac.currentTime + 0.02 + delay + beats[i] * beat, n = SCALE[d] + 12 * octave; piano(when, n, 0.42 * loud); bell(when, n + 12, 0.42 * loud, (d - 2) * 0.25); });
    },
    chord(notes, len, loud = 1) { const when = ac.currentTime + 0.02; piano(when, notes[0], 0.42 * loud); notes.slice(1).forEach((n, i) => piano(when + 0.05 * (i + 1), n, 0.2 * loud)); strings(when, len, 0.36 * loud, notes); },
    // scissors: two blades that meet
    snip(x) { [[0, 2600, 0.18], [0.075, 4300, 0.30]].forEach(([d, freq, v]) => { const when = ac.currentTime + 0.01 + d, s = node('createBufferSource', { buffer: blade }); chain(s, node('createBiquadFilter', { type: 'bandpass', frequency: freq, Q: 1.1 }), node('createGain', { gain: v }), node('createStereoPanner', { pan: x - 0.45 }), music); s.start(when); }); },
    rustle(loud = 1) { const s = node('createBufferSource', { buffer: paper }); s.playbackRate.value = 0.85 + Math.random() * 0.3; chain(s, node('createBiquadFilter', { type: 'bandpass', frequency: 2100, Q: 0.4 }), node('createGain', { gain: 0.17 * loud }), music); s.start(ac.currentTime + 0.01); },
    // the paper falls apart: a few notes sink away
    fall() { [4, 3, 1, 0].forEach((d, i) => bell(ac.currentTime + 0.1 + i * 0.34, SCALE[d] + 12, 1.3 - i * 0.18, 0.4 - i * 0.25)); },
    solved(n) { const when = ac.currentTime + 0.15; [41, 57, 60, 65].forEach((k, i) => piano(when + i * 0.04, k, 0.34)); strings(when, 4, 0.4, [53, 60, 65, 69]); for (let i = 0; i < Math.min(12, n + 5); i++) bell(when + 0.12 + i * 0.13, SCALE[i % 5] + 12 * (1 + Math.floor(i / 5)), 0.9, (i % 5) / 4 - 0.5); },
    // a few steps through the snow, on the way to the next place
    steps(from, n = 3) { for (let i = 0; i < n; i++) step(ac.currentTime + from + i * 0.56, i % 2 ? 1 : -1, 0.2); },
    dawn() { strings(ac.currentTime + 0.1, 7, 0.55, [41, 53, 60, 65, 69]); [53, 60, 65, 69, 72, 77, 81, 84].forEach((n, i) => bell(ac.currentTime + 0.3 + i * 0.32, n + 12, 1.6, i / 6 - 0.6)); },
  };
}

export function createSound() {
  let ac = null, out = null, take = null, valley = null, muted = false, began = 0;
  const level = () => (muted ? 0 : 1.5);
  const wake = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = master(ac); out.gain.value = level(); } ac.resume(); };
  // ends the film's music in a moment
  function quiet() {
    if (!take) return; const { bus, end } = take, now = ac.currentTime; take = null;
    if (ac.state !== 'running') { bus.disconnect(); end(now); return; }
    bus.gain.setTargetAtTime(0, now, 0.06); end(now + 0.5); setTimeout(() => bus.disconnect(), 700);
  }
  return {
    // the film's music, from any second
    play(from = 0) {
      try {
        wake(); valley?.fade(0); quiet();
        out.gain.value = level(); const bus = ac.createGain(); bus.connect(out); began = ac.currentTime + 0.05 - from; take = { bus, end: compose(ac, bus, began, from) };
      } catch { /* the film works without sound */ }
    },
    quiet,
    // the film's music fades and the valley becomes the instrument
    stay() { try { if (!ac) return; take?.bus.gain.setTargetAtTime(0, ac.currentTime, 0.9); valley ??= createValley(ac, out); valley.fade(1); } catch { valley = null; } },
    // the same quiet night without the film before it, for the snowflake puzzle
    open() { try { wake(); this.stay(); } catch { /* the puzzle works without sound */ } },
    leave() { valley?.fade(0.35); },
    hush() { valley?.fade(0); },
    note(...a) { valley?.note(...a); },
    light(...a) { valley?.light(...a); },
    firework(...a) { valley?.firework(...a); },
    tune(...a) { valley?.tune(...a); },
    chord(...a) { valley?.chord(...a); },
    snip(...a) { valley?.snip(...a); },
    rustle(...a) { valley?.rustle(...a); },
    fall() { valley?.fall(); },
    solved(...a) { valley?.solved(...a); },
    steps(...a) { valley?.steps(...a); },
    dawn() { valley?.dawn(); },
    // how many seconds of the film's music have played, or null when there is no sound
    at() { return take && ac.state === 'running' ? ac.currentTime - began : null; },
    pause() { ac?.suspend(); },
    resume() { ac?.resume(); },
    toggle() { muted = !muted; if (out) out.gain.setTargetAtTime(level(), ac.currentTime, 0.15); return muted; },
  };
}
