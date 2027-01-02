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
const SUMS = may(has({ ends_at: may(isMoment), costs_at_most: NUMBER, until: may(isMoment), currency: may(isText) }));
const REPORT = listOf(has({ id: isText, kind: isText, name: may(isText), value: isValue, became: isText, code: may(isText), stands: may(isValue) }));
const SAID = has({ comes: isText, code: may(isText), list: may(has({ settings: listOf(SETTING), unseen: Number.isInteger, unseenBy: may(has({ rented: Number.isInteger, computer: Number.isInteger, area: Number.isInteger })) })), report: may(REPORT), read: may(YES), tried: may(listOf(TRIED)), together: SUMS });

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
  /** What nobody typed is not a change, also where the field shows it with fewer digits. */
  if (text === written(one, sawOf(form, one))) return { value: one.value, wrong: null };
  if (text.trim() === '') return { value: one.value, wrong: one.value === null ? null : 'empty' };
  const { value, wrong = null } = readValue(text, boundsOf(one));
  return { value: wrong === null ? value / 10 ** placesOf(one) : null, wrong };
}
const sawOf = (form, one) => { const key = keyOf(one); return Object.hasOwn(form.saw, key) ? form.saw[key] : one.value; };
/** Only what differs from what stands, each with the value that was shown as it was typed. */
export function changesOf(state) {
  const all = everyOf(state.settings).filter(isChangeable).map((one) => ({ one, ...heldOf(state, one) }));
  const wrong = all.filter(({ wrong: why }) => why !== null);
  const changes = all.filter(({ value, wrong: why, one }) => why === null && value !== null && value !== one.value).map(({ one, value }) => ({ id: one.id, kind: one.of.kind, name: one.of.name, value, was: sawOf(state.settings, one), ...one.spends && { until: one.until, then: one.then } }));
  return { wrong, changes };
}
const raisesOf = (form, changes) => changes.filter((change) => { const one = found(form, change); return one !== null && isRaise(one, change.value); });
export const found = (form, { id, kind, name }) => form.list?.settings.find((one) => one.id === id && one.of.kind === kind && one.of.name === name) ?? null;

const ASKED_OF = ['value', 'until', 'then', 'used', 'can', 'spends'];
/** What of the question a new list changes, so that it no longer stands as it was asked. */
const movedIn = (form, list) => (form.asking?.changes ?? []).filter((change) => { const [was, is] = [found(form, change), found({ list }, change)]; return was !== null && (is === null || ASKED_OF.some((name) => was[name] !== is[name])); }).map((change) => keyOf({ id: change.id, of: { kind: change.kind, name: change.name } }));
/** A list takes the place of the one before, and what the person has typed or picked stays. */
function take(state, form, list) {
  const moved = movedIn(form, list);
  let next = { ...state, settings: { ...form, list, ...moved.length && { asking: null, moved } } };
  const saw = { ...form.saw }, picked = { ...form.picked };
  for (const one of list.settings.filter(isChangeable)) {
    const key = keyOf(one);
    if (isField(one)) {
      const isTouched = Object.hasOwn(saw, key) && draftOf(next, fieldOf(key)) !== written(one, saw[key]);
      if (!isTouched || draftOf(next, fieldOf(key)) === written(one, one.value)) { saw[key] = one.value; next = fill(next, fieldOf(key), written(one, one.value)); }
      else if (moved.includes(key)) saw[key] = one.value;
    } else if (!Object.hasOwn(picked, key) || picked[key] === one.value) { delete picked[key]; delete saw[key]; }
    else if (moved.includes(key)) saw[key] = one.value;
  }
  const more = next.settings.more || moved.some((key) => groupOf(next.settings).more.some((one) => keyOf(one) === key));
  return { ...next, settings: { ...next.settings, saw, picked, more } };
}
/** An order belongs to its group, whose form or card says what became of it. */
export const isOrderOf = (order, group, names = []) => order.group === group && (group !== 'computer' || order.names.some((name) => names.includes(name)));
export const orderOf = (state, group, names) => state.settingsOrders.find((order) => isOrderOf(order, group, names)) ?? null;
const isFormOf = (form, order) => form !== null && isOrderOf(order, form.group, form.names);
const without = (drafts) => Object.fromEntries(Object.entries(drafts).filter(([field]) => !isSettingField(field)));
/** What became of an order was seen in the form that closes. One that is on its way stays, and closing stops nothing. */
export const closed = (state) => ({ ...state, settings: null, drafts: without(state.drafts), settingsOrders: state.settingsOrders.filter((order) => order.report === null || !isFormOf(state.settings, order)) });
const seenOrder = (state, value) => { const [group, names] = JSON.parse(value); return { ...state, settingsOrders: state.settingsOrders.filter((order) => order.report === null || !isOrderOf(order, group, names)) }; };

