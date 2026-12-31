// The snowflake puzzle: look at a finished snowflake, work out how it was cut, unfold and see. Or cut one for a friend.
import { count, daily, dayOf, drawIcon, FIRST, help, marks, MOST, pack, PLACES, prune, puzzle, right, same, SHAPES, STEPS, whole } from './flake.js';
import { createPaper, drawGoal, picture, sheet } from './paper.js';
import { CONTROLS, SNOW as T } from './text.js';

const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };
const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
const empty = () => ({ first: [], after: [] });

// What this visitor has done is kept on their own device. The puzzle also works when that isn't allowed.
// taught: how many lessons are done. scores: the result of each day, [unfolds, hints]. open: snowflakes that aren't finished yet, by day, or by the code of the one a friend sent
const KEY = 'first-snow';
const memory = {
  now: {}, get() { try { return JSON.parse(localStorage.getItem(KEY)) ?? memory.now; } catch { return memory.now; } },
  set(change) { memory.now = { ...memory.get(), ...change }; try { localStorage.setItem(KEY, JSON.stringify(memory.now)); } catch { /* private browsing */ } },
};
// the first version kept only the result of the last day
{ const { day, tries, hints, scores } = memory.get(); if (day) memory.set({ scores: { [day]: [tries, hints], ...scores }, day: undefined, tries: undefined, hints: undefined }); }
// an earlier day can't be played any more, so only how far it got stays
{
  const { scores = {}, open = {} } = memory.get(), today = dayOf(new Date()), past = (key) => /^\d{4}-/.test(key) && key !== today;
  memory.set({ open: Object.fromEntries(Object.entries(open).filter(([key]) => !scores[key]).map(([key, o]) => [key, past(key) ? { tries: o.tries, hints: o.hints } : o])) });
}
const LESSONS = T.lessons.length;                    // the first shows how the paper is folded, the others are the snowflakes in FIRST

