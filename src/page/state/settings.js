import { own } from '../../shared/both/own.js';
import { fits, isChangeable, isRaise, keyOf, placesOf } from '../../shared/both/settings.js';
import { isText, has, listOf, may, isMoment } from './shape.js';
import { draftOf, fill, focus, want } from './step.js';
import { readValue, stepped, writtenOf } from './setting.js';
import { isTooSoon } from './opening.js';

/** The form of any group of settings. What a group is, says `of`, and everything else comes from the list that the desk read. */
const isValue = (one) => ['boolean', 'number', 'string'].includes(typeof one);
const YES = (one) => typeof one === 'boolean';
const NUMBER = may(Number.isFinite);
const SETTING = has({
  id: isText, of: has({ kind: isText, name: may(isText) }), label: isText, says: may(isText), value: may(isValue), default: may(isValue), kind: isText,
  min: may(Number.isFinite), max: may(Number.isFinite), step: may(Number.isFinite), unit: may(isText), currency: may(isText), decimals: may(Number.isInteger), choices: may(listOf(has({ value: isValue, label: isText }))),
  used: NUMBER, spends: YES, daily: YES, can: YES, why_not: may(isText), why_says: may(isText), set: may(has({ by: may(isText), on: may(isText), since: isMoment, from: may(isText) })), until: may(isMoment), then: may(isValue),
});
const TRIED = may(has({ id: isText, kind: isText, name: may(isText), value: isValue, ends_at: may(isMoment), costs_at_most: NUMBER, until: may(isMoment), currency: may(isText) }));
const REPORT = listOf(has({ id: isText, kind: isText, name: may(isText), value: isValue, became: isText, code: may(isText), stands: may(isValue) }));
const SAID = has({ comes: isText, code: may(isText), list: may(has({ settings: listOf(SETTING), unseen: Number.isInteger })), report: may(REPORT), read: may(YES), tried: may(listOf(TRIED)) });

/** These have their place on the page already: the switch, "Pause" and "Resume". */
const ELSEWHERE = { rented: 'rent.on', computer: 'in_queue' };
const KINDS = { rented: 'rented', computer: 'computer', areas: 'area' };
const PREFIX = 'set ';
export const fieldOf = (key) => `${PREFIX}${key}`;
export const isSettingField = (field) => field.startsWith(PREFIX);

/** A number that is not money, and whose steps are few enough for a finger. */
export const isStepped = (one) => one.kind === 'number' && one.unit !== 'money' && placesOf(one) === 0 && typeof one.value === 'number' && Number.isFinite(one.max) && one.max - (one.min ?? 0) <= 100;
export const isField = (one) => one.kind === 'number' && isChangeable(one) && !isStepped(one);
export const boundsOf = (one) => { const places = placesOf(one); return { min: one.min ?? 0, max: one.max ?? 9_999_999, step: places === 0 ? 1 : Number((10 ** -places).toFixed(places)) }; };
const written = (one, value) => typeof value === 'number' ? writtenOf(Math.round(value * 10 ** placesOf(one)), boundsOf(one).step) : '';

/** Every setting of the group that is open, the ones from day to day first, and of renting the ones that would mend why nothing comes before all others. */
export function groupOf(form, mends = null) {
  const all = (form.list?.settings ?? []).filter((one) => one.of.kind === KINDS[form.group] && one.id !== own(ELSEWHERE, form.group) && (form.group !== 'computer' || form.names.includes(one.of.name)));
  const mended = form.group === 'rented' ? (mends ?? []).flatMap(({ id }) => all.find((one) => one.id === id) ?? []) : [];
  const rest = all.filter((one) => !mended.includes(one));
  const daily = rest.filter((one) => one.daily);
  /** With none from day to day there is nothing to stand in front of the others. */
  return daily.length || mended.length ? { first: [...mended, ...daily], more: rest.filter((one) => !one.daily) } : { first: rest, more: [] };
}
export const everyOf = (form) => { const { first, more } = groupOf(form); return [...first, ...more]; };
/** What the form holds for one: what was typed or picked, or why it cannot be taken. */
export function heldOf(state, one) {
  const form = state.settings, key = keyOf(one);
  if (!isChangeable(one)) return { value: one.value, wrong: null };
  if (!isField(one)) return { value: Object.hasOwn(form.picked, key) ? form.picked[key] : one.value, wrong: null };
  const text = draftOf(state, fieldOf(key));
  if (text.trim() === '') return { value: one.value, wrong: one.value === null ? null : 'empty' };
  const { value, wrong = null } = readValue(text, boundsOf(one));
  return { value: wrong === null ? value / 10 ** placesOf(one) : null, wrong };
}
const sawOf = (form, one) => { const key = keyOf(one); return Object.hasOwn(form.saw, key) ? form.saw[key] : one.value; };
/** Only what differs from what stands, each with the value that was shown as it was typed. */
export function changesOf(state) {
  const all = everyOf(state.settings).filter(isChangeable).map((one) => ({ one, ...heldOf(state, one) }));
  const wrong = all.filter(({ wrong: why }) => why !== null);
  const changes = all.filter(({ value, wrong: why, one }) => why === null && value !== null && value !== one.value).map(({ one, value }) => ({ id: one.id, kind: one.of.kind, name: one.of.name, value, was: sawOf(state.settings, one) }));
  return { wrong, changes };
}
const raisesOf = (form, changes) => changes.filter((change) => { const one = found(form, change); return one !== null && isRaise(one, change.value); });
export const found = (form, { id, kind, name }) => form.list?.settings.find((one) => one.id === id && one.of.kind === kind && one.of.name === name) ?? null;

