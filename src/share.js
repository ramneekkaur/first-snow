// The form that makes a personal link. The words are in text.js, the link itself is made in personal.js.
import { sheet } from './paper.js';
import { build, clean, LIMIT, SCARVES, WALKERS } from './personal.js';
import { FORM, TITLE } from './text.js';
import { createChoice } from './walkers.js';

const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };

// getLanterns returns the lanterns the viewer has lit so far. onSent(how, name): the link was "copied" or "shared", and who it is for. onLeave: the viewer took their snowflake out of the link
export function createShare({ getLanterns, onSent, onLeave }) {
  const field = (name, extra = {}) => el('input', { name, maxLength: LIMIT[name], autocomplete: 'off', dir: 'auto', ...extra });
  const row = (label, input) => el('label', { className: 'row' }, el('span', { textContent: label }), input);
  const swatch = (s) => { const n = el('label', { className: `swatch ${s}`, title: FORM.scarves[s] }, el('input', { type: 'radio', name: 'scarf', value: s, checked: s === 'red' })); n.firstChild.setAttribute('aria-label', FORM.scarves[s]); return n; };

  const link = el('input', { id: 'link', readOnly: true, onfocus() { this.select(); } });
  const copy = el('button', { type: 'button', className: 'main', textContent: FORM.copy }), share = el('button', { type: 'button', textContent: FORM.share, hidden: !navigator.share });
  const watch = el('a', { target: '_blank', rel: 'noopener', textContent: FORM.watch }), close = el('button', { type: 'button', textContent: FORM.close });
  const scarves = el('fieldset', {}, el('legend', { textContent: FORM.scarf }), el('div', { className: 'swatches' }, ...SCARVES.map(swatch)));
  const who = createChoice(WALKERS[0]), status = el('p', { className: 'quiet', textContent: FORM.privacy }); status.setAttribute('role', 'status');
  const title = el('h2', { id: 'share-title' }), about = el('p'), flake = el('div', { className: 'flake' }), out = el('button', { type: 'button', textContent: FORM.leave });
  let cut = null;                                     // a snowflake that goes with the link
  const form = el('form', { onsubmit: (e) => e.preventDefault() },
    flake, title, about,
    el('div', { className: 'pair' }, row(FORM.to, field('to')), row(FORM.from, field('from'))),
    row(FORM.msg, field('msg', { placeholder: FORM.msgHint })), who.field, scarves, row(FORM.link, link), status,
    el('div', { className: 'actions' }, copy, share, watch, close));
  const dialog = el('dialog', { id: 'share', className: 'sheet' }, form); dialog.setAttribute('aria-labelledby', 'share-title'); document.body.append(dialog);

  const values = () => Object.fromEntries(new FormData(form));
  const refresh = () => { who.paint(values().scarf); link.value = watch.href = build({ ...values(), cut }, getLanterns()); copy.textContent = FORM.copy; status.textContent = FORM.privacy; };
  form.oninput = refresh;
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(link.value); sent('copied'); } catch { link.focus(); link.select(); status.textContent = FORM.failed; }
  };
  const sent = (how) => { dialog.close(); onSent(how, clean(values().to, LIMIT.to)); };
  link.oncopy = () => setTimeout(() => sent('copied'), 300);         // copied by hand
  share.onclick = () => navigator.share({ title: TITLE, text: (cut ? FORM.flakeText : FORM.shareText)(values().to.trim()), url: link.value }).then(() => sent('shared'), () => {});
  close.onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  function dress() {
    title.textContent = cut ? FORM.flakeTitle : FORM.title; about.textContent = cut ? FORM.flakeAbout : FORM.about; flake.replaceChildren(...(cut ? [sheet(cut, 88), out] : [])); flake.hidden = !cut; refresh();
  }
  out.onclick = () => { cut = null; dress(); onLeave(); form.elements.to.focus(); };
  return {
    // flake: a snowflake the viewer cut, to: who the link is probably for
    open(flake, to) { cut = flake ?? null; if (to && !form.elements.to.value) form.elements.to.value = to; dress(); dialog.showModal(); form.elements.to.focus(); },
  };
}
