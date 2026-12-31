// The walk after the film: the five places in order, what the visitor has done, the trail at the bottom of the screen,
// and the one block of words and buttons that every place shares.
import { count as tell } from './base.js';
import { dayOf } from './flake.js';
import { personal } from './personal.js';
import { TRAIL as T } from './text.js';

export const PLACES = ['film', 'snowflake', 'valley', 'send', 'sunrise'];
const $ = (id) => document.getElementById(id);

// What has been done is kept on the visitor's own device. The walk also works when that isn't allowed.
const KEY = 'first-snow-walk';
const memory = { get() { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, set(all) { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private browsing */ } } };

// ---- words and buttons ----
export function createPanel() {
  const words = $('say'), first = $('first'), others = $('others'); let again = 0;
  const button = (text, onclick) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick });
  // right after a walk the buttons are still fading in and can't be focused yet, so it tries once more
  function focus(tries = 2) {
    const b = first.querySelector('button:enabled') ?? others.querySelector('button'); clearTimeout(again); again = 0; b?.focus({ preventScroll: true });
    if (b && tries && document.activeElement !== b) again = setTimeout(focus, 120, tries - 1);
  }
  return {
    button, focus,
    // link: [text, what it does], a few words inside the line that can be tapped
    say(text, link) { words.textContent = text; if (link) words.append(' ', button(...link)); },
    // one main button and a few quiet ones. Whoever uses the keyboard stays on the button they were on
    buttons(main, ...quiet) {
      const had = document.activeElement, list = quiet.filter(Boolean); for (const b of [main, ...list]) if (b) b.className = b === main ? 'main' : '';
      first.replaceChildren(...(main ? [main] : [])); others.replaceChildren(...list); if (again) focus(); else if (had !== document.activeElement && (had === main || list.includes(had))) had.focus({ preventScroll: true });
    },
  };
}

// ---- the trail ----
const LANTERN = '<svg viewBox="0 0 20 27" aria-hidden="true"><path class="glass" d="M5.2 9.5h9.6l-.8 12H6z"/><path class="flame" d="M10 12c1.9 2.2 2.3 3.6 2.3 4.7a2.3 2.3 0 0 1-4.6 0c0-1.1.4-2.5 2.3-4.7z"/><path class="iron" d="M7.6 5.6C7.6 1.4 12.4 1.4 12.4 5.6M4.4 9.5 7 5.6h6l2.6 3.9zM5.2 9.5l.8 12M14.8 9.5l-.8 12M4.6 21.5h10.8V24H4.6z"/></svg>';

// go(place) takes the visitor there
export function createTrail(go) {
  const seen = memory.get(), fresh = !Object.keys(seen).length, today = () => `${dayOf(new Date())}${personal.cut ? location.hash : ''}`;      // a new snowflake every day, and one for every link that carries one
  const has = (place) => (place === 'snowflake' ? seen.snowflake === today() : !!seen[place]);
  const stops = PLACES.map((place) => {
    const b = document.createElement('button'), name = document.createElement('span'); b.type = 'button'; b.dataset.place = place; b.innerHTML = LANTERN; name.textContent = T.names[place]; b.append(name); b.onclick = () => go(place); return b;
  });
  let now = null;
  function paint() {
    for (const b of stops) {
      const { place } = b.dataset, done = has(place); b.classList.toggle('lit', done); b.setAttribute('aria-label', done ? T.done(T.names[place]) : T.names[place]);
      if (place === now) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.disabled = place === 'sunrise' && !has('film'); b.title = b.disabled ? T.first : '';
    }
  }
  // For the numbers on the private page. Each thing counts once a day, and only its name is sent, such as "film"
  function count(what) {
    const day = dayOf(new Date()); if (seen.day !== day) { seen.day = day; seen.counted = []; } if (seen.counted.includes(what)) return;
    seen.counted.push(what); memory.set(seen); tell(what);
  }
  $('trail').setAttribute('aria-label', T.label); $('trail').append(...stops); paint();
  return {
    count, fresh,                                     // fresh: the first time in this browser
    at(place) { now = place; paint(); },
    done(place) { if (has(place)) return; seen[place] = place === 'snowflake' ? today() : 1; memory.set(seen); paint(); },
    // the sunrise belongs to people who have seen the film, so everybody else goes there first
    after(place) { const then = PLACES[PLACES.indexOf(place) + 1]; return then === 'sunrise' && !has('film') ? 'film' : then; },
  };
}