/** A list takes the place of the one before, and what the person has typed or picked stays. */
function take(state, form, list) {
  let next = { ...state, settings: { ...form, list } };
  const saw = { ...form.saw }, picked = { ...form.picked };
  for (const one of list.settings.filter(isChangeable)) {
    const key = keyOf(one);
    if (isField(one)) {
      const isTouched = Object.hasOwn(saw, key) && draftOf(next, fieldOf(key)) !== written(one, saw[key]);
      if (!isTouched || draftOf(next, fieldOf(key)) === written(one, one.value)) { saw[key] = one.value; next = fill(next, fieldOf(key), written(one, one.value)); }
    } else if (!Object.hasOwn(picked, key) || picked[key] === one.value) { delete picked[key]; delete saw[key]; }
  }
  return { ...next, settings: { ...next.settings, saw, picked } };
}
const without = (drafts) => Object.fromEntries(Object.entries(drafts).filter(([field]) => !isSettingField(field)));
export const closed = (state) => ({ ...state, settings: null, drafts: without(state.drafts) });

const asksList = (state) => want(state, { want: 'computers', what: { do: 'settings' } });
const opened = (state, group, names = []) => ({ ...closed(state), settings: { group, names, more: false, list: null, comes: 'on-way', code: null, picked: {}, saw: {}, asking: null, tried: false, sending: null, report: null, focus: null } });
/** `value`: `rented`, `areas`, or the names of the computers of a card. The field of the first one that would mend something gets the keyboard once it is there. */
function open(state, value) {
  const names = value === 'rented' || value === 'areas' ? null : JSON.parse(value);
  const next = opened(state, names === null ? value : 'computer', names ?? []);
  return asksList(names === null && value === 'rented' ? { ...next, settings: { ...next.settings, focus: state.computers?.standing?.rented?.mends?.[0]?.id ?? null } } : next);
}
const retry = (state) => state.settings ? asksList({ ...state, settings: { ...state.settings, comes: 'on-way' } }) : state;

const at = (state, key) => everyOf(state.settings).find((one) => keyOf(one) === key) ?? null;
/** Anything new that is typed or picked takes the last answer and the question away. */
const changed = (form) => ({ ...form, asking: null, report: null });
function pick(state, one, value) {
  const key = keyOf(one), form = state.settings;
  const saw = Object.hasOwn(form.saw, key) ? form.saw : { ...form.saw, [key]: one.value };
  if (isField(one)) return { ...fill(state, fieldOf(key), written(one, value)), settings: { ...changed(form), saw } };
  return { ...state, settings: { ...changed(form), saw, picked: { ...form.picked, [key]: value } } };
}
const chosen = (state, value) => { const [key, to] = JSON.parse(value); const one = state.settings && at(state, key); return one && fits(one, to) ? pick(state, one, to) : state; };
function step(state, key, by) {
  const one = state.settings && at(state, key);
  if (!one || !isStepped(one)) return state;
  const value = heldOf(state, one).value;
  return pick(state, one, stepped(value, by * (one.step ?? 1), { min: one.min ?? 0, max: one.max, step: 1 }));
}
export const typed = (state, field) => state.settings && isSettingField(field) ? { ...state, settings: changed(state.settings) } : state;

