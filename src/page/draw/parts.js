/** The small parts of which every screen is made. Each gives an element: a tag, its class, its children, and what a touch on it does. */

const isNothing = (one) => one === null || one === undefined || one === false || one === '';
function into(out, one) { if (Array.isArray(one)) for (const inner of one) into(out, inner); else if (!isNothing(one)) out.push(one); return out; }
export const el = (tag, look, children = [], more = {}) => ({ tag, look, children: into([], children), ...more });
export const div = (look, children, more) => el('div', look, children, more);
export const p = (look, children, more) => el('p', look, children, more);
export const span = (look, children, more) => el('span', look, children, more);
export const b = (children, look = '') => el('b', look, children);
export const br = () => el('br', '');

/** A line of `index.html` by its name. The screen puts it there. */
export const icon = (name, look = '') => ({ tag: 'icon', look: look === '' ? 'ic' : `ic ${look}`, icon: name, children: [] });
const percent = (n) => `${n}%`;

/** What a mark says is its shape first. */
export function shape(name, seconds = 0) {
  if (name === 'ok') return span('sg ok', [icon('check')]);
  if (name === 'bad') return span('sg bad', [icon('warn')]);
  if (name === 'ring') return span('sg ring', [b([String(seconds)])], { style: `--p: ${percent(seconds * 10)}` });
  return span(`sg ${name}`);
}
export const meter = (n) => div('meter', [b([])], { style: `--w: ${percent(n)}` });

export const press = (act, value, look, children, more = {}) => el('button', look, children, { act, value: value === null || value === undefined ? null : String(value), ...more });
export const button = (act, value, children, look = '', more = {}) => press(act, value, look === '' ? 'btn' : `btn ${look}`, children, more);
export const link = (act, value, children) => press(act, value, '', children);

/** Whose a question is, when it is not of the area of the page. */
export const whose = (area) => area === null ? null : [span('whose', [area]), ' '];

export const note = (look, sign, children, acts = []) => div(look === '' ? 'note' : `note ${look}`, [shape(sign), div('gr', [children, acts.length ? div('acts', acts) : null])]);
export const label = (children, look = '') => p(look === '' ? 'label' : `label ${look}`, children);
export const block = (title, rows, look = '', more = {}) => div('', [title ? label([title]) : null, div(look === '' ? 'panel rows' : `panel rows ${look}`, rows)], more);
export const strip = (key, look, sign, title, small, act, value) => press(act, value, look === '' ? 'alarm' : `alarm ${look}`, [shape(sign), span('gr', [b(title), el('small', '', small)]), icon('chevR', 's')], { key });

/** A field to write in, with the files that go with the words. */
export function field({ id, text, files, arrow }, { hint, add, send, remove }, withoutFiles = false) {
  return [
    files.length ? div('added', files.map(({ name }, n) => span('', [name, press('drop-file', `${id} ${n}`, '', [icon('x', 's')], { label: `${remove} ${name}` })]))) : null,
    div('field', [
      withoutFiles === true ? null : press('add', id, 'ib', [icon('plus')], { label: add }),
      el('textarea', '', [], { key: `field ${id}`, field: id, text, placeholder: hint, label: hint }),
      arrow ? press('send', id, 'ib go', [el('i', '', [icon('send')])], { label: send }) : null,
    ], { key: `box ${id}` }),
  ];
}
