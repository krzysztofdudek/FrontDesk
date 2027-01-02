/** A number with a minus and a plus, a field for an amount and the question that stands before something larger. Each draws what it is handed, and none knows what it is of. */
import { button, div, el, p, press, span } from './parts.js';

export function stepperOf({ label, value, min, max, off, less, more, lines = [] }) {
  return div('setting number', [
    span('name', [label]),
    div('stepper', [press(less.act, null, 'chip', ['−'], { off: off || value <= min, label: less.label }), el('b', '', [String(value)]), press(more.act, null, 'chip', ['+'], { off: off || value >= max, label: more.label })]),
    lines.map((line) => p('small', line)),
  ], { key: `setting ${label}` });
}
export function amountOf({ label, sign, field, text, wrong = null, note = null }) {
  return div(wrong ? 'setting amount wrong' : 'setting amount', [
    span('name', [label]),
    div('written', [sign ? span('sign', [sign]) : null, el('input', '', [], { key: `field ${field}`, field, text, inputmode: 'decimal', label })]),
    wrong ? p('small why', wrong) : null, note ? p('small', note) : null,
  ], { key: `setting ${field}` });
}
export const askOf = ({ lines, yes, no, off }) => div('setting asks', [lines.map((line) => p('small', line)), div('acts', [button(yes.act, null, yes.says, 'go', { off }), button(no.act, null, no.says, 'quiet')])], { key: 'setting asks' });
