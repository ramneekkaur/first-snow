// Choosing who walks in the film: small pictures, drawn by the same code as the film. Used in the form and on the start screen.
import { portrait } from './scenes/lantern.js';
import { personal, WALKERS } from './personal.js';
import { WALKER as T } from './text.js';

const el = (tag, set = {}, ...kids) => { const n = Object.assign(document.createElement(tag), set); n.append(...kids); return n; };

// the viewer's own choice stays in this browser
const KEY = 'first-snow-walker';
const memory = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(look) { try { localStorage.setItem(KEY, look); } catch { /* private browsing */ } } };
export const walkerNow = () => (personal.sent || !WALKERS.includes(memory.get()) ? personal.walk : memory.get());

// one picture for each walker, as radio buttons. paint(scarf) draws them with that scarf
export function createChoice(chosen) {
  const pictures = WALKERS.map((look) => [look, el('canvas')]);
  const field = el('fieldset', { className: 'walkers' }, el('legend', { textContent: T.who }), ...pictures.map(([look, c]) => {
    c.setAttribute('aria-hidden', 'true');
    return el('label', {}, el('input', { type: 'radio', name: 'walk', value: look, checked: look === chosen, defaultChecked: look === chosen }), c, el('span', { textContent: T.names[look] }));
  }));
  return { field, paint(scarf) { for (const [look, c] of pictures) if (c.dataset.scarf !== scarf) { c.dataset.scarf = scarf; portrait(c, look, scarf); } } };
}

// the small sheet on the start screen. wear(look) changes the walker in the film
export function createWalkers(wear) {
  const { field, paint } = createChoice(walkerNow()), done = el('button', { type: 'submit', className: 'main', textContent: T.done });
  const title = el('h2', { id: 'walkers-title', textContent: T.title }), form = el('form', { method: 'dialog' }, title, el('p', { textContent: T.about }), field, el('div', { className: 'actions' }, done));
  const dialog = el('dialog', { id: 'walkers', className: 'sheet' }, form); dialog.setAttribute('aria-labelledby', 'walkers-title'); document.body.append(dialog);
  field.onchange = () => { const look = new FormData(form).get('walk'); memory.set(look); wear(look); };
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  return { open() { paint(personal.scarf); dialog.showModal(); field.querySelector(':checked').focus(); } };
}