const asksList = (state) => want(state, { want: 'computers', what: { do: 'settings' } });
const opened = (state, group, names = []) => ({ ...closed(state), settings: { group, names, more: false, list: null, comes: 'on-way', code: null, picked: {}, saw: {}, asking: null, moved: [], tried: false, focus: null } });
/** `value`: `rented`, `areas`, or the names of the computers of a card. The field of the first one that would mend something gets the keyboard once it is there. */
function open(state, value) {
  const names = value === 'rented' || value === 'areas' ? null : JSON.parse(value);
  const next = opened(state, names === null ? value : 'computer', names ?? []);
  return asksList(names === null && value === 'rented' ? { ...next, settings: { ...next.settings, focus: state.computers?.standing?.rented?.mends?.[0]?.id ?? null } } : next);
}
const retry = (state) => state.settings ? asksList({ ...state, settings: { ...state.settings, comes: 'on-way' } }) : state;

const at = (state, key) => everyOf(state.settings).find((one) => keyOf(one) === key) ?? null;
/** Anything new that is typed or picked takes the question away, and the last answer of this group. */
const changed = (form) => ({ ...form, asking: null, moved: [] });
const answerGone = (state) => ({ ...state, settingsOrders: state.settingsOrders.filter((order) => order.report === null || !isFormOf(state.settings, order)) });
function pick(state, one, value) {
  const key = keyOf(one), form = state.settings;
  const saw = Object.hasOwn(form.saw, key) ? form.saw : { ...form.saw, [key]: one.value };
  const next = answerGone(state);
  if (isField(one)) return { ...fill(next, fieldOf(key), written(one, value)), settings: { ...changed(form), saw } };
  return { ...next, settings: { ...changed(form), saw, picked: { ...form.picked, [key]: value } } };
}
const chosen = (state, value) => { const [key, to] = JSON.parse(value); const one = state.settings && at(state, key); return one && fits(one, to) ? pick(state, one, to) : state; };
function step(state, key, by) {
  const one = state.settings && at(state, key);
  if (!one || !isStepped(one)) return state;
  const value = heldOf(state, one).value;
  return pick(state, one, stepped(value, by * (one.step ?? 1), { min: one.min ?? 0, max: one.max, step: 1 }));
}
export const typed = (state, field) => state.settings && isSettingField(field) ? answerGone({ ...state, settings: changed(state.settings) }) : state;