// gift: a snowflake that came with the link, by: who sent it. wear: gives the falling snow its shape. panel, walkOn: the shared words and buttons, and the way to the next place
// onSolved: a snowflake is finished. onMade: the visitor cut one of their own. send: takes it to the lantern post. progress: opens the visitor's progress. home: back to the main page
export function createTable({ sound, calm, gift, by, wear, panel, walkOn, send, progress, home, onSolved, onMade }) {
  let kind = 'day', goal = null, flake = empty(), folded = false, past = [], state = 'cut', tries = 0, hints = 0, level = 0, shape = 'triangle', lesson = 0, turn = 0, asked = '', gave = false;
  let date = new Date();                              // the day whose snowflake is on the table
  let aside = null;                                   // the snowflake that waits while somebody looks at the lessons
  let draft = null;                                   // the one for a friend, as long as it hasn't been sent
  let aim = null, glow = null;                        // in a lesson: the cut to make next, on the paper and on the finished snowflake
  const most = () => (kind === 'make' ? MOST : count(goal));

  // ---- the screen ----
  const title = el('h2', { id: 'table-title', dir: 'auto' }), side = button('', null), tally = el('figcaption', { className: 'tally' });
  const other = button('', null);                     // the last link under the title: the visitor's progress, or the way back to today's snowflake
  const numbers = el('div', { className: 'numbers' }, ...T.lessons.map((l, i) => { const b = button(String(i + 1), () => teach(i)); b.setAttribute('aria-label', T.lesson(i + 1, l.title)); return b; })); numbers.setAttribute('role', 'group'); numbers.setAttribute('aria-label', T.lessonsName);
  const wanted = el('canvas'), mine = el('canvas'), paper = createPaper(mine, calm), dots = el('div', { className: 'dots' }), stage = el('div', { className: 'stage' }, mine, dots);
  const left = el('figure', { className: 'goal' }, wanted, el('figcaption', { textContent: T.goal })), rightSide = el('figure', { className: 'mine' }, stage, tally);
  const shapes = el('fieldset', { className: 'shapes' }, el('legend', { textContent: T.shapes }), ...SHAPES.map((s) => { const input = el('input', { type: 'radio', name: 'shape', value: s, checked: s === shape, onchange() { shape = s; guide(); } }); input.setAttribute('aria-label', T.shape[s]); return el('label', { title: T.shape[s] }, input, drawIcon(s)); }));
  const table = el('section', { id: 'table', hidden: true }, el('header', {}, title, button(CONTROLS.home, home), side, other, numbers), el('div', { className: 'both' }, left, rightSide), shapes);
  table.setAttribute('aria-labelledby', 'table-title'); document.getElementById('panel').before(table);
  wanted.setAttribute('role', 'img'); mine.setAttribute('role', 'img');
  const say = (text) => panel.say(text || asked), buttons = panel.buttons;
  const showGoal = () => { if (goal) drawGoal(wanted, goal, hints > 0, glow); }, sheets = () => { paper.fit(); showGoal(); };
  const pick = (s) => { shape = s; shapes.querySelector(`[value=${s}]`).checked = true; };
  new ResizeObserver(() => { if (!table.hidden) { sheets(); if (state === 'solved' || state === 'made') paper.opened(); centre(); } }).observe(stage);

  // while the paper moves nobody can leave for the lessons or another snowflake, but always out of the lessons
  const enter = (next) => { state = next; table.dataset.state = next; side.disabled = other.disabled = next === 'moving' && kind !== 'first'; };

  // ---- the score ----
  const isDay = () => kind === 'day' && dayOf(date), spot = () => isDay() || (kind === 'friend' && pack(gift)), result = () => memory.get().scores?.[isDay()], unfinished = (key) => memory.get().open?.[key];
  // what is on the table is kept after every step, so people can leave and go on later
  function remember(done) {
    const key = spot(), list = { ...memory.get().open }; if (!key) return;
    if (!done && (count(flake) || tries)) list[key] = { flake, folded, past: past.slice(-40), tries, hints }; else delete list[key]; memory.set({ open: list });
  }
  function showTally() { tally.replaceChildren(...(kind === 'first' || kind === 'make' ? [] : [`${T.tally} `, el('b', { textContent: tries })])); }

  // ---- cutting ----
  const at = (p) => flake[folded ? 'after' : 'first'].find((c) => c.p === p);
  const markOf = (p) => p + shape;
  function drawDots() {
    dots.replaceChildren(...(state !== 'cut' ? [] : PLACES[folded ? 'after' : 'first'].map((p) => {
      const o = paper.place(p), has = at(p), b = el('button', { type: 'button', className: has ? 'dot has' : 'dot', onclick: (e) => cut(e.detail ? nearest(e) : p), onpointerenter: (e) => { if (e.pointerType === 'mouse') paper.ghost(has ? null : markOf(p)); }, onpointerleave: () => paper.ghost(aim), onfocus: () => { if (b.matches(':focus-visible')) paper.ghost(at(p) ? null : markOf(p)); }, onblur: () => paper.ghost(aim) });
      b.dataset.p = p; b.setAttribute('aria-label', T.place(p, folded) + (has ? `, ${T.shape[has.s]}` : '')); b.style.left = `${o.x * 100}%`; b.style.top = `${o.y * 100}%`; b.style.setProperty('--dx', o.dx); b.style.setProperty('--dy', o.dy); return b;
    })));
  }
  // on a small phone the dots are close together, so a tap goes to the one it is nearest to
  const nearest = (e) => [...dots.children].map((b) => { const r = b.getBoundingClientRect(); return [Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY), b.dataset.p]; }).sort((a, b) => a[0] - b[0])[0][1];
  const keep = () => past.push({ flake, folded });
  function cut(p) {
    if (state !== 'cut') return; const when = folded ? 'after' : 'first', has = at(p), others = flake[when].filter((c) => c.p !== p);
    if (!has && count(flake) >= most()) return say(kind === 'make' ? T.full(MOST) : T.used(most()));
    const gone = has?.s === shape, rest = { ...flake, [when]: others }, next = gone ? rest : { ...rest, [when]: [...others, { p, s: shape }] };
    if (!gone && marks(next).size === marks(rest).size) return say(T.there(folded));                       // a cut that would change nothing isn't used up
    keep(); flake = next;
    paper.show(flake, folded, gone ? null : markOf(p)); if (gone) sound.rustle(0.5); else sound.snip(p[0] === 'a' ? 0.3 : 0.6); tellLeft(); ready(p);
  }
  // closes the extra fold, or opens only that one. The cuts stay as they are. Returns false if another snowflake was laid on the table meanwhile
  async function turnPaper(on) { const run = turn; enter('moving'); drawDots(); buttons(); sound.rustle(); await paper.fold(on); if (run !== turn) return false; folded = on; enter('cut'); return true; }
  async function foldStep() { if (state !== 'cut') return; keep(); if (!(await turnPaper(!folded))) return; say(folded ? T.folded : count(flake) ? T.opened : ''); ready(); start(); }
  async function undo() {
    const last = state === 'cut' && past.pop(); if (!last) return; const turns = folded !== last.folded; if (turns && !(await turnPaper(last.folded))) return;
    ({ flake, folded } = last); paper.show(flake, folded); tellLeft(); ready(); if (turns) start(); else (past.length ? back : dots.firstChild).focus({ preventScroll: true });
  }
  const start = () => dots.querySelector('.dot')?.focus({ preventScroll: true });
  // how many cuts are left, or what to do when there are none yet
  function tellLeft() { const n = count(flake), rest = most() - n; say(!n ? '' : kind === 'make' ? T.made(n) : rest ? T.left(rest) : T.last(n)); }
  // the buttons while cutting. p: the place that should keep the keyboard focus
  const open = button(T.unfold, unfold), back = button(T.undo, undo), refold = button(T.back, foldBack), hint = button(T.hint, giveHint), step = button(T.fold, foldStep);
  function ready(p) {
    drawDots(); mine.setAttribute('aria-label', folded ? T.paperMore : T.paper);
    open.disabled = !count(flake); back.disabled = !past.length; step.textContent = folded ? T.openOne : T.fold; buttons(open, step, back, tries > 1 && kind !== 'make' && !guided() && hint); guide(); showTally(); remember();
    if (p) dots.querySelector(`[data-p=${p}]`)?.focus({ preventScroll: true });
  }

  // ---- the lessons ----
  const guided = () => kind === 'first' && !!T.lessons[lesson].cuts, only = (c, when) => ({ ...empty(), [when]: [c] });
  // Looks at what is on the paper and shows the next thing to do: it glows, and the words say why. Any order is fine, and mistakes are too
  function guide() {
    const on = guided() && state === 'cut', L = T.lessons[lesson]; table.classList.toggle('guided', on); if (!on) return;
    const good = right(flake, goal), has = marks(flake), [when, c] = ['first', 'after'].flatMap((w) => goal[w].map((o) => [w, o])).find(([w, o]) => [...marks(only(o, w))].some((m) => !has.has(m))) ?? [];
    const wrong = ['first', 'after'].some((w) => flake[w].some((o) => !good[w].includes(o) && !(w === when && o.p === c.p)));      // a wrong shape in the right place only needs other scissors
    let next, text; aim = null;
    if (wrong) [next, text] = [back, T.wrongCut]; else if (!c) [next, text] = [open, L.last];
    else if (folded !== (when === 'after')) [next, text] = [step, folded ? T.wider : L.fold];
    else if (shape !== c.s) [next, text] = [shapes.querySelector(`[value=${c.s}]`).parentNode, L.cuts[c.p][0]];
    else { [next, text] = [dots.querySelector(`[data-p=${c.p}]`), L.cuts[c.p][1]]; aim = markOf(c.p); }
    for (const o of [open, step, back, ...shapes.querySelectorAll('label'), ...dots.children]) o.classList.toggle('next', o === next);
    glow = c ? only(c, when) : null; showGoal(); paper.ghost(aim); say(text);
  }
  // the first lesson: the open paper, folded by the visitor. n: how many folds are made
  function folding(n) {
    const { steps } = T.lessons[0], last = n === steps.length - 1; enter('fold'); say(steps[n]); mine.setAttribute('aria-label', steps[n]); if (last) learn();
    buttons(last ? button(T.next, () => teach(1)) : button(T.foldIt, async () => { const run = turn; if (state !== 'fold') return; enter('moving'); sound.rustle(); await paper.foldTo(n + 1); if (run === turn) folding(n + 1); })); panel.focus();
  }
  // returns true if this lesson was done before
  function learn() { const n = memory.get().taught ?? 0; memory.set({ taught: Math.max(n, lesson + 1) }); return n > lesson; }

  // ---- opening ----
  async function unfold() {
    const run = turn; if (state !== 'cut' || !count(flake)) return; if (kind !== 'make') { tries++; showTally(); if (!same(flake, goal)) remember(); } enter('moving'); drawDots(); buttons(); say(' ');
    await paper.open((i, n) => { sound.rustle(0.8); sound.note((i + 1) / 9 + (i === n - 1 ? 0.12 : 0), 0, 1.1); }); if (run !== turn) return;
    if (!whole(flake)) { sound.fall(); await paper.apart(); if (run !== turn) return; enter('wrong'); say(T.apart); return again(); }
    if (kind === 'make') return made();
    if (same(flake, goal)) return solved();
    enter('wrong'); say(kind === 'first' ? T.compare : tries === 1 ? T.notYet : T.stillNot); again();
  }
  function made() { enter('made'); drawDots(); say(T.yours); mine.setAttribute('aria-label', T.flake(count(flake))); onMade(prune(flake)); buttons(button(T.send, () => send()), button(T.save, () => save(prune(flake), T.byMe)), refold); panel.focus(); }
  const again = () => { buttons(refold); panel.focus(); };
  async function foldBack() { const run = turn; enter('moving'); buttons(); sound.rustle(); await paper.close(); if (run !== turn) return; enter('cut'); if (tries > 1 && kind !== 'make' && !hints) say(T.stuck); else tellLeft(); ready(); panel.focus(); }

  function giveHint() {
    const last = () => hint.focus({ preventScroll: true });
    if (hints > 1 && same(flake, goal)) return say(T.hintDone);
    hints++; if (hints === 1) { showGoal(); say(T.hintFold); ready(); return last(); }
    const good = right(flake, goal); if (hints === 2) { say(T.hintRight(count(good), count(flake))); ready(); return last(); }
    keep(); flake = help(flake, goal); folded = flake.after.length > 0; paper.show(flake, folded); sound.snip(0.5); say(same(flake, goal) ? T.hintDone : T.hintCut); ready(); last();
  }

  // ---- solved ----
  // the opened snowflake moves to the middle of the night
  function centre() {
    if (state !== 'solved') return stage.style.removeProperty('--go'); stage.style.setProperty('--go', '0px 0px');
    // beside the walker on a wide screen, above them on a tall one
    const wide = innerWidth > innerHeight, w = mine.clientWidth / 1.44, a = rightSide.getBoundingClientRect(), x = a.x + a.width / 2, y = a.y + w / 2 * a.height / rightSide.offsetHeight;
    stage.style.setProperty('--go', `${innerWidth * (wide ? 0.31 : 0.5) - x}px ${innerHeight * (wide ? (innerHeight > 460 ? 0.42 : 0.37) : 0.31) - y}px`);
  }
  function solved(quiet) {
    enter('solved'); drawDots(); mine.setAttribute('aria-label', T.flake(count(goal))); wear(sheet(goal, 124, { plain: true })); if (!quiet) sound.solved(marks(goal).size);
    if (kind === 'friend') gave = true;
    // the first result of a day stays
    const day = isDay(), was = result(), [n, h] = was ?? [tries, hints], isToday = day === dayOf(new Date()); remember(true); if (day && !was) memory.set({ scores: { ...memory.get().scores, [day]: [n, h] } });
    const before = kind === 'first' && learn(); if (!before) onSolved(quiet || !!was);      // a lesson counts once, and so does a day
    asked = kind === 'first' ? T.lessons[lesson].done : `${day && was ? T.already(isToday) : T.yes} ${T.score(n, h)}${isToday ? ` ${T.tomorrow}` : ''}`; say('');
    if (kind === 'first') { const last = lesson === LESSONS - 1; side.hidden = last; buttons(last ? button(aside ? T.resume.join('') : T.toDay, () => leave()) : button(T.next, () => teach(lesson + 1)), walkOn); }
    else {
      const mail = kind === 'friend' ? button(T.tell(by), () => tell(T.told(n), '')) : button(T.share, () => tell(!day ? T.result(n) : isToday ? T.dayResult(n) : T.pastResult(date, n), location.origin + location.pathname));
      const others = [...(kind === 'friend' ? [] : [button(T.more, more)]), mail, button(T.save, () => save(goal, ''))];
      buttons(walkOn, kind === 'friend' ? button(T.cutBack(by), make) : gift && !gave ? button(T.toFriend, friend) : button(T.make, make), button(T.others, () => { buttons(walkOn, ...others); others[0].focus({ preventScroll: true }); }));
    }
    centre(); panel.focus();
  }
  async function tell(text, url) {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share(url ? { text, url } : { text }).catch(() => {});
    const all = `${text} ${url}`.trim(); try { await navigator.clipboard.writeText(all); say(T.copied); } catch { say(all); }
  }
  async function save(what, from) {
    const blob = await picture(what, { title: T.can, line: T.madeWith(count(what)), from, site: /^(localhost|[\d.]+)$/.test(location.hostname) ? '' : location.host }), file = new File([blob], 'snowflake.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    const a = el('a', { href: URL.createObjectURL(blob), download: 'snowflake.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say(T.saved);
  }

  // ---- what is on the table ----
  // was: how the snowflake was left before, if it was
  function lay(next, puzzle, head, text, was) {
    stash(); turn++; kind = next; goal = puzzle; ({ flake = empty(), folded = false, past = [], tries = 0, hints = 0 } = was ?? {}); past = [...past]; aim = glow = null; enter('cut'); table.dataset.kind = next; title.textContent = head; asked = text; say('');
    // the way into the lessons, and out of them (small phones only show the first word of it). From every other snowflake there is a way back to today's
    const inside = next === 'first'; side.hidden = false; side.replaceChildren(...(!inside ? [T.teach] : (aside ? T.resume : T.skip).map((t) => el('span', { textContent: t })))); side.onclick = inside ? leave : look; other.hidden = inside; other.textContent = next === 'day' ? T.progress : T.out; other.onclick = next === 'day' ? progress : () => today(); numbers.hidden = !inside; [...numbers.children].forEach((b, i) => (i === lesson ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    left.hidden = !goal; if (goal) wanted.setAttribute('aria-label', T.flake(count(goal))); stage.style.removeProperty('--go'); sheets(); paper.sweep(); paper.show(flake, folded);
    if (inside && !lesson) { enter('fold'); drawDots(); paper.opened(); return folding(0); }
    if (was?.state === 'solved' || was?.state === 'made') { showTally(); paper.opened(); return was.state === 'made' ? made() : solved(true); }
    if (count(flake)) tellLeft(); ready(); start();
  }
  const teach = (i) => { lesson = i; pick('triangle'); lay('first', FIRST[i - 1] ?? null, T.lessons[i].title, T.lessons[i].text ?? ''); };
  // the snowflake on the table waits, and is laid back just as it was
  function look() { aside = { kind, goal, flake, folded, past, tries, hints, shape, state, head: title.textContent, asked }; teach(0); }
  function leave() {
    const a = aside; aside = null; if (!a) { memory.set({ taught: LESSONS }); return today(); }
    pick(a.shape); lay(a.kind, a.goal, a.head, a.asked, a);
  }
  const friend = () => lay('friend', gift, T.from(by), T.which(count(gift)), unfinished(pack(gift)));
  const more = () => { const step = STEPS[Math.min(level++, STEPS.length - 1)]; lay('more', puzzle((Math.random() * 2 ** 32) >>> 0, step), T.moreTitle, T.which(step[0])); };
  const make = () => lay('make', null, T.makeTitle, T.makeText, draft);
  const stash = () => { if (kind === 'make') draft = count(flake) ? { flake, folded, past, state: state === 'made' ? 'made' : 'cut' } : null; };
  // the snowflake of today goes on where it was left, or lies there finished
  function today() {
    const now = new Date(), key = dayOf(now), { taught = 0, scores } = memory.get(), left = unfinished(key); if (!gift && taught < LESSONS && !scores?.[key] && !left) return teach(taught);
    date = now; const g = daily(now); lay('day', g, T.day(now), T.which(count(g)), scores?.[key] ? { state: 'solved', flake: g } : left);
  }

  return {
    show() { table.hidden = false; level = 0; if (gift && !gave) friend(); else today(); },
    hide() { stash(); kind = ''; turn++; aside = null; table.hidden = true; },
    // shows today's snowflake, if it isn't on the table already
    today() { if (isDay() !== dayOf(new Date())) today(); },
    sent() { draft = null; },                         // the snowflake for a friend is on its way
    saved: memory.get,
    // results from the visitor's other devices. The database keeps the first one of each day, so they are the ones that count
    take(days) { const { scores, open = {} } = memory.get(); memory.set({ scores: { ...scores, ...days }, open: Object.fromEntries(Object.entries(open).filter(([key]) => !days[key])) }); },
    forget() { memory.set({ scores: {}, open: {} }); },
  };
}
