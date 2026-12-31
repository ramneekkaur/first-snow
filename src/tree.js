// The wishing tree after the film: reading wishes, hanging one, and playing everyone's tunes as one song.
import { createSong, LENGTH, nameTune, NOTES, rhythm, BEAT, songOf } from './song.js';
import { TREE as T } from './text.js';
import { COLOURS, openWishes, problem, tidy, WISH } from './wishes.js';

const $ = (id) => document.getElementById(id);
const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };

const EVERY = 40;                                     // seconds between looks for new wishes while somebody stands at the first tree

// scene: the drawn trees. lantern(): where the walker's lantern is. celebrate(): a firework over the valley
// travel(then): makes the picture dark for a moment, runs then(), and makes it light again, as if they had walked there
// panel, walkOn: the shared words and buttons, and the way to the next place. ask: the words here while there are no wishes. onHung(text, isNew): the visitor's wish is on the tree, has changed, or was taken down
export function createTree({ scene, sound, lantern, celebrate, time, travel, panel, walkOn, ask, onHung }) {
  let store = null, here = null, state = 'closed', reading = null, tune = nameTune(''), own = false, tall = false, fresh = 0;      // here: the tree they stand at, see wishes.js. fresh: when to look for new wishes
  const { say, button } = panel, hangButton = button(T.hang, write), songButton = button(T.song, sing);
  const mine = () => store?.own, count = (n) => n.toLocaleString('en');

  // the wishes of this tree. On the first one, the visitor's own always hangs too
  function wishes() { const own = !here.tree && mine(); return own ? [own, ...here.wishes.filter((w) => w.id !== own.id)] : here.wishes; }
  // guest: a wish from another tree that somebody wants to read. It hangs here as long as they do
  function hang(guest, slow) {
    const list = wishes(); if (guest && !list.some((w) => w.id === guest.id)) list.push(guest);
    // wishes that already hang keep their branch
    const places = scene.shown.map((w) => list.find((x) => x.id === w.id)), more = list.filter((w) => !places.includes(w));
    for (let i = 0; i < list.length; i++) places[i] ??= more.shift();
    scene.show([...places, ...more].filter(Boolean), time(), slow); scene.grow(here.wishes.length, here.tree, state === 'open'); scene.behind(here.behind, time(), tall); paths();
    if (slow) { const all = scene.arrivals(time()), gap = Math.ceil(all.length / 12); all.forEach((o, i) => { if (i % gap === 0) sound.light(o.x, o.y, o.wait, 0.45); }); }      // a full tree would be too much, so a few of the lights are heard
  }

  // ---- from tree to tree ----
  const older = button(T.older, () => visit(here.tree + 1)), newer = button(T.newer, () => visit(here.tree - 1)), which = el('span'), grove = el('div', { id: 'grove', hidden: true }, older, which, newer); $('panel').prepend(grove);
  function paths() { grove.hidden = !here || here.trees < 2; if (grove.hidden) return; which.textContent = T.which(count(here.tree + 1), count(here.trees)); older.disabled = here.tree >= here.trees - 1; newer.disabled = !here.tree; }
  // then: what happens at the new tree, before the picture is light again
  let going = false, trip = 0;                        // trip: which walk this is. Whoever leaves the valley on the way never arrives
  async function visit(k, then) {
    if (going) return; going = true; const my = ++trip, had = [older, newer].indexOf(document.activeElement); song.stop(); read(null);
    try {
      const next = await store.look(k); if (trip !== my) return;
      await new Promise((there) => travel(() => { here = next; scene.show([], time(), false); scene.grow(here.wishes.length, here.tree, false); hang(null, true); hint(); then?.(); there(); }));
      if (had >= 0) regain(had ? newer : older, had ? older : newer);
    } catch { if (trip === my) say(T.trouble.list); } finally { if (trip === my) going = false; }
  }
  // the buttons are still fading in, so whoever uses the keyboard gets their place back a little later
  function regain(b, other, tries = 6) { if (b.disabled) b = other; b.focus({ preventScroll: true }); if (tries && document.activeElement !== b) setTimeout(regain, 150, b, other, tries - 1); }
  // wishes that others hung in the meantime light up on the first tree
  async function news() {
    fresh = time() + EVERY; if (here.tree || reading || song.on || going || document.querySelector('dialog[open]')) return;
    try { const next = await store.look(0, true); if (state !== 'open' || here.tree || reading || song.on || going) return; const more = next.total !== here.total; here = next; hang(null, true); if (more) hint(); } catch { /* next time */ }
  }

  function hint() {
    offer(); if (!store) return say(state === 'resting' ? ask : T.opening);
    const own = mine(), { total, trees, tree } = here; panel.say(own?.lights && !tree ? T.lit(own.lights) : total ? T.count(total, count(total), trees > 1 && count(trees)) : T.empty, total ? [T.all, showList] : null);
  }
  // first the wish, then the way on
  function offer() {
    const own = store && mine(); hangButton.textContent = own ? T.change : T.hang; songButton.disabled = !here?.total;
    if (!store) panel.buttons(walkOn); else if (own) panel.buttons(walkOn, songButton, hangButton); else panel.buttons(hangButton, songButton, walkOn);
  }

  // ---- reading ----
  function read(wish, play = true) {
    reading = wish; document.body.classList.toggle('reading', !!wish); if (!wish) return;
    $('wish-text').textContent = wish.text; $('wish-name').textContent = wish.name; show(wish);
    scene.ring(wish.id, time()); if (play) sound.tune(wish.tune, rhythm(wish.tune), BEAT * 0.8, { loud: 1.1 });
  }
  function show(wish) {
    const own = wish.id === mine()?.id; $('wish-lights').textContent = wish.lights ? T.given(wish.lights) : '';
    $('give').hidden = own || song.on; $('give').disabled = wish.given; $('give').textContent = wish.given ? T.gave : T.give; $('report').hidden = own || song.on; $('report').textContent = T.report; $('shut').hidden = song.on; $('shut').textContent = T.shut;
  }
  $('give').onclick = async () => {
    const w = reading; $('give').disabled = true; try { Object.assign(w, await store.light(w.id)); hang(reading, false); scene.ring(w.id, time()); sound.tune('024', [0, 0.35, 0.7], BEAT * 0.7, { octave: 2, loud: 0.7 }); if (reading === w) show(w); } catch (e) { say(T.trouble[e.message] ?? T.trouble.lost); if (reading === w) $('give').disabled = false; }
  };
  $('report').onclick = async () => { const w = reading; try { await store.report(w.id); here.wishes = here.wishes.filter((o) => o.id !== w.id); read(null); hang(null, false); say(T.reported); } catch (e) { say(T.trouble[e.message] ?? T.trouble.lost); } };
  $('shut').onclick = () => { read(null); hint(); };

  // ---- the song ----
  const tunes = () => songOf(wishes(), mine()?.id);    // of the tree they stand at
  const song = createSong(sound, {
    sing(wish) { if (wish) { read(wish, false); say(T.singing(tunes().length)); } else { read(null); scene.shown.forEach((w) => scene.ring(w.id, time())); } },
    end(finished) { if (state !== 'open') return; read(null); songButton.textContent = T.song; if (finished) { say(T.sung(tunes().length)); celebrate(); } else hint(); },
  });
  function sing() {
    if (song.on) return song.stop();
    read(null); hang(null, false); song.start(tunes(), time()); songButton.textContent = T.stop; say(T.singing(tunes().length));
  }

  // ---- hanging a wish ----
  const field = (name, extra) => el('input', { name, maxLength: WISH[name], autocomplete: 'off', dir: 'auto', required: true, ...extra });
  const row = (label, input) => el('label', { className: 'row' }, el('span', { textContent: label }), input);
  const swatch = (c) => { const n = el('label', { className: `swatch ribbon-${c}`, title: T.colours[c] }, el('input', { type: 'radio', name: 'colour', value: c, checked: c === 'gold' })); n.firstChild.setAttribute('aria-label', T.colours[c]); return n; };
  const pads = Array.from({ length: NOTES }, (_, i) => { const b = el('button', { type: 'button', className: 'pad', onclick: () => press(i) }); b.setAttribute('aria-label', T.note(i + 1)); b.style.setProperty('--n', i); return b; });
  const dots = Array.from({ length: LENGTH }, () => el('i')), staff = el('div', { className: 'staff' }, ...dots); staff.setAttribute('aria-hidden', 'true');
  const name = field('name'), text = Object.assign(el('textarea', { name: 'text', maxLength: WISH.text, rows: 2, dir: 'auto', required: true, placeholder: T.textHint }), { onkeydown(e) { if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); } } }), told = el('p', { className: 'quiet' }), warn = el('p', { className: 'warn' }); warn.setAttribute('role', 'alert');
  const send = el('button', { className: 'main', textContent: T.send }), hear = el('button', { type: 'button', textContent: T.hear }), undo = el('button', { type: 'button', textContent: T.undo }), back = el('button', { type: 'button', textContent: T.reset }), down = el('button', { type: 'button', textContent: T.down }), leave = el('button', { type: 'button', textContent: T.close });
  const form = el('form', { noValidate: true }, el('h2', { id: 'hang-title', textContent: T.formTitle }), el('p', {}, `${T.public} `, el('a', { href: './privacy.html', target: '_blank', textContent: T.privacy })), row(T.name, name), row(T.text, text),
    el('fieldset', {}, el('legend', { textContent: T.colour }), el('div', { className: 'swatches' }, ...COLOURS.map(swatch))),
    el('div', { className: 'tune' }, el('p', { className: 'quiet', textContent: T.scale }), told, staff, el('div', { className: 'pads' }, ...pads), el('div', { className: 'small' }, hear, undo, back)), warn, el('div', { className: 'actions' }, send, down, leave));
  const dialog = el('dialog', { id: 'hanging', className: 'sheet' }, form); dialog.setAttribute('aria-labelledby', 'hang-title'); document.body.append(dialog);

  let typed = [];                                     // notes the visitor has pressed, empty while the name makes the tune
  function drawTune() {
    const now = own ? typed.join('') : tune; dots.forEach((d, i) => { d.className = i < now.length ? '' : 'empty'; d.style.setProperty('--n', now[i] ?? 2); });
    const who = tidy({ name: name.value }).name; told.textContent = own ? (typed.length < LENGTH ? T.more(LENGTH - typed.length) : T.yours) : who ? T.nameTune(who) : T.nameFirst; back.hidden = !own; hear.disabled = own && typed.length < LENGTH; undo.disabled = !own && !who;
  }
  // the first tap starts a tune of their own. When it is full, a tap only plays the note, so nothing gets lost by mistake
  function press(i) {
    sound.tune(String(i), [0], BEAT, { loud: 1.1 }); if (own && typed.length === LENGTH) { told.textContent = T.full; return; }
    if (!own) { own = true; typed = []; } typed.push(i); warn.textContent = ''; if (typed.length === LENGTH) tune = typed.join(''); drawTune();
  }
  // takes the last note away, also from the tune of the name. Without any notes left, the name makes the tune again
  function unpress() { if (!own) { own = true; typed = [...tune].map(Number); } typed.pop(); if (!typed.length) { own = false; tune = nameTune(name.value); } drawTune(); }
  const play = () => { sound.tune(tune, rhythm(tune), BEAT * 0.8, { loud: 1.1 }); rhythm(tune).forEach((b, i) => setTimeout(() => dots[i].animate?.([{ transform: 'scale(1.9)' }, { transform: 'scale(1)' }], 420), b * BEAT * 800)); };
  hear.onclick = play; undo.onclick = unpress;
  back.onclick = () => { own = false; tune = nameTune(name.value); drawTune(); play(); };
  name.oninput = () => { if (!own) tune = nameTune(name.value); drawTune(); }; name.onchange = () => { if (!own && name.value.trim()) play(); };
  leave.onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog && !text.value) dialog.close(); };        // a stray tap never throws away a written wish
  dialog.onclose = () => { warn.textContent = ''; };
  down.onclick = async () => { try { await store.remove(); here = await store.look(here.tree, true).catch(() => ({ ...here, wishes: here.wishes.filter((o) => o.id !== mine()?.id) })); dialog.close(); form.reset(); own = false; tune = nameTune(''); hang(null, false); hint(); say(T.gone); onHung(''); } catch (e) { warn.textContent = T.trouble[e.message] ?? T.trouble.lost; } };
  form.onsubmit = async (e) => {
    e.preventDefault(); const wish = tidy({ ...Object.fromEntries(new FormData(form)), tune }), bad = problem(wish) ?? (own && typed.length < LENGTH ? 'tune' : null);
    if (bad) { warn.textContent = T.trouble[bad]; (bad === 'name' ? name : bad === 'tune' ? pads[0] : text).focus(); return; }
    send.disabled = true;
    try {
      const moved = !!mine(), w = await store.hang(wish); dialog.close(); read(null); onHung(w.text, !moved);
      const arrive = () => { read(w); if (state !== 'open') return; say(moved ? T.changed : T.hung); if (!moved) setTimeout(celebrate, 900); offer(); panel.focus(); };
      const next = await store.look(0, true).catch(() => null);      // it already hangs there. If the answer gets lost, the tree is shown as it was
      const land = () => { if (moved) { hang(null, false); arrive(); } else { say(T.flying); scene.fly(w.id, lantern(), time(), arrive); } };
      if (here.tree) visit(0, land); else { if (next) here = next; hang(null, false); land(); }
    } catch (err) { warn.textContent = T.trouble[err.message] ?? T.trouble.lost; }
    send.disabled = false;
  };
  function write() {
    song.stop(); const w = mine(); down.hidden = !w; send.textContent = w ? T.save : T.send;
    warn.textContent = ''; if (w) { name.value = w.name; text.value = w.text; form.elements.colour.value = w.colour; own = w.tune !== nameTune(w.name); tune = w.tune; typed = own ? [...tune].map(Number) : []; }
    drawTune(); dialog.showModal();
  }

  // ---- all wishes as a plain list, for finding somebody, for reading in peace and for people who don't use a pointer ----
  const items = el('ul'), quiet = el('p', { className: 'quiet' }), seek = el('input', { type: 'search', autocomplete: 'off', dir: 'auto', maxLength: WISH.name, placeholder: T.find, enterKeyHint: 'search' }), end = el('div', { className: 'end' }), list = el('dialog', { id: 'list', className: 'sheet' }, el('h2', { id: 'list-title', textContent: T.listTitle }), seek, el('div', { className: 'page' }, items, quiet, end), el('div', { className: 'actions' }, el('button', { type: 'button', textContent: T.close, onclick: () => list.close() })));
  seek.setAttribute('aria-label', T.find); quiet.setAttribute('role', 'status'); list.setAttribute('aria-labelledby', 'list-title'); list.onclick = (e) => { if (e.target === list) list.close(); }; document.body.append(list);
  const entry = (w) => el('li', {}, el('button', { type: 'button', dir: 'auto', onclick() { list.close(); hang(w, false); read(w); $('give').hidden ? $('shut').focus() : $('give').focus(); } }, el('span', { textContent: w.text }), el('small', { textContent: w.lights ? `${w.name}, ${T.given(w.lights)}` : w.name })));
  let page = 0, turn = 0;                             // the next tree to add, and which list this is: an answer that comes too late is thrown away
  async function add() {
    if (page === null || !list.open) return; const k = page, now = turn; page = null;
    try {
      const { wishes: more, trees } = await store.look(k); if (now !== turn) return; items.append(...more.map(entry)); quiet.textContent = ''; page = k + 1 < trees ? k + 1 : null;
      if (page !== null) { eye.unobserve(end); eye.observe(end); }
    } catch { if (now === turn) { quiet.textContent = T.trouble.list; page = k; } }
  }
  // the next wishes come when the end of the list is about to be seen
  const eye = new IntersectionObserver((seen) => { if (seen.some((o) => o.isIntersecting)) add(); }, { root: list.querySelector('.page'), rootMargin: '600px 0px' });
  function showList() { song.stop(); seek.value = ''; list.showModal(); list.querySelector('.page').scrollTop = 0; all(); }
  function all() { turn++; page = 0; items.replaceChildren(); quiet.textContent = ''; eye.unobserve(end); eye.observe(end); }
  let typing = 0;
  seek.oninput = () => {
    clearTimeout(typing); const called = tidy({ name: seek.value }).name; if (!called) return all();
    typing = setTimeout(async () => {
      const now = ++turn; page = null;
      try { const found = await store.find(called); if (now !== turn) return; items.replaceChildren(...found.map(entry)); quiet.textContent = found.length ? '' : T.nobody(called); } catch { if (now === turn) quiet.textContent = T.trouble.list; }
    }, 250);
  };

  return {
    get open() { return state === 'open'; },
    get singing() { return song.on; },
    async arrive(isTall) {
      tall = isTall; read(null); const again = !!store;
      if (!again) { state = 'opening'; hint(); try { store = await openWishes(); if (store) here = await store.look(0); } catch { store = null; } if (state !== 'opening') return; }
      state = store ? 'open' : 'resting'; $('sample').hidden = !store?.sample; $('sample').textContent = T.sample;
      if (store) { scene.grow(here.wishes.length, here.tree, false); hang(null, true); fresh = again ? 0 : time() + EVERY; } hint();
    },
    leave() { state = 'closed'; song.stop(); songButton.textContent = T.song; read(null); grove.hidden = true; trip++; going = false; },
    fit(isTall) { if (isTall !== tall) { tall = isTall; if (store && state === 'open') scene.behind(here.behind, time(), tall); } },
    tap(x, y, camera, w, h) {
      if (state !== 'open' || song.on || going) return song.on || going; const wish = scene.find(x, y, camera, w, h, 26); if (wish) { read(wish); return true; }
      if (reading) { read(null); hint(); } const tree = scene.findTree(x, y, camera, w, h); if (tree !== null) visit(tree); return tree !== null;
    },
    tick(now) { scene.tick(now, !!reading && !song.on); song.tick(now); if (state === 'open' && now > fresh) news(); },
  };
}