const sends = (state, changes) => want({ ...state, settings: { ...state.settings, asking: null, report: null, sending: changes } }, { want: 'computers', what: { do: 'set', changes } });
/** `isSure`: the person has said yes to the question that stands there. */
function save(state, isSure) {
  const form = state.settings;
  if (!form?.list || form.sending) return state;
  if (isSure) return form.asking ? sends(state, form.asking.changes) : state;
  const { wrong, changes } = changesOf(state);
  if (wrong.length) return { ...state, settings: { ...changed(form), tried: true, more: form.more || wrong.some(({ one }) => groupOf(form).more.includes(one)) } };
  if (!changes.length) return closed(state);
  const raises = raisesOf(form, changes);
  if (!raises.length) return sends(state, changes);
  return want({ ...state, settings: { ...form, report: null, asking: { askedAt: state.at, changes, tried: null } } }, { want: 'computers', what: { do: 'try', changes: raises } });
}
/** The yes comes up where "Save" stood, so a second tap that was meant for that one agrees to nothing. */
const yes = (state) => state.settings?.asking && isTooSoon({ at: state.at, shownAt: state.settings.asking.askedAt, pickedAt: -Infinity }) ? state : save(state, true);
/** After an answer to what was sent: what is set is no longer typed, and what somebody else changed stands as it holds now. The rest stays, beside what holds. */
function reported(state, report) {
  let next = state;
  const saw = { ...state.settings.saw }, picked = { ...state.settings.picked };
  for (const one of report) {
    const setting = found(next.settings, one);
    if (!setting) continue;
    const key = keyOf(setting);
    if (one.became === 'set' || one.code === 'changed-meanwhile') {
      delete picked[key];
      saw[key] = setting.value;
      if (isField(setting)) next = fill(next, fieldOf(key), written(setting, setting.value));
    } else saw[key] = setting.value;
  }
  return { ...next, settings: { ...next.settings, saw, picked } };
}
/** What the desk says of the settings, as the answer to `of`. */
export function answered(state, said, of) {
  const form = state.settings;
  if (!form) return state;
  if (!said || !SAID(said)) return { ...state, settings: { ...form, comes: 'failed', code: null, sending: null } };
  if (of.do === 'try') {
    if (!form.asking) return state;
    /** The numbers move the button that says yes, so the half second begins anew. */
    return { ...state, settings: { ...form, asking: { ...form.asking, tried: said.tried ?? [], askedAt: said.tried?.some(Boolean) ? state.at : form.asking.askedAt } } };
  }
  const next = said.list ? take(state, { ...form, comes: said.comes, code: said.code ?? null }, said.list) : { ...state, settings: { ...form, comes: said.comes, code: said.code ?? null } };
  const focused = next.settings.focus && next.settings.list ? focusOn(next, next.settings.focus) : next;
  if (of.do === 'set') return reported({ ...focused, settings: { ...focused.settings, sending: null, report: { all: said.report ?? [], read: said.read === true } } }, said.report ?? []);
  /** Nobody said what became of an order that was cut, so the list that came since says what stands. */
  if (form.report?.cut) return reported({ ...focused, settings: { ...focused.settings, report: { all: form.report.all.map((one) => { const holds = found(focused.settings, one); return said.comes === 'here' && holds ? { ...one, stands: holds.value } : one; }), read: said.comes === 'here' } } }, form.report.all);
  return focused;
}
function focusOn(state, id) {
  const one = everyOf(state.settings).find((each) => each.id === id);
  const next = { ...state, settings: { ...state.settings, focus: null } };
  return one && isField(one) ? focus(next, fieldOf(keyOf(one))) : next;
}
/** The way to the desk was lost. What was sent is not sent again; the list is asked for, and then the page says what stands there. */
export function cut(state, of) {
  const form = state.settings;
  if (!form) return state;
  if (of.do === 'set') return asksList({ ...state, settings: { ...form, sending: null, comes: 'on-way', report: { all: of.changes.map((one) => ({ ...one, became: 'lost', code: null })), read: false, cut: true } } });
  if (of.do === 'try') return state;
  return { ...state, settings: { ...form, comes: 'failed', code: null, report: form.report?.cut ? { ...form.report, cut: false } : form.report } };
}
/** After an order about the computers, and when the page comes back into sight, an open form asks anew. */
export const anew = (state) => state.settings && !state.settings.sending ? asksList({ ...state, settings: { ...state.settings, comes: 'on-way' } }) : state;
export const drawnSince = (state, seenAt) => state.settings?.asking ? { ...state, settings: { ...state.settings, asking: { ...state.settings.asking, askedAt: seenAt(state.settings.asking.askedAt) } } } : state;

/** "Try again" writes over what the page shows at this touch, and nothing that it has not shown. */
function again(state) {
  const form = state.settings;
  if (!form?.list) return state;
  const saw = Object.fromEntries(everyOf(form).map((one) => [keyOf(one), one.value]));
  return save({ ...state, settings: { ...form, saw } }, false);
}

export const acts = {
  'settings-open': open, 'settings-again': retry, 'settings-more': (state) => state.settings ? { ...state, settings: { ...state.settings, more: !state.settings.more } } : state,
  'setting-less': (state, key) => step(state, key, -1), 'setting-more': (state, key) => step(state, key, 1), 'setting-pick': chosen,
  'setting-not-now': closed, 'setting-save': (state) => save(state, false), 'setting-again': again, 'setting-yes': yes,
};
export const droppedFields = without;
