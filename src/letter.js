// A letter to yourself: written at the sunrise, closed until the next New Year's Eve. It travels inside its own link, see personal.js.
// Two sheets: the paper, to write on and to read, and a dark one that asks where the link should wait.
import { daily, dayOf } from './flake.js';
import { sheet } from './paper.js';
import { buildLetter, LETTER as MOST, measure, personal, readLetter } from './personal.js';
import { LETTER as T, TITLE } from './text.js';

const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };
const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
const DAY = 864e5, noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
const FOLD = 620;                                     // how long the paper takes to fold, in thousandths of a second. The same number is in style.css

export const isOpen = (letter) => !letter.on || dayOf(new Date()) >= dayOf(letter.on);
export const daysTo = (day) => Math.round((day - noon(new Date())) / DAY);
// the next 31 December that is more than 30 days away
export function nextEve(from = new Date()) { const eve = new Date(from.getFullYear(), 11, 31, 12); return Math.round((eve - noon(from)) / DAY) > 30 ? eve : new Date(from.getFullYear() + 1, 11, 31, 12); }

// The letter is also remembered in this browser, so its link can be found again. kept: the visitor has taken the link with them. changed: they have changed it, which is possible only once
const KEY = 'first-snow-letter';
const memory = { now: null, get() { try { return JSON.parse(localStorage.getItem(KEY)) ?? memory.now; } catch { return memory.now; } }, set(all) { memory.now = all; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private browsing */ } } };