function sends(state, changes) {
  const form = state.settings;
  const order = { group: form.group, names: form.names, changes, about: changes.map((change) => found(form, change)), report: null };
  const others = state.settingsOrders.filter((one) => !isFormOf(form, one));
  return want({ ...state, settings: changed(form), settingsOrders: [...others, order] }, { want: 'computers', what: { do: 'set', changes } });
}
export const isSending = (state) => state.settings !== null && orderOf(state, state.settings.group, state.settings.names)?.report === null;
/** `isSure`: the person has said yes to the question that stands there. */
function save(state, isSure) {
  const form = state.settings;
  if (!form?.list || isSending(state)) return state;
  if (isSure) return form.asking ? sends(state, form.asking.changes) : state;
  const { wrong, changes } = changesOf(state);
  if (wrong.length) return { ...answerGone(state), settings: { ...changed(form), tried: true, more: form.more || wrong.some(({ one }) => groupOf(form).more.includes(one)) } };
  if (!changes.length) return closed(state);
  const raises = raisesOf(form, changes);
  if (!raises.length) return sends(state, changes);
  /** Several are tried as one change, with those that raise nothing, where Engine Room can: a queue that can, and one name for all. */
  const sent = changes.length === 1 ? raises : form.list.unseenBy && changes.every(({ name }) => name === changes[0].name) ? changes : [];
  const next = { ...answerGone(state), settings: { ...changed(form), asking: { askedAt: state.at, since: state.at, changes, sent, tried: sent.length ? null : [] } } };
  return sent.length ? want(next, { want: 'computers', what: { do: 'try', changes: sent } }) : next;
}
/** How long the yes rests while nobody has said what it may cost. */
const ASKING_MS = 5000;
export const isAsking = ({ asking }, at) => asking.tried === null && at - asking.since < ASKING_MS;
/** The yes comes up where "Save" stood, so a second tap that was meant for that one agrees to nothing. */
const yes = (state) => state.settings?.asking && (isAsking(state.settings, state.at) || isTooSoon({ at: state.at, shownAt: state.settings.asking.askedAt, pickedAt: -Infinity })) ? state : save(state, true);
/** The yes has moved on the glass, so no touch that was meant for what stood there counts. */
export const moved = (state) => state.settings?.asking ? { ...state, settings: { ...state.settings, asking: { ...state.settings.asking, askedAt: state.at } } } : state;
/** After an answer to what was sent: what is set as it was asked is no longer held, and what somebody else changed is shown beside what was typed. */
function reported(state, report) {
  let next = state;
  const saw = { ...state.settings.saw }, picked = { ...state.settings.picked }, moved = [...state.settings.moved];
  for (const one of report) {
    const setting = found(next.settings, one);
    if (!setting) continue;
    const key = keyOf(setting);
    if (one.code === 'changed-meanwhile') moved.push(key);
    else if (one.became === 'set' && picked[key] === one.value) delete picked[key];
    if (one.became === 'set' && isField(setting) && draftOf(next, fieldOf(key)) === written(setting, one.value)) next = fill(next, fieldOf(key), written(setting, setting.value));
    saw[key] = setting.value;
  }
  return { ...next, settings: { ...next.settings, saw, picked, moved } };
}
/** A list that came since says anew what stands where nobody knows of a change, and says nothing of one that it no longer holds. */
const stoodBy = (order, list) => ({ ...order, report: { read: true, all: order.report.all.map((one) => { if (one.became !== 'lost') return one; const { stands, ...lost } = one, holds = found({ list }, one); return holds ? { ...lost, stands: holds.value } : lost; }) } });
const renewed = (state, list) => ({ ...state, settingsOrders: state.settingsOrders.map((one) => one.report ? stoodBy(one, list) : one) });
const withOrder = (state, was, is) => ({ ...state, settingsOrders: state.settingsOrders.map((order) => order === was ? is : order) });
const isSame = (changes, others) => JSON.stringify(changes) === JSON.stringify(others);
const taken = (state, said) => {
  const form = state.settings;
  const next = { ...state, settings: { ...form, comes: said.comes, code: said.code ?? null } };
  const listed = said.list ? take(next, next.settings, said.list) : next;
  return listed.settings.focus && listed.settings.list ? focusOn(listed, listed.settings.focus) : listed;
};
/** What the desk says of the settings, as the answer to `of`. */
export function answered(state, said, of) {
  const isReadable = Boolean(said) && SAID(said);
  if (of.do === 'try') {
    const asking = state.settings?.asking;
    if (!asking || !isSame(of.changes, asking.sent)) return state;
    /** What comes moves the button that says yes, so the half second begins anew. */
    return { ...state, settings: { ...state.settings, asking: { ...asking, tried: isReadable ? said.tried ?? [] : [], together: isReadable ? said.together ?? null : null, askedAt: state.at } } };
  }
  const order = of.do === 'set' ? state.settingsOrders.find((one) => one.report === null && isSame(one.changes, of.changes)) ?? null : null;
  let next = state;
  if (state.settings) next = isReadable ? taken(state, said) : { ...state, settings: { ...state.settings, comes: 'failed', code: null } };
  const isListed = isReadable && said.comes === 'here' && Boolean(said.list);
  if (isListed) next = renewed(next, said.list);
  if (of.do === 'set') {
    if (!order) return next;
    const report = isReadable ? { all: said.report ?? [], read: said.read === true } : { all: of.changes.map((one) => ({ ...one, became: 'lost', code: null })), read: false };
    next = withOrder(next, order, { ...order, report });
    return isFormOf(next.settings, order) ? reported(next, report.all) : next;
  }
  return next;
}
function focusOn(state, id) {
  const one = everyOf(state.settings).find((each) => each.id === id);
  const next = { ...state, settings: { ...state.settings, focus: null } };
  return one && isField(one) ? focus(next, fieldOf(keyOf(one))) : next;
}
/** The way to the desk was lost. What was sent is not sent again; the list is asked for, and then the page says what stands there. */
export function cut(state, of) {
  if (of.do === 'try') return state;
  if (of.do === 'set') {
    const order = state.settingsOrders.find((one) => one.report === null && isSame(one.changes, of.changes));
    if (!order) return state;
    const next = withOrder(state, order, { ...order, report: { all: of.changes.map((one) => ({ ...one, became: 'lost', code: null })), read: false } });
    return isFormOf(next.settings, order) ? asksList({ ...next, settings: { ...next.settings, comes: 'on-way' } }) : next;
  }
  return state.settings ? { ...state, settings: { ...state.settings, comes: 'failed', code: null } } : state;
}
/** After an order about the computers, and when the page comes back into sight, an open form asks anew. */
export const anew = (state) => state.settings && !isSending(state) ? asksList({ ...state, settings: { ...state.settings, comes: 'on-way' } }) : state;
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
  'setting-not-now': closed, 'setting-save': (state) => save(state, false), 'setting-again': again, 'setting-yes': yes, 'setting-seen': seenOrder,
};
export const droppedFields = without;
