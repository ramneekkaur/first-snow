// The visitor's own progress: a calendar with the snowflake of every day they solved, and what else they have done here.
import { daily, dayOf } from './flake.js';
import { isOpen } from './letter.js';
import { sheet } from './paper.js';
import { FRIENDS as F, PROGRESS as T } from './text.js';

const PICTURE = 40;                                   // how large the small snowflakes are, from the middle to a point, in pixels
const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };
const noon = (y, m, d) => new Date(y, m, d, 12), next = (d, n) => noon(d.getFullYear(), d.getMonth(), d.getDate() + n), isDay = (key) => /^\d{4}-\d\d-\d\d$/.test(key);

// How many lanterns, fireworks and films there have been, and the visitor's wish. It stays in this browser, like the scores in cut.js
const KEY = 'first-snow-did';
const memory = { now: {}, get() { try { return JSON.parse(localStorage.getItem(KEY)) ?? memory.now; } catch { return memory.now; } }, set(what, value) { memory.now = { ...memory.get(), [what]: value }; try { localStorage.setItem(KEY, JSON.stringify(memory.now)); } catch { /* private browsing */ } } };
export const did = { add: (what) => memory.set(what, (memory.get()[what] ?? 0) + 1), set: memory.set };

// The months from the first day until this week, the newest one first. A week is seven days from Monday on, with gaps where nothing is shown
export function calendar(first, now) {
  const monday = (d) => next(d, -((d.getDay() + 6) % 7)), sunday = next(monday(now), 6), months = [];
  for (let m = noon(first.getFullYear(), first.getMonth(), 1); m <= now; m = noon(m.getFullYear(), m.getMonth() + 1, 1)) {
    const end = noon(m.getFullYear(), m.getMonth() + 1, 0), weeks = [];
    for (let d = monday(m > first ? m : first); d <= end && d <= sunday; d = next(d, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => next(d, i)).map((o) => (o >= first && o.getMonth() === m.getMonth() ? o : null)));
    months.unshift({ month: m, weeks });
  }
  return months;
}
// What the calendar and the numbers above it are made from. scores: the result of each day, open: days that were begun and never finished
export function summary({ scores = {}, open = {} }, now) {
  const today = dayOf(now), key = [...Object.keys(scores), ...Object.keys(open)].filter((k) => isDay(k) && k < today).sort()[0], end = noon(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = (key ?? today).split('-').map(Number), first = noon(y, m - 1, d), days = []; for (let o = first; o <= end; o = next(o, 1)) days.push(dayOf(o));
  const solved = days.filter((k) => scores[k]), waiting = scores[today] ? 0 : 1;      // today is still to come, so it doesn't end a row
  let row = 0; while (scores[days[days.length - 1 - waiting - row]]) row++;
  return { first, end, all: days.length, solved: solved.length, average: solved.length ? solved.reduce((n, k) => n + scores[k][0], 0) / solved.length : 0, row };
}

// saved() returns the results, see cut.js. letter() returns the visitor's letter to themselves. toToday() takes them to the snowflake of today. friends: the second page, see friends.js. It is missing as long as there is no database
export function createProgress({ saved, letter, toToday, friends }) {
  const about = el('p'), numbers = el('dl'), all = el('div', { className: 'all' }), facts = el('ul', { className: 'facts' }), close = el('button', { type: 'button', textContent: T.close, onclick: () => dialog.close() }), page = el('div', { className: 'page' }, about, all, facts);
  const toDays = el('button', { type: 'button', textContent: F.days, onclick: () => turn(false) }), toFriends = el('button', { type: 'button', textContent: F.tab, onclick: () => turn(true) }), tabs = el('nav', { className: 'tabs', hidden: !friends }, toDays, toFriends); tabs.setAttribute('aria-labelledby', 'progress-title');
  // from page to page
  function turn(other) {
    page.hidden = numbers.hidden = other; for (const [b, on] of [[toDays, !other], [toFriends, other]]) if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    if (friends) { friends.page.hidden = friends.status.hidden = !other; friends.hide(); for (const b of friends.buttons) b.hidden = true; }
    if (other) friends.show(); else fill();
  }
  const dialog = el('dialog', { id: 'progress', className: 'sheet' }, el('h2', { id: 'progress-title', textContent: T.title }), tabs, numbers, page, ...(friends ? [friends.page, friends.status] : []), el('div', { className: 'actions' }, ...(friends?.buttons ?? []), close));
  dialog.setAttribute('aria-labelledby', 'progress-title'); dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); }; document.body.append(dialog);
  // a snowflake is drawn when it is about to scroll into view
  const eye = new IntersectionObserver((seen) => { for (const { isIntersecting, target } of seen) if (isIntersecting) { eye.unobserve(target); target.replaceChildren(sheet(daily(target.date), PICTURE * Math.min(2, window.devicePixelRatio || 1))); } }, { root: page, rootMargin: '240px' });
  const quiet = (...kids) => { const n = el('span', { className: 'cell' }, ...kids); n.setAttribute('aria-hidden', 'true'); return n; };

  function cell(date, { scores = {}, open = {} }, end) {
    if (!date) return el('li', { className: 'none' });
    const key = dayOf(date), score = scores[key], left = open[key], today = +date === +end, number = el('i', { textContent: date.getDate() }), flake = el('span', { className: 'flake', date });
    if (date > end) return el('li', { className: 'later' }, quiet(number, flake));
    if (score) { eye.observe(flake); return el('li', { className: today ? 'solved now' : 'solved' }, el('span', { className: 'read', textContent: `${T.day(date)}: ${T.result(...score)}` }), quiet(number, flake, el('small', {}, el('b', { textContent: score[0] }), el('span', { textContent: ` ${T.unit(score[0])}` })))); }
    if (today) return el('li', { className: 'today now' }, el('button', { type: 'button', ariaLabel: T.playLong, onclick() { dialog.close(); toToday(); } }, quiet(number, flake, el('small', { textContent: T.play }))));
    return el('li', { className: 'missed' }, el('span', { className: 'read', textContent: `${T.day(date)}: ${left ? T.unfinished : T.missed}` }), quiet(number, flake, el('small', {}, el('span', { textContent: left ? T.unfinished : '' }))));
  }
  // the calendar
  function fill() {
    const now = saved(), sum = summary(now, new Date()), { lanterns, fireworks, sent, wish } = memory.get(), own = letter(); eye.disconnect();
    numbers.replaceChildren(...(sum.solved ? [[T.of(sum.solved, sum.all), T.solved(sum.all)], [String(Math.round(sum.average * 10) / 10), T.average], [String(sum.row), T.row(sum.row)]] : []).map(([n, text]) => el('div', {}, el('dt', { textContent: text }), el('dd', { textContent: n }))));
    about.textContent = sum.solved ? T.about : T.none;
    const week = Array.from({ length: 7 }, (_, i) => el('span', { textContent: T.weekday(noon(2024, 0, 1 + i)) })), head = el('div', { className: 'week' }, ...week); head.setAttribute('aria-hidden', 'true');      // 1 January 2024 was a Monday
    all.replaceChildren(head, ...calendar(sum.first, sum.end).flatMap(({ month, weeks }) => [el('h3', { textContent: T.month(month) }), el('ul', {}, ...weeks.flat().map((d) => cell(d, now, sum.end)))]));
    const lines = [lanterns && T.lanterns(lanterns), fireworks && T.fireworks(fireworks), sent && T.sent(sent), wish && T.wish(wish), own?.on && (isOpen(own) ? T.letterOpen : T.letter(own.on))].filter(Boolean);
    facts.replaceChildren(...lines.map((text) => el('li', { textContent: text, dir: 'auto' }))); facts.hidden = !lines.length;
    // in a full month today is far down, so the page moves until it can be seen, and starts at a whole row
    page.scrollTop = 0; const box = page.getBoundingClientRect(), far = all.querySelector('.now').getBoundingClientRect().bottom - box.bottom + 6;
    if (far > 0) page.scrollTop = Math.min(...[...all.querySelectorAll('.week, h3, li')].map((e) => e.getBoundingClientRect().top - box.top - 2).filter((y) => y >= far));
  }
  return {
    // is there anything to show yet?
    any: () => Object.keys(saved().scores ?? {}).length > 0 || Object.values(memory.get()).some(Boolean) || !!letter()?.on || !!friends?.joined,
    // other: on the page with the friends
    open(other = false) { if (!dialog.open) dialog.showModal(); turn(other); if (!other) (all.querySelector('button') ?? close).focus({ preventScroll: true }); },
  };
}
