// The page "Friends" in My progress: joining, the board of the week, giving away a link, and the account.
import { account, NAME } from './account.js';
import { clean, personal } from './personal.js';
import { FRIENDS as T } from './text.js';

const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };
const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
const hide = (n) => { n.setAttribute('aria-hidden', 'true'); return n; };
const LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const APP = /FBAN|FBAV|Instagram|Snapchat|musical_ly|TikTok|LinkedInApp|Line\/|; wv\)/;      // browsers inside other apps, where Google refuses to work

// scores(): the results of this browser. onNews(me): everything from the database has arrived. onLeft(): they signed out or deleted everything. onChange(): they joined, or answered a friend link. open(): shows this page
export function createFriends({ scores, onNews, onLeft, onChange, open }) {
  let atAccount = false, busy = false, waiting = false, turn = 0, held = null;      // atAccount: the page "My account" is shown instead of the board. held: what had the keyboard focus before something was done
  const body = el('div'), page = el('div', { className: 'page friends' }, body), said = el('p'), link = el('input', { readOnly: true, hidden: true, onfocus() { this.select(); } }), status = el('div', { className: 'said' }, said, link); said.setAttribute('role', 'status'); link.setAttribute('aria-label', T.link);
  const say = (text = '') => { said.textContent = text; link.hidden = true; }, trouble = (e) => say(T.trouble[e.message] ?? T.trouble.lost);

  // the question of a friend link: { code, name }
  let asked = null, note = '';                        // note: what the first screen says about it
  const wants = !personal.friend ? null : account.who(personal.friend).then((o) => {
    const name = clean(o?.name, NAME); note = !o ? T.trouble.gone : o.me ? T.trouble.self : o.already ? T.already(name) : T.wants(name); if (o && !o.me && !o.already) asked = { code: personal.friend, name };
  }, () => { note = T.trouble.lost; });

  // Does one thing at a time. While it runs, no button on this page works
  async function run(what) {
    if (busy) return; busy = true; paint(); let bad = null; try { await what(); } catch (e) { bad = e; } busy = false; paint(); onChange(); if (bad) trouble(bad);
  }
  async function refresh() { const my = ++turn; const me = await account.sync(scores()); if (me && my === turn) onNews(me); }
  async function befriend() {
    const { code, name } = asked;
    try { await account.add(code); asked = null; note = T.friends(name); await refresh(); say(note); } catch (e) { if (asked && e.message !== 'lost') { asked = null; note = T.trouble[e.message] ?? ''; } throw e; } finally { if (!asked) { history.replaceState(null, '', location.pathname + location.search); } }
  }

  // ---- joining ----
  const about = el('p'), name = el('input', { name: 'name', maxLength: NAME, autocomplete: 'nickname', dir: 'auto' }), label = el('span'), go = el('button', { className: 'main' });
  const form = el('form', { noValidate: true, onsubmit(e) {
    e.preventDefault(); const called = clean(name.value, NAME), first = !account.me; if (!called) { name.focus(); return trouble(new Error('name')); }
    run(async () => { await account.join(called); await refresh(); say(first ? '' : T.saved); if (first && asked) await befriend(); });
  } }, el('label', { className: 'row' }, label, name), go);
  const google = el('button', { type: 'button', className: 'google', onclick: () => run(async () => { say(T.going); await account.toGoogle({ yes: !!asked }); say(); await refresh(); if (asked && account.me) await befriend(); }) }); google.innerHTML = LOGO; google.append(el('span', { textContent: T.google }));
  const inside = APP.test(navigator.userAgent), more = el('p', { className: 'quiet' }), other = el('div', { className: 'other', hidden: true }, inside ? el('p', { className: 'quiet', textContent: T.inside }) : google); let offered = false;
  const what = () => el('a', { href: './privacy.html', target: '_blank', textContent: T.what });
  // coming back from Google, the page may still be as they left it
  addEventListener('pageshow', (e) => { if (e.persisted && busy) { busy = false; say(); paint(); } });

  function joining() {
    const known = account.google; about.textContent = asked ? T.wants(asked.name) : known ? T.almost : T.about; label.textContent = asked ? T.callYou(asked.name) : T.name; go.textContent = asked ? T.yes : T.join;
    if (known && !name.value) name.value = clean(known.name, NAME); other.hidden = !offered || !!known; more.replaceChildren(known ? '' : `${offered ? T.differ : T.hereOnly} `, what()); body.replaceChildren(about, form, other, more);
  }

  // ---- the board ----
  const monday = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 12); }, day = (n) => { const d = monday(); d.setDate(d.getDate() + n); return d; };
  function row(o) {
    const today = (new Date().getDay() + 6) % 7, marks = o.days.map((n, i) => el('span', { className: n ? 'mark' : i > today ? 'mark later' : 'mark none', textContent: n || '', title: `${T.weekday(day(i))}: ${T.points(n)}` })); marks.forEach((m, i) => m.style.setProperty('--n', o.days[i]));
    return el('li', { className: o.me ? 'me' : '' }, el('span', { className: 'read', textContent: T.row(o.place, o.me ? T.you : o.name, o.points) }), hide(el('span', { className: 'place', textContent: o.place })), hide(el('span', { className: 'name', dir: 'auto', textContent: o.me ? T.me(o.name) : o.name })), hide(el('span', { className: 'marks' }, ...marks)), hide(el('span', { className: 'sum', textContent: o.points })));
  }
  function board({ week, last }) {
    const best = last.filter((o) => o.place === 1 && o.points), head = hide(el('div', { className: 'names' }, ...Array.from({ length: 7 }, (_, i) => el('span', { textContent: T.letter(day(i)) }))));
    body.replaceChildren(el('div', { className: 'head' }, el('h3', { textContent: T.week(day(0), day(6)) }), head), el('ol', {}, ...week.map(row)), ...(week.length < 2 ? [el('p', { textContent: T.alone })] : []), ...(last.length > 1 && best.length ? [el('p', { textContent: T.won(best.map((o) => (o.me ? T.you : o.name)), best[0].points) })] : []), el('p', { className: 'quiet', textContent: T.rule }));
  }
  async function give() {
    const url = `${location.origin}${location.pathname}#friend=${account.me.code}`; say();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ text: T.invite, url }).then(() => say(T.shared), () => {});
    try { await navigator.clipboard.writeText(`${T.invite} ${url}`); say(T.copied); } catch { say(T.failed); link.hidden = false; link.value = url; link.focus(); }
  }

  // ---- my account ----
  // asks once more before it does something that can't be undone
  const sure = (text, again, act) => { const b = button(text, () => { if (b.textContent === again) return run(act); b.textContent = again; setTimeout(() => { b.textContent = text; }, 5000); }); return b; };
  function mine(me) {
    const friends = me.week.filter((o) => !o.me); if (document.activeElement !== name) name.value = me.name; label.textContent = T.yourName; go.textContent = T.save; other.hidden = !offered || me.google; more.replaceChildren(me.google ? T.withGoogle : offered ? T.withName : T.here);
    body.replaceChildren(form, more, other,
      ...(friends.length ? [el('h3', { textContent: T.yours }), el('ul', { className: 'yours' }, ...friends.map((o) => { const b = sure(T.end, T.sure, async () => { await account.end(o.id); await refresh(); say(T.ended(o.name)); }); b.setAttribute('aria-label', `${T.end}: ${o.name}`); return el('li', {}, el('span', { dir: 'auto', textContent: o.name }), b); })), el('p', { className: 'quiet', textContent: T.endAbout })] : []),
      el('div', { className: 'acts' }, button(T.renew, () => run(async () => { await account.renew(); await refresh(); say(T.renewed); })), ...(me.google ? [button(T.out, () => run(async () => { await account.leave(scores()); onLeft(true); }))] : []), sure(T.remove, T.sureAll, async () => { await account.remove(); onLeft(false); })),
      el('p', { className: 'quiet' }, `${me.google ? `${T.outAbout} ` : ''}${T.removeAbout} `, what()));
  }

  // ---- the page ----
  const add = button(T.add, give, 'main'), toAccount = button(T.account, () => { atAccount = !atAccount; say(); paint(); page.scrollTop = 0; });
  function paint() {
    const { me } = account; if (body.contains(document.activeElement)) held = document.activeElement; if (!me) atAccount = false;
    if (me?.week) (atAccount ? mine : board)(me); else if (waiting) body.replaceChildren(el('p', { textContent: T.wait })); else if (me) body.replaceChildren(el('p', { textContent: T.trouble.list }), button(T.again, show)); else joining();
    add.hidden = !me?.week || atAccount; toAccount.hidden = !me?.week; toAccount.textContent = atAccount ? T.back : T.account; for (const b of page.querySelectorAll('button')) b.disabled = busy; add.disabled = toAccount.disabled = busy;
    if (busy) return; if (held && [document.body, null].includes(document.activeElement)) (body.contains(held) ? held : body.querySelector('button') ?? add).focus({ preventScroll: true }); held = null;
  }
  async function show() {
    account.offers().then((yes) => { if (offered !== yes) { offered = yes; paint(); } }); waiting = !!account.me && !account.me.week; paint(); if (!account.me && matchMedia('(hover: hover)').matches) name.focus({ preventScroll: true });      // on a phone that would open the keyboard at once
    if (busy) return; if (asked && account.me) return run(befriend); try { await refresh(); } catch (e) { if (account.me) trouble(e); } waiting = false; if (!busy) paint();
  }
  return {
    page, status, buttons: [add, toAccount], wants, show, hide() { atAccount = false; say(); },
    get asked() { return asked; }, get note() { return note; }, get joined() { return !!account.me; },
    // sends new results and fetches the ones from other devices, without a word
    quiet() { if (account.me && !busy) refresh().catch(() => {}); },
    // back from Google
    async returned() {
      waiting = true; open(); await wants; waiting = false;
      return run(async () => { say(T.coming); await account.returned(); await refresh(); say(); if (asked && account.back.yes && account.me) await befriend(); });
    },
  };
}
