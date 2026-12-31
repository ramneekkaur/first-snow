// The private page: how many people have been here, everybody who joined, and everybody who hung a wish. Only accounts in snow.keepers can see anything, see supabase/schema.sql.
import './pages.css';
import { call, connected, signing } from './base.js';
import { dayOf } from './flake.js';
import { KEEPER as T } from './text.js';

const DAYS = 30, KEY = 'first-snow-keeper';
const root = document.getElementById('keeper'), el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };
const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className }), number = (n) => (n ?? 0).toLocaleString('en');
const back = (n) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12); }, short = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const moment = (s) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

if (!connected) root.append(el('h1', { textContent: T.title }), el('p', { textContent: T.off })); else begin();

async function begin() {
  const auth = await signing(KEY), { data: { session } } = await auth.getSession(); if (session) open(auth); else door(auth);
}

function door(auth, trouble = '') {
  const email = el('input', { type: 'email', name: 'email', autocomplete: 'username', required: true }), word = el('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true }), go = el('button', { className: 'main', textContent: T.go }), warn = el('p', { className: 'warn', textContent: trouble }); warn.setAttribute('role', 'alert');
  const form = el('form', { async onsubmit(e) {
    e.preventDefault(); go.disabled = true; warn.textContent = '';
    const { error } = await auth.signInWithPassword({ email: email.value, password: word.value }); go.disabled = false;
    if (error) warn.textContent = error.status === 400 ? T.wrong : T.lost; else open(auth);
  } }, el('label', {}, el('span', { textContent: T.email }), email), el('label', {}, el('span', { textContent: T.word }), word), go, warn);
  root.replaceChildren(el('h1', { textContent: T.title }), el('p', { textContent: T.only }), form);
}

async function open(auth) {
  const leave = async () => { await auth.signOut({ scope: 'local' }); door(auth); };
  const news = el('p', { className: 'quiet' }), numbers = el('div'), warn = el('p', { className: 'warn' }); warn.setAttribute('role', 'status');
  const people = shelf('keeper_people', member, T.findPeople, T.nobodyYet), hanging = shelf('keeper_wishes', entry, T.find, T.none);
  root.replaceChildren(el('div', { className: 'top' }, el('h1', { textContent: T.title }), button(T.again, () => all()), button(T.leave, leave)), news, warn, numbers, el('h2', { textContent: T.people }), ...people.nodes, el('h2', { textContent: T.wishes }), ...hanging.nodes);

  async function count() {
    const n = await call('keeper_numbers', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone, days: DAYS + 2 }), days = Array.from({ length: DAYS }, (_, i) => back(i)), of = (what, d) => n.days.find((o) => o.what === what && o.day === dayOf(d))?.n ?? 0, sum = (what, k) => days.slice(0, k).reduce((s, d) => s + of(what, d), 0);
    news.textContent = T.news(number(n.hanging), n.waiting); const what = Object.keys(T.what), line = (tag, cells) => el('tr', {}, ...cells.map((c, i) => el(i ? tag : 'th', { textContent: c })));
    const table = el('table', {}, el('thead', {}, line('th', ['', ...T.when])), el('tbody', {}, ...what.map((w) => line('td', [T.what[w], ...[of(w, days[0]), of(w, days[1]), sum(w, 7), n.total[w]].map(number)]))));
    // visitors of each day, the newest on the right
    const most = Math.max(1, ...days.map((d) => of('visit', d))), tip = el('div', { className: 'tip', hidden: true });
    const bars = el('div', { className: 'bars' }, ...days.toReversed().map((d) => {
      const v = of('visit', d), bar = el('i'), slot = el('div', { tabIndex: 0 }, bar), show = () => { tip.hidden = false; tip.textContent = T.day(short(d), number(v)); const r = slot.getBoundingClientRect(), b = bars.getBoundingClientRect(), half = tip.offsetWidth / 2; tip.style.left = `${Math.min(b.width - half, Math.max(half, r.x - b.x + r.width / 2))}px`; };
      bar.style.height = v ? `${Math.max(2, (v / most) * 100)}%` : 0; slot.setAttribute('role', 'img'); slot.setAttribute('aria-label', T.day(short(d), number(v))); slot.onpointerenter = slot.onfocus = show; slot.onpointerleave = slot.onblur = () => { tip.hidden = true; }; return slot;
    }), tip);
    const chart = el('figure', { className: 'chart' }, el('figcaption', { textContent: T.chart(DAYS, number(most)) }), bars, el('div', { className: 'days' }, el('span', { textContent: short(days[DAYS - 1]) }), el('span', { textContent: T.when[0] })));
    const each = el('details', {}, el('summary', { textContent: T.each }), el('div', { className: 'wide' }, el('table', {}, el('thead', {}, line('th', ['', ...what.map((w) => T.what[w])])), el('tbody', {}, ...days.map((d) => line('td', [short(d), ...what.map((w) => number(of(w, d)))]))))));
    each.open = !!numbers.querySelector('details')?.open; numbers.replaceChildren(table, chart, each);
  }

  // a list with a search. from: the function that gives the next 50, draw: makes one entry, none: when it is empty
  function shelf(from, draw, find, none) {
    const list = el('ul', { className: 'shelf', id: from }), more = button(T.more, () => add()), seek = el('input', { type: 'search', placeholder: find }); seek.setAttribute('aria-label', find); let skip = 0, turn = 0, typing = 0;
    async function add(fresh) {
      if (fresh) { skip = 0; turn++; } const now = turn, got = await call(from, { skip, called: seek.value }).catch(trouble); if (!got || now !== turn) return;
      if (fresh) list.replaceChildren(); skip += got.length; list.append(...got.map(draw)); more.hidden = got.length < 50; if (!skip) list.append(el('li', { textContent: seek.value ? T.nobody : none }));
    }
    seek.oninput = () => { clearTimeout(typing); typing = setTimeout(() => add(true), 300); }; return { nodes: [seek, list, more], add };
  }
  // sure: what the button says before it really does it
  function act(label, name, what, sure) { const b = button(label, async () => { if (sure && b.textContent !== sure) { b.textContent = sure; setTimeout(() => { b.textContent = label; }, 4000); return; } b.disabled = true; try { await call(name, what); warn.textContent = ''; await all(); } catch (e) { b.disabled = false; trouble(e); } }); return b; }
  function member(p) {
    const doIt = (label, what, sure) => act(label, 'keeper_person_act', { person: p.id, act: what }, sure);
    return el('li', { className: p.blocked ? 'gone' : '' }, el('p', { className: 'words', dir: 'auto', textContent: p.name }), el('p', { className: 'quiet', textContent: [T.joined(moment(p.joined_at)), p.google ? T.google : T.browser, T.solved(p.solved)].join(' · ') }), ...(p.blocked ? [el('p', { className: 'state', textContent: T.isBlocked })] : []),
      el('div', {}, p.blocked ? doIt(T.unblock, 'unblock') : doIt(T.block, 'block', T.sureBlock), doIt(T.remove, 'delete', T.sureAll)));
  }
  function entry(w) {
    const doIt = (label, what, sure) => act(label, 'keeper_act', { wish: w.id, act: what }, sure);
    const state = [w.blocked && T.blocked, w.hidden && !w.blocked && T.hidden, w.reports > 0 && T.reported(w.reports)].filter(Boolean).join(' · ');
    return el('li', { className: w.hidden ? 'gone' : '' }, el('p', { className: 'words', textContent: w.text, dir: 'auto' }), el('p', { dir: 'auto', textContent: w.name }), el('p', { className: 'quiet', textContent: [moment(w.hung_at), w.changed_at && T.changed(moment(w.changed_at)), w.lights && T.lights(w.lights)].filter(Boolean).join(' · ') }), ...(state ? [el('p', { className: 'state', textContent: state })] : []),
      el('div', {}, ...(w.hidden || (w.reports && !w.checked) ? [doIt(w.hidden ? T.show : T.fine, 'show')] : []), ...(w.hidden ? [] : [doIt(T.hide, 'hide')]), doIt(T.remove, 'delete', T.sure), ...(w.blocked ? [] : [doIt(T.block, 'block', T.sureBlock)])));
  }
  function trouble(e) { if (e.message === 'keeper') { auth.signOut({ scope: 'local' }); door(auth, T.notYou); } else warn.textContent = T.lost; }
  const all = () => Promise.all([count().catch(trouble), people.add(true), hanging.add(true)]);
  all();
}
