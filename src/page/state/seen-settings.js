import { isChangeable, isRaise, keyOf } from '../../shared/both/settings.js';
import { changesOf, fieldOf, found, groupOf, heldOf, isField, isStepped } from './settings.js';
import { draftOf } from './step.js';

/** An Engine Room that names nothing that would mend why no computer comes is older than the settings. Where nothing is said of renting, nobody can tell. */
export const isOffered = (rented) => rented === null || (rented.mends ?? null) !== null;

/** What a smaller number does to those that are there: those with no job and those not up yet go at once. */
function leaving({ there = null, works = null } = {}, size) {
  if (size === null || there === null || works === null || size >= there) return null;
  const busy = Math.max(0, there - size - (there - works));
  return { busy, idle: there - size - busy };
}
function rowSeen(state, one, { rented, renews, mends }) {
  const form = state.settings, key = keyOf(one);
  const { value, wrong } = heldOf(state, one);
  const changeable = isChangeable(one);
  const saw = Object.hasOwn(form.saw, key) ? form.saw[key] : one.value;
  const shown = changeable && !isField(one) ? value : one.value;
  const held = isField(one) && wrong === null ? value : shown;
  const used = one.used;
  return {
    one, key, name: one.of.name, value: shown, field: isField(one) ? { id: fieldOf(key), text: draftOf(state, fieldOf(key)) } : null, stepped: changeable && isStepped(one), changeable,
    wrong: wrong !== null && (form.tried || wrong !== 'empty') ? wrong : null, stands: saw !== one.value ? one.value : undefined,
    atLeast: mends?.find(({ id }) => id === one.id)?.atLeast ?? null,
    back: changeable && one.default !== null && one.default !== held ? one.default : null,
    /** A limit that is not above what is used already lets none come. */
    below: one.unit === 'money' && typeof held === 'number' && held !== one.value && used !== null && held <= used ? used : null,
    leaves: one.id === 'rent.most' && typeof held === 'number' ? leaving(rented, held) : null, renews,
  };
}
function askSeen(form, renews) {
  const { asking } = form;
  const tried = (change) => asking.tried?.find((one) => one !== null && one.id === change.id && one.name === change.name) ?? null;
  const raises = asking.changes.flatMap((change) => { const one = found(form, change); return one && isRaise(one, change.value) ? [{ one, to: change.value, tried: tried(change) }] : []; });
  return { raises, renews };
}
/** Who says what became of an order: the name of each, as the form shows it. */
const reportSeen = (form, { all, read }) => ({ all: all.map((change) => ({ ...change, one: found(form, change) })), read });

/** Null where no form of this group is open. */
export function formSeen(state, { group, names = [], rented, renews }) {
  const form = state.settings;
  if (!form || form.group !== group || (group === 'computer' && !names.some((name) => form.names.includes(name)))) return null;
  const mends = rented?.mends ?? null;
  const { first, more } = groupOf(form, mends);
  const rows = (list) => list.map((one) => rowSeen(state, one, { rented, renews, mends }));
  const { changes, wrong } = changesOf(state);
  return {
    group, comes: form.comes, code: form.code, list: form.list !== null, first: rows(first), more: rows(more), isMore: form.more, unseen: form.list?.unseen ?? 0,
    asking: form.asking && form.list ? askSeen(form, renews) : null, sending: Boolean(form.sending), report: form.report && !form.report.cut ? reportSeen(form, form.report) : null,
    isWaitingForList: form.report?.cut === true, changes: changes.length + wrong.length,
  };
}
