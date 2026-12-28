import { became } from '../../words/sentences/became.js';
import { common } from '../../words/sentences/common.js';
import { keys } from '../../words/sentences/keys.js';
import { b, button, div, el, icon, note, p, shape, span } from './parts.js';
import { inLine, plain, say } from './say.js';
import { atOf, dateOf, fullOf, isToday } from './when.js';
import { own } from '../../shared/both/own.js';

const ICONS = { phone: 'phone', tablet: 'mac', computer: 'mac', usb: 'key', counter: 'counter' };
const NAMES = { phone: keys.phone, tablet: keys.tablet, computer: keys.computer, usb: keys.usb };
/** The name that somebody gave a key, or what it is. */
export const deviceNamed = ({ name, device, computer }) => name ?? (device === 'counter' ? plain(keys.counter, { computer }) : own(NAMES, device) ?? device);

export const secondKey = ({ single, keeper }, more = []) => note('', 'way', [say(single ? keys.singleKey : keys.singleKeeper, { keeper }), ' ', keeper === null ? null : [say(keys.sameAccount, { keeper }), ' '], span('small', [keys.secondSolves])], [button('second-key', null, [keys.makeSecond], 'sm'), ...more]);

export const digitsOf = (digits) => div('digits', digits.match(/.{1,4}/g).map((four) => span('', [four])), { label: keys.digits });

function usedOf(key, now) {
  if (key.device === 'counter' && key.used === null) return [keys.counterSees];
  if (key.here) return isToday(key.since, now) ? [keys.thisDeviceToday] : say(keys.thisDevice, { day: dateOf(key.since, now) });
  if (key.used === null) return isToday(key.since, now) ? [keys.sinceToday] : say(keys.since, { day: dateOf(key.since, now) });
  return Date.parse(key.used) > now.at - 2 * 86_400_000 ? say(keys.lastUsed, { time: fullOf(key.used, now) }) : say(keys.lastUsedOn, { day: dateOf(key.used, now) });
}
const pending = ({ computer, project, late, minutes }) => late ? say(computer ? keys.late : keys.lateByProject, { computer, project, n: minutes }) : say(computer ? keys.notConfirmedBy : keys.notConfirmedByProject, { computer, project });
/** Until every computer has confirmed the end nothing says "removed", and where it is missing the key still works. */
const endedOf = ({ at, left, late }, { led, runs, owner }, now) => [
  say(keys.ended, { time: atOf(at, now) }), left.map((one) => [' ', pending(one)]), left.length ? [' ', keys.stillWorks] : null,
  late ? [' ', keys.hasToLook, ' ', led ? keys.tellCoordinator : runs ? keys.tellAgent : say(keys.tellPerson, { person: owner })] : null,
];
export const removedOf = ({ key, confirmed }) => {
  const computers = confirmed.filter(({ computer }) => computer).map(({ computer }) => computer);
  return [say(keys.isRemoved, { key: deviceNamed(key) }), computers.length ? ['. ', say(keys.confirmedBy, { n: computers.length, computers: inLine(computers) })] : null, confirmed.filter(({ computer }) => !computer).map(({ project }) => ['. ', say(keys.confirmedByProject, { project })])];
};

const spreadOf = ({ account, spread }) => account ? say(keys.withAccount, { keeper: account }) : spread ? [keys.maybeElsewhere] : null;
function warningOf(key) {
  const elsewhere = spreadOf(key);
  if (key.device === 'counter') return [keys.removeCounter];
  return key.here ? [keys.removeThis, elsewhere && [' ', elsewhere]] : [elsewhere ?? keys.removeOther, ' ', keys.stillCount];
}
const onlyKey = ({ led, runs, owner }) => led ? [keys.soleLed] : runs ? [keys.soleRuns] : say(keys.sole, { person: owner });

