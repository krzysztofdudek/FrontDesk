import { isChangeable, isRaise, keyOf } from '../../shared/both/settings.js';
import { changesOf, fieldOf, found, groupOf, heldOf, isAsking, isField, isStepped, orderOf } from './settings.js';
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
    wrong: wrong !== null && (form.tried || wrong !== 'empty') ? wrong : null, stands: saw !== one.value || form.moved.includes(key) ? one.value : undefined,
    /** Saving another value drops the end that it had. */
    ends: changeable && held !== one.value ? one.until : null,
    atLeast: mends?.find(({ id }) => id === one.id)?.atLeast ?? null,
    back: changeable && one.default !== null && one.default !== held ? one.default : null,
    /** A limit that is not above what is used already lets none come. */
    below: one.unit === 'money' && typeof held === 'number' && held !== one.value && used !== null && held <= used ? used : null,
    leaves: one.id === 'rent.most' && typeof held === 'number' ? leaving(rented, held) : null, renews,
  };
}
function askSeen(state, renews) {
  const form = state.settings, { asking } = form;
  const tried = (change) => asking.tried?.find((one) => one !== null && one.id === change.id && one.name === change.name) ?? null;
  const all = asking.changes.flatMap((change) => { const one = found(form, change); return one ? [{ one, to: change.value, isRaise: isRaise(one, change.value) }] : []; });
  const isOne = asking.changes.length === 1;
  const together = asking.together ?? null;
  return { raises: all.filter((each) => each.isRaise).map(({ one, to }) => ({ one, to, tried: isOne ? tried({ id: one.id, name: one.of.name }) : null })), together, others: all.filter((each) => !each.isRaise), ends: all.flatMap(({ one }) => one.until ?? []), isWaiting: isAsking(form, state.at), renews };
}
/** Who says what became of an order: the name of each, as the form shows it. */
const reportSeen = (list, order) => order?.report ? { all: order.report.all.map((change, n) => ({ ...change, one: (list ? found({ list }, change) : null) ?? order.about[n] ?? null })), read: order.report.read } : null;
/** What became of the order of a group whose form is not open, which its card says. */
export function outcomeSeen(state, group, names = []) {
  const order = orderOf(state, group, names);
  const form = state.settings;
  if (!order || (form && form.group === group && (group !== 'computer' || names.some((name) => form.names.includes(name))))) return null;
  return { value: JSON.stringify([group, names]), sending: order.report === null, report: reportSeen(null, order) };
}
const KIND_OF = { rented: 'rented', computer: 'computer', areas: 'area' };
/** A queue that does not say of what kind the hidden ones are has only their count, which stands with the areas. */
const unseenOf = ({ group, list }) => list?.unseenBy ? list.unseenBy[KIND_OF[group]] : group === 'areas' ? list?.unseen ?? 0 : 0;
/** Null where no form of this group is open. */
export function formSeen(state, { group, names = [], rented, renews }) {
  const form = state.settings;
  if (!form || form.group !== group || (group === 'computer' && !names.some((name) => form.names.includes(name)))) return null;
  const mends = rented?.mends ?? null;
  const { first, more } = groupOf(form, mends);
  const rows = (list) => list.map((one) => rowSeen(state, one, { rented, renews, mends }));
  const { changes, wrong } = changesOf(state);
  const order = orderOf(state, form.group, form.names);
  const report = reportSeen(form.list, order);
  return {
    group, comes: form.comes, code: form.code, list: form.list !== null, first: rows(first), more: rows(more), isMore: form.more, unseen: unseenOf(form),
    asking: form.asking && form.list ? askSeen(state, renews) : null, sending: order !== null && order.report === null, report, changes: changes.length + wrong.length,
  };
}
