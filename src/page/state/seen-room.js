import { messagesBrief, messagesSeen, openedAlarm } from './alarms.js';
import { answersGiven, answersSeen } from './given-answers.js';
import { accountOf, atRisk, canEnd, digitsIn, DIGITS, isAlone, newKey, newKeys, placed, triesOf, TRIES } from './keyring.js';
import { noticeSeen } from './notice.js';
import { briefOf, computersSeen } from './seen-computers.js';
import { deskHour, isLed } from './step.js';

/** So long a computer may need to hear of the end of a key. */
const LATE_MIN = 10;
function endSeen(state, { at, left }) {
  const minutes = Math.floor((deskHour(state) - Date.parse(at)) / 60_000);
  const late = minutes >= LATE_MIN;
  return { at, left: left.map((one) => ({ ...placed(one), minutes, late })), late: late && left.length > 0 };
}
function keySeen(state, key) {
  const { id, name, device, vouched } = key;
  const [asked, last] = [state.sure === id, key.ended === null && !canEnd(state, key)];
  return {
    id, name, device, isLeaving: key.ended === null && state.ending.includes(id), computer: key.computer ?? null, keeper: key.keeper, here: key.here === true, since: key.since, used: key.used, asked, last,
    account: accountOf(key), spread: !isAlone(key), ended: key.ended && endSeen(state, key.ended),
    lets: state.given.keys.filter((one) => one.vouched?.by === id && one.ended === null).map((one) => ({ id: one.id, name: one.name, device: one.device, at: one.vouched.at })),
    letInBy: vouched?.whose && !key.ended && !last && !asked ? { ...vouched.whose, at: vouched.at } : null,
  };
}

/** A room beside the talk: everything that is one step away from it. */
export function roomSeen(state) {
  const { given, place } = state;
  const base = { place, led: isLed(state), runs: given?.you.runs === true, owner: given?.runs ?? null };
  if (given === null) return { ...base, loading: true };
  if (place === 'answers') return { ...base, ...answersSeen(state) };
  if (place === 'messages') return { ...base, ...messagesSeen(state) };
  if (place === 'alarm') return { ...base, alarm: openedAlarm(state) };
  if (place === 'computers') return { ...base, ...computersSeen(state) };
  if (place === 'keys') {
    const unknown = given.unknownKey;
    return {
      ...base, address: given.address, adding: state.adding, asks: newKeys(state), risk: unknown ? null : atRisk(state),
      unknown: unknown && { project: unknown.project ?? null, digits: unknown.digits, computers: unknown.computers.map(({ name, has }) => ({ name, has: has === true })) }, keys: given.keys.filter(({ waits }) => waits !== true).map((key) => keySeen(state, key)),
    };
  }
  if (place === 'compare') {
    const typed = state.drafts.digits ?? '';
    const tries = triesOf(state, newKey(state));
    return { ...base, device: newKey(state)?.device ?? null, typed, n: digitsIn(typed).length, of: DIGITS, tries, wrong: tries < TRIES };
  }
  return { ...base, last: answersGiven(state)[0]?.title ?? null, messages: base.runs ? messagesBrief(state) : null, computers: briefOf(state), notice: noticeSeen(state), address: given.address, keys: given.keys.filter(({ waits }) => waits !== true).map((key) => keySeen(state, key)) };
}
