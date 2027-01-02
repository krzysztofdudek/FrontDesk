/** A number with a minus and a plus, a field for an amount, a switch, a choice and the question that stands before something larger. Each draws what it is handed, and none knows what it is of. */
import { button, div, el, p, press, span } from './parts.js';

const name = (label) => span('name', [label]);
const small = (lines) => lines.map((line) => p('small', line));

export function stepperOf({ key, label, value, least, most, off, less, more, lines = [] }) {
  return div('setting number', [
    name(label),
    div('stepper', [press(less.act, less.value, 'chip', ['−'], { off: off || least, label: less.label }), el('b', '', [value]), press(more.act, more.value, 'chip', ['+'], { off: off || most, label: more.label })]),
    small(lines),
  ], { key: `setting ${key}` });
}
export function amountOf({ key, label, sign, after = null, field, text, wrong = null, lines = [] }) {
  return div(wrong ? 'setting amount wrong' : 'setting amount', [
    name(label),
    div('written', [sign ? span('sign', [sign]) : null, el('input', '', [], { key: `field ${field}`, field, text, inputmode: 'decimal', label }), after ? span('sign', [after]) : null]),
    wrong ? p('small why', wrong) : null, small(lines),
  ], { key: `setting ${key}` });
}
export function switchOf({ key, label, checked, off, act, value, lines = [] }) {
  return div('setting flips', [div('flip', [name(label), el('button', 'switch', [], { act, value, role: 'switch', checked, label, off })]), small(lines)], { key: `setting ${key}` });
}
export function choiceOf({ key, label, choices, off, lines = [] }) {
  return div('setting choice', [name(label), div('acts', choices.map(({ act, value, says, chosen }) => press(act, value, chosen ? 'chip on' : 'chip', [says], { off, role: 'radio', checked: chosen }))), small(lines)], { key: `setting ${key}` });
}
/** One that is only read. */
export const readOf = ({ key, label, value, lines = [] }) => div('setting read', [name(label), el('b', '', [value]), small(lines)], { key: `setting ${key}` });
export const askOf = ({ lines, yes, no, off, rests = false }) => div('setting asks', [small(lines), div('acts', [button(yes.act, null, yes.says, 'go', { off: off || rests }), button(no.act, null, no.says, 'quiet')])], { key: 'setting asks' });
