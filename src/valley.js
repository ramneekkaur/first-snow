// The valley and the sky behind the wishing tree: a tap lights a lantern or sends up a firework.
import { VALLEY } from './personal.js';
import { fromScreen } from './scenes/lights.js';

export const ALL = 12;                                // lanterns the viewer can have at once, the newest stay
const SKY = 0.17;                                     // taps higher than this are in the sky
const limit = (v, a, b) => Math.min(b, Math.max(a, v));

// onLit: called with what the visitor just made, 'lantern' or 'firework'
export function createValley({ lanterns, fireworks, sound, before, onLit }) {
  let mine = [], last = -9, sweep = 0;
  const show = () => lanterns.show([...before, ...mine]);
  const across = (o) => (o.a - VALLEY.left) / (VALLEY.right - VALLEY.left), up = (o) => (o.e - VALLEY.low) / (VALLEY.high - VALLEY.low);
  show();

  return {
    get mine() { return mine; },
    start(now) { sweep = now + 6; [...before, ...mine].forEach((o, i) => { const wait = 1.5 + i * 0.14; o.born = now + wait; sound.light(across(o), up(o), wait); }); show(); },
    // never more than three bursts a second
    firework(a, e, now) { if (now - last < 0.35) return; last = now; fireworks.launch(a, Math.max(e, 0.2), now); sound.firework(limit(a + 0.5, 0, 1), fireworks.rise, !fireworks.rise); },
    // a, e: where the tap landed as seen from the ridge. walker: where the walker stands, so no lantern hides behind them
    tap(a, e, now, tall, walker) {
      if (e > SKY) { this.firework(a, e, now); return onLit('firework'); }
      if (Math.abs(a - walker.a) < 0.05 && e < walker.top) a = walker.a + (a < walker.a ? -0.06 : 0.065);
      const o = { a: limit(fromScreen(a, tall), VALLEY.left, VALLEY.right), e: limit(e, VALLEY.low, VALLEY.high), born: now };
      mine = [...mine, o].slice(-ALL); show(); sound.note(across(o), up(o)); onLit('lantern');
    },
    // every few seconds the lanterns ring from left to right, like a music box
    tick(now, quiet) {
      if (now < sweep) return; sweep = now + 7; if (quiet) return;
      const all = [...before, ...mine].filter((o) => o.born < now); if (all.length > 2) all.forEach((o) => sound.note(across(o), up(o), 0.45, across(o) * 3.2));
    },
  };
}
