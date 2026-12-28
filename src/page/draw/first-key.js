import { common } from '../../words/sentences/common.js';
import { gate, keys } from '../../words/sentences/keys.js';
import { button, div, el, icon, note, p } from './parts.js';
import { say } from './say.js';
import { dateOf, hourOf } from './when.js';

const once = ({ until }, now) => p('small', say(gate.digitsOnce, { time: hourOf(until, now) }));
/** Under the button that adds this device: what that needs, or that nobody waited for it. */
export const adding = ({ early = false }) => early ? note('am', 'way', [gate.notAdded]) : p('small', [gate.needsDevice]);
const typing = ({ typed, until, left, isWrong, rests }, now) => [
  el('h1', '', [gate.nobodyRuns]), p('', [gate.typeEight]),
  div('field', [el('input', '', [], { key: 'field digits', field: 'digits', text: typed, inputmode: 'numeric', placeholder: gate.eight, label: gate.eight })]),
  isWrong ? note('bad', 'bad', say(keys.wrong, { n: left })) : null,
  button('first-digits', null, [common.goOn], 'go wide', { off: rests }),
  once({ until }, now),
  div('acts', [button('has-key', null, [gate.hasKey], 'quiet')]),
];
const making = ({ rests, until }, now) => [el('h1', '', [gate.digitsRight]), p('', [keys.what]), button('make-first', null, [icon('key', 's'), gate.makeMine], 'go wide', { off: rests }), once({ until }, now)];

/** The doors of whoever is the first on this desk, or was, until all their keys were taken away. */
export const FIRST_DOORS = {
  digits: (door, now) => door.isKnown ? making(door, now) : typing(door, now),
  'digits-over': () => [el('h1', '', [gate.digitsOver]), p('', [gate.whyOver]), div('raw code', [gate.firstKey]), button('copy', gate.firstKey, [icon('copy', 's'), common.copy], 'wide')],
  taken: ({ at, early }, now) => [
    el('h1', '', [gate.allTaken]), p('', say(gate.takenBy, { day: dateOf(at, now), time: hourOf(at, now) })), note('bad', 'bad', [gate.notYou]),
    button('new-digits', null, [gate.typeNew], 'wide'), button('add-device', null, [gate.addThis], 'wide'), adding({ early }),
  ],
};
