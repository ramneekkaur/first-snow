// Every name has a tune, and all the tunes together make one song.
// A tune is six digits from 0 to 4: the five notes in audio/sound.js that always sound good together.
export const NOTES = 5, LENGTH = 6;
const STEPS = [1, -1, 2, 1, -2, -1, 3, -3, 1, -1, 2, 0];
const letters = (s) => [...s.normalize('NFKD').toLowerCase()].filter((c) => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(c)).map((c) => c.codePointAt(0));

// The same name always gives the same tune, in any alphabet. It wanders in small steps and comes home at the end.
export function nameTune(name) {
  const c = letters(name); if (!c.length) return '024320';
  let seed = c.reduce((n, x) => Math.imul(n ^ x, 0x01000193), 0x811c9dc5) >>> 0;
  const pick = (n) => { seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0; return (seed >>> 9) % n; };
  let n = pick(NOTES); const out = [n];
  while (out.length < LENGTH - 1) {
    let next = n + STEPS[pick(STEPS.length)]; if (next < 0) next = -next; if (next >= NOTES) next = 2 * (NOTES - 1) - next;
    out.push(n = next);
  }
  return out.join('') + (n >= 2 ? 3 : 0);
}
export const isTune = (s) => new RegExp(`^[0-${NOTES - 1}]{${LENGTH}}$`).test(s);

// ---- the song ----
export const BEAT = 0.54, BEATS = 8;                  // seconds in a beat, and beats for each wish
const RHYTHMS = [[0, 1, 2, 3, 4, 6], [0, 0.5, 1, 2, 3, 4], [0, 1.5, 2, 3, 4.5, 5], [0, 1, 1.5, 2, 4, 5]];
export const rhythm = (tune) => RHYTHMS[[...tune].reduce((n, d) => n + +d, 0) % RHYTHMS.length];
const CHORDS = [[41, 57, 60, 65], [38, 57, 62, 65], [46, 58, 62, 65], [48, 55, 60, 67]];
const LONGEST = 24;

// the newest wishes, oldest of them first, and the listener's own at the very end
export function songOf(wishes, mine) {
  const own = wishes.find((w) => w.id === mine), rest = wishes.filter((w) => w.id !== mine).slice(0, own ? LONGEST - 1 : LONGEST).reverse();
  return own ? [...rest, own] : rest;
}

// Plays the song step by step. sing(wish) lights the wish up, end(finished) runs when it is over.
export function createSong(sound, { sing, end }) {
  let list = [], i = 0, next = 0, on = false;
  const bar = BEAT * BEATS;
  return {
    get on() { return on; },
    start(wishes, now) { list = wishes; i = 0; next = now + 0.6; on = list.length > 0; },
    stop() { if (on) { on = false; end(false); } },
    tick(now) {
      if (!on || now < next) return;
      if (i > list.length) { on = false; end(true); return; }
      const w = list[i], last = list[i - 1], grown = Math.min(1, 0.7 + i * 0.03);
      if (w) {
        sound.chord(CHORDS[i % 4], bar, grown); sound.tune(w.tune, rhythm(w.tune), BEAT, { octave: i % 8 > 5 ? 0 : 1, loud: 1.15 });
        if (last && i > 3) sound.tune(last.tune, rhythm(last.tune), BEAT, { octave: 0, loud: 0.32, delay: BEAT * 2 });      // the last tune answers underneath
        sing(w);
      } else { sound.chord([41, 53, 57, 60, 65], bar, 1); sound.tune('024024', [0, 0.5, 1, 1.5, 2, 2.5], BEAT, { octave: 1, loud: 0.7 }); sing(null); }
      i++; next = now + bar;
    },
  };
}