// ---- calendars ----
const plain = (d) => dayOf(d).replace(/-/g, ''), after = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12);
export const googleLink = ({ on, since }, link) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: T.event(since), dates: `${plain(on)}/${plain(after(on))}`, details: `${T.eventText} ${link}` })}`;
// one day in the calendar with a reminder at ten in the morning. No line may be longer than 75 bytes, so long ones go on in the next line after a space
export function calendarFile({ on, since }, link) {
  const words = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), size = (c) => new TextEncoder().encode(c).length;
  const fold = (line) => { let out = '', n = 0; for (const c of line) { if (n + size(c) > 74) { out += '\r\n '; n = 1; } out += c; n += size(c); } return out; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//First Snow//Letter//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${Date.now().toString(36)}${Math.random().toString(36).slice(2)}@first-snow`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${plain(on)}`, `DTEND;VALUE=DATE:${plain(after(on))}`,
    `SUMMARY:${words(T.event(since))}`, `DESCRIPTION:${words(`${T.eventText} ${link}`)}`, `URL;VALUE=URI:${link}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${words(T.event(since))}`, 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

// look returns who walks and the colour of the scarf, getLanterns the lanterns the visitor has lit tonight. onChange: a letter was closed, or its link was kept
export function createLetter({ sound, calm, look, getLanterns, onChange }) {
  const wait = (then) => (calm ? then() : setTimeout(then, FOLD));

  // ---- the paper ----
  const title = el('h2', { id: 'letter-title', textContent: T.title }), date = el('p', { className: 'date' }), flake = el('div', { className: 'flake' }), about = el('p', { className: 'about' });
  const text = el('textarea', { name: 'letter', placeholder: T.hint, dir: 'auto', rows: 9 }), words = el('p', { className: 'words' }), note = el('p', { className: 'note' }); text.setAttribute('aria-labelledby', 'letter-title'); note.setAttribute('role', 'status');
  const seal = button(T.seal, close, 'main'), notNow = button(T.notNow, () => paper.close()), shut = button(T.shut, () => paper.close(), 'main'), actions = el('div', { className: 'actions' });
  const paper = el('dialog', { id: 'letter', className: 'sheet' }, flake, date, title, about, words, text, note, actions); paper.setAttribute('aria-labelledby', 'letter-title');
  let then = null, busy = false;                      // then: what happens after the letter has been read. busy: the paper is folding
  let old = null;                                     // the closed letter that is being changed
  paper.oncancel = (e) => { if (busy) e.preventDefault(); }; paper.onclick = (e) => { if (e.target === paper && !busy) paper.close(); };
  paper.onclose = () => { paper.className = 'sheet'; const next = then; then = null; next?.(); };

  function dress(day, reading) {
    date.textContent = day ? T.day(day) : ''; title.classList.toggle('hidden', reading); about.hidden = text.hidden = reading; words.hidden = !reading; note.textContent = '';
    flake.replaceChildren(...(day ? [sheet(daily(day), 27 * Math.min(2, window.devicePixelRatio || 1))] : []));             // the snowflake of the day it was written
    actions.replaceChildren(...(reading ? [shut] : [seal, notNow])); paper.showModal(); paper.scrollTop = 0; if (!calm) paper.classList.add('opening'); sound.rustle(0.8); if (!calm) setTimeout(() => paper.open && sound.rustle(0.6), FOLD * 0.55);
  }
  function weigh() {
    const { letters, bytes } = measure(text.value), left = MOST.letters - letters, heavy = bytes > MOST.bytes;
    note.textContent = left < 0 ? T.over(-left) : heavy ? T.heavy : left <= 80 ? T.left(left) : ''; seal.disabled = !letters || left < 0 || heavy;
  }
  text.oninput = weigh;
  // a new letter, or once more the one that was closed. It keeps its days
  function write() { if (old) text.value = ''; old = null; paperFor(new Date(), nextEve()); }
  function rewrite() { if (old?.hash !== now.hash) text.value = now.text; old = now; paperFor(old.since ?? new Date(), old.on); }
  function paperFor(since, on) { dress(since, false); about.textContent = old ? T.aboutAgain(on) : T.about(on); weigh(); text.focus(); }
  function close() {
    if (busy) return;
    const was = old, since = was?.since ?? noon(new Date()), hash = buildLetter({ text: text.value, since, on: was?.on ?? nextEve(since), ...look() }, getLanterns());
    memory.set({ hash, kept: false, changed: !!was }); old = null; text.value = ''; busy = true; paper.classList.remove('opening'); if (!calm) paper.classList.add('closing'); sound.rustle(1); if (!calm) setTimeout(() => sound.rustle(0.7), FOLD * 0.5);
    wait(() => { busy = false; paper.close(); sound.note(0.55, 1); onChange(true); keep(); if (was?.kept) status.textContent = T.renewed; });
  }

  // ---- where it waits ----
  const link = el('input', { readOnly: true, onfocus() { this.select(); } }), status = el('p', { className: 'quiet', textContent: T.honest }); status.setAttribute('role', 'status');
  const phone = matchMedia('(pointer: coarse)').matches && !!navigator.share;
  const copy = button(T.copy, async () => { try { await navigator.clipboard.writeText(link.value); kept(T.copied); } catch { link.focus(); link.select(); status.textContent = T.failed; } });
  const share = button(T.share, () => navigator.share({ title: TITLE, text: T.shareText(now.on), url: link.value }).then(() => kept(T.shared), () => {}));
  const google = el('a', { textContent: T.google, target: '_blank', rel: 'noopener noreferrer', onclick: () => kept(T.opened) });
  const file = button(T.file, () => { const a = el('a', { href: URL.createObjectURL(new Blob([calendarFile(now, link.value)], { type: 'text/calendar;charset=utf-8' })), download: 'letter.ics' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); kept(T.saved); });
  const change = button(T.change, () => { waiting.close(); rewrite(); }), done = button(T.done, () => waiting.close());
  const envelope = el('div', { className: 'envelope' }), first = phone ? share : copy; first.className = 'main';
  const waiting = el('dialog', { id: 'keep', className: 'sheet' }, envelope, el('h2', { id: 'keep-title', textContent: T.wait }), el('p', { textContent: T.inside }),
    el('label', { className: 'row' }, el('span', { textContent: T.link }), link), el('div', { className: 'actions' }, first, ...(phone ? [copy] : []), google, file), status, el('div', { className: 'actions last' }, done, change));
  waiting.setAttribute('aria-labelledby', 'keep-title'); waiting.onclick = (e) => { if (e.target === waiting) waiting.close(); }; link.oncopy = () => kept(T.copied);
  let now = null;                                     // the letter this sheet is about
  waiting.onclose = () => onChange();
  function kept(words) { status.textContent = words; const all = memory.get(); if (all?.hash === now.hash) memory.set({ ...all, kept: true }); }
  function keep() {
    now = latest(); link.value = location.origin + location.pathname + now.hash; google.href = googleLink(now, link.value); change.hidden = now.changed; status.textContent = T.honest;
    envelope.replaceChildren(sheet(daily(now.since ?? new Date()), 22 * Math.min(2, window.devicePixelRatio || 1))); waiting.showModal(); first.focus();
  }

  document.body.append(paper, waiting);
  // the newest letter this browser knows: the remembered one, or the one in the link
  function latest() {
    const all = memory.get(), mine = all && readLetter(all.hash), given = personal.letter; if (given) given.kept = given.changed = true; if (mine) { mine.kept = all.kept || mine.hash === given?.hash; mine.changed = !!all.changed; }
    return mine && !(given && given.on > mine.on) ? mine : given;
  }
  return {
    write, keep, latest,
    // after: what to do when it has been read
    read(letter, after) { then = after; words.textContent = letter.text; dress(letter.since, true); note.textContent = letter.torn ? T.torn : ''; shut.focus({ preventScroll: true }); },
  };
}