function keyRow(key, around, now) {
  const { id, ended, asked, last, letInBy, isLeaving } = key;
  const kept = key.device === 'usb' ? keys.keptOnKey : key.keeper ? plain(keys.keptBy, { keeper: key.keeper }) : null;
  return div('row wrap', [
    icon(own(ICONS, key.device) ?? 'key'),
    div('gr', [b([deviceNamed(key)]), el('small', ended?.late ? 'am' : '', ended ? endedOf(ended, around, now) : isLeaving ? [became.onWay] : usedOf(key, now)), ended || kept === null ? null : el('small', '', [kept]), last ? el('small', '', onlyKey(around)) : null]),
    asked || ended || last || letInBy || isLeaving ? null : button('ask-remove', id, [common.remove], 'sm quiet'),
    letInBy ? div('under', [note('am', 'wait', say(keys.letInBy, { key: deviceNamed(letInBy), day: dateOf(letInBy.at, now) }), [button('ask-remove', id, [common.remove], 'sm'), button('was-me', id, [keys.wasMe], 'quiet sm')])]) : null,
    asked ? div('under', [
      note('bad', 'bad', warningOf(key), [button('remove-key', id, [common.remove], 'no sm'), button('leave-key', null, [common.leaveIt], 'quiet sm')]),
      key.lets.map((one) => note('am', 'wait', say(keys.letIn, { key: deviceNamed(one), day: dateOf(one.at, now) }), [button('ask-remove', one.id, say(keys.removeKey, { key: deviceNamed(one) }), 'sm')])),
    ]) : null,
  ], { key: `key ${id}` });
}

/** What is done, and what is still missing. */
const both = (steps) => div('both', steps.map(([done, says]) => div('', [shape(done ? 'ok' : 'way'), span('', says)])));
function unknownOf({ project, digits, computers }, runs) {
  const them = digits ? digitsOf(digits) : null;
  if (runs) return note('', 'way', [keys.unknownRuns, ' ', keys.untilThen, them, both(computers.map(({ name, has }) => [has, say(has ? keys.hasDigits : keys.lacksDigits, { computer: name })]))]);
  return note('', 'way', [say(keys.unknownAt, { project }), ' ', keys.readDigits, them]);
}

export function keysRoom({ led, runs, owner, address, adding, asks, risk, unknown, keys: all }, now) {
  return [
    p('fine', [keys.what]),
    unknown ? unknownOf(unknown, runs) : null,
    risk ? secondKey(risk) : null,
    asks.map((key) => note('am', 'wait', say(keys.asksToBeAdded, { key: deviceNamed(key) }), [button('type-digits', key.id, [keys.typeDigits], 'go sm')])),
    div('panel rows', all.map((key) => keyRow(key, { led, runs, owner }, now))),
    adding ? note('', 'way', say(keys.onNewDevice, { address }), [button('stop-adding', null, [common.stop], 'sm quiet')]) : button('add-device', null, [icon('plus', 's'), keys.add], 'wide'),
    p('small', [keys.lost, ' ', runs ? keys.canReturn : say(keys.noneLeft, { person: owner })]),
  ];
}

const ASKS = { tablet: [keys.isTablet, keys.tabletShows], computer: [keys.isLaptop, keys.laptopShows], phone: [keys.isPhone, keys.phoneShows] };
export const compareTitle = ({ device }) => (own(ASKS, device) ?? ASKS.computer)[0];
/** The digits are typed and never shown on this side: somebody who only looks at them says yes too easily. */
export const compareRoom = ({ device, typed, n, of, tries, wrong }) => [
  p('fine', [(own(ASKS, device) ?? ASKS.computer)[1]]),
  div('', [div('field', [el('input', '', [], { key: 'field digits', field: 'digits', text: typed, inputmode: 'numeric', placeholder: keys.digits, label: keys.digits })]), p('hint', say(common.steps, { n, of }))]),
  wrong ? note('bad', 'bad', tries < 1 ? [keys.noTries] : say(keys.wrong, { n: tries })) : null,
  button('go-on', null, [common.goOn], 'go wide', { off: n !== of || tries < 1 }),
  div('acts', [button('not-mine', null, [keys.notMine], 'no')]),
];
