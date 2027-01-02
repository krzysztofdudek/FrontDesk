import { ask, came, fixed, form as words, last, own as ownWords, refusals, wrong as wrongs } from '../../words/sentences/settings.js';
import { renting } from '../../words/sentences/computers.js';
import { question } from '../../words/sentences/question.js';
import { own } from '../../shared/both/own.js';
import { placesOf } from '../../shared/both/settings.js';
import { button, div, note, p, press } from './parts.js';
import { amountOf, askOf, choiceOf, readOf, stepperOf, switchOf } from './setting.js';
import { inLine, say } from './say.js';
import { atOf, byDayOf, dateOf } from './when.js';

const isCurrency = (currency) => /^[A-Z]{3}$/.test(currency ?? '');
/** Money as it is written, with nothing behind a whole sum. */
export const moneyIn = (currency) => { const format = new Intl.NumberFormat('en-US', { ...isCurrency(currency) ? { style: 'currency', currency } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }, trailingZeroDisplay: 'stripIfInteger' }); return (n) => format.format(n); };
const signOf = (currency) => isCurrency(currency) ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).formatToParts(0).find(({ type }) => type === 'currency')?.value ?? '' : '';
/** What stands behind a number, by its unit. Money has its sign before it, and a count is said by the name of the setting. */
const AFTER = { percent: '%', minutes: 'min', cores: 'cores', computers: '', money: '' };
const afterOf = (unit) => unit === undefined || unit === null ? '' : own(AFTER, unit) ?? unit;

function valueText(one, value) {
  if (value === null) return words.unsaid;
  if (one.kind === 'choice') return one.choices?.find((each) => each.value === value)?.label ?? String(value);
  if (typeof value === 'boolean') return value ? words.on : words.off;
  if (typeof value !== 'number') return String(value);
  if (one.unit === 'money') return moneyIn(one.currency)(value);
  const after = afterOf(one.unit);
  return after === '' ? String(value) : after === '%' ? `${value}%` : `${value}\u00a0${after}`;
}
const nameOf = (one) => one.of.kind === 'rented' ? own(ownWords, one.id) ?? one.label : one.label;

function setLine({ set }, now) {
  if (!set) return null;
  const time = byDayOf(set.since, now);
  if (set.from === 'page') return say(last.page, { time });
  if (set.by === 'program') return say(last.program, { time });
  if (set.by === 'person') return set.on === null ? say(last.hand, { time }) : say(last.person, { computer: set.on, time });
  return say(last.file, { time });
}
const untilLine = (one, now) => one.until === null ? null : one.then === null ? say(words.untilOnly, { time: byDayOf(one.until, now) }) : say(words.until, { time: byDayOf(one.until, now), value: valueText(one, one.then) });
const leavesLines = (leaves) => !leaves ? [] : [leaves.busy ? say(renting.busy, { n: leaves.busy }) : null, leaves.idle ? say(renting.idle, { n: leaves.idle }) : null].filter(Boolean);
function belowLine(one, used, renews, now) {
  const spent = moneyIn(one.currency)(used);
  if (one.id === 'rent.day') return say(renting.belowDay, { spent });
  return renews === null ? say(renting.belowMonth, { spent }) : say(renting.belowMonthUntil, { spent, day: dateOf(renews, now) });
}
function wrongLine(code, one) {
  if (code === null) return null;
  const isMoney = one.unit === 'money', places = placesOf(one);
  if (code === 'form') return [isMoney ? wrongs.formMoney : wrongs.form];
  if (code === 'places') return places === 0 ? [wrongs.places] : places === 2 ? [wrongs.placesMoney] : say(wrongs.placesMore, { n: places });
  if (code === 'high') return say(wrongs.high, { max: valueText(one, one.max ?? 9_999_999) });
  if (code === 'low') return say(wrongs.low, { min: valueText(one, one.min ?? 0) });
  return [wrongs[code]];
}

function row(view, now, off) {
  const { one, key, value, field, stepped, changeable, wrong, stands, atLeast, back, below, leaves, renews } = view;
  const label = nameOf(one);
  const why = changeable ? null : one.can ? null : [one.why_says ?? own(fixed, one.why_not) ?? fixed.other];
  const lines = [
    one.says === null ? null : [one.says], why, setLine(one, now), untilLine(one, now), atLeast === null ? null : say(words.atLeast, { value: valueText(one, atLeast) }),
    stands === undefined ? null : say(words.stands, { value: valueText(one, stands) }), below === null ? null : belowLine(one, below, renews, now), ...leavesLines(leaves),
  ].filter(Boolean);
  const backs = back === null ? null : press('setting-pick', JSON.stringify([key, back]), 'btn quiet reset', say(words.back, { value: valueText(one, back) }), { off });
  const control = () => {
    if (!changeable) return readOf({ key, label, value: valueText(one, value), lines });
    if (field) return amountOf({ key, label, sign: one.unit === 'money' ? signOf(one.currency) : '', after: afterOf(one.unit), field: field.id, text: field.text, wrong: wrongLine(wrong, one), lines });
    if (stepped) return stepperOf({ key, label, value: valueText(one, value), least: value <= (one.min ?? 0), most: value >= one.max, off, less: { act: 'setting-less', value: key, label: one.id === 'rent.most' ? renting.fewer : words.fewer }, more: { act: 'setting-more', value: key, label: one.id === 'rent.most' ? renting.more : words.bigger }, lines });
    if (one.kind === 'switch') return switchOf({ key, label, checked: value === true, off, act: 'setting-pick', value: JSON.stringify([key, value !== true]), lines });
    if (one.kind === 'choice') return choiceOf({ key, label, off, lines, choices: one.choices.map((each) => ({ act: 'setting-pick', value: JSON.stringify([key, each.value]), says: each.label, chosen: each.value === value })) });
    return readOf({ key, label, value: valueText(one, value), lines });
  };
  return [control(), backs];
}
/** Under the name of a computer or an area where a form has more than one. */
function rowsOf(rows, now, off, isNamed) {
  if (!isNamed) return rows.map((view) => row(view, now, off));
  return [...Map.groupBy(rows, ({ name }) => name)].map(([name, all]) => div('group', [p('label', [name ?? '']), all.map((view) => row(view, now, off))], { key: `group ${name}` }));
}

const isOfDayOrMonth = ({ one }) => one.id === 'rent.day' || one.id === 'rent.month';
function questionBefore(asked, now, off) {
  const { raises, renews } = asked;
  const lines = raises.flatMap(({ one, to, tried }) => {
    const money = moneyIn(one.currency), spent = one.used;
    const isKnown = isOfDayOrMonth({ one });
    const upTo = !isKnown ? say(ask.upTo, { name: nameOf(one), value: valueText(one, to) }) : say(one.id === 'rent.day' ? renting.upToDay : renting.upToMonth, { limit: money(to) });
    const used = !isKnown || spent === null ? null : one.id === 'rent.day' ? say(renting.usedToday, { used: money(spent) }) : renews === null ? say(renting.used, { used: money(spent) }) : say(renting.usedAnew, { used: money(spent), day: dateOf(renews, now) });
    const most = tried?.costs_at_most === null || !tried ? null : say(ask.most, { value: moneyIn(tried.currency ?? one.currency)(tried.costs_at_most) });
    const lasts = tried?.ends_at ? say(ask.lasts, { time: atOf(tried.ends_at, now) }) : null;
    return [upTo, used, isKnown && spent !== null && to <= spent ? belowLine(one, spent, renews, now) : null, most, lasts].filter(Boolean);
  });
  const sum = (id) => { const raise = raises.find(({ one }) => one.id === id); return raise ? moneyIn(raise.one.currency)(raise.to) : null; };
  const known = raises.every(isOfDayOrMonth);
  const [day, month] = [sum('rent.day'), sum('rent.month')];
  const yes = known && day && month ? say(renting.yesBoth, { day, month }) : known && month ? say(renting.yesMonth, { limit: month }) : known && day ? say(renting.yesDay, { limit: day }) : raises.length === 1 ? say(ask.yesOne, { value: valueText(raises[0].one, raises[0].to) }) : [ask.yesMany];
  return askOf({ lines, yes: { act: 'setting-yes', says: yes }, no: { act: 'setting-not-now', says: [question.notNow] }, off });
}

const namesOf = (all) => inLine(all.map(({ one, id }) => one ? nameOf(one) : id));
function reportNote({ all, read }, off) {
  const done = all.filter(({ became }) => became === 'set'), rest = all.filter(({ became }) => became !== 'set');
  if (!rest.length) return note('', 'ok', [came.set]);
  const first = rest.find(({ became }) => became !== 'not-sent') ?? rest[0];
  const isLost = first.became === 'lost';
  const why = first.code === null ? isLost ? [came.noAnswer] : [] : own(refusals, first.code) ? [refusals[first.code]] : say(refusals.other, { code: first.code });
  const stands = !isLost ? [] : !read ? [[came.cannotTell]] : rest.filter((each) => each.became === 'lost' && each.one && 'stands' in each).map((each) => say(came.stands, { name: nameOf(each.one), value: valueText(each.one, each.stands) }));
  const parts = [
    done.length ? say(came.done, { names: namesOf(done) }) : null,
    done.length || (all.length > 1 && !isLost) ? done.length ? say(came.rest, { names: namesOf(rest) }) : [came.nothing] : null,
    why, ...stands,
  ].filter((part) => part && part.length);
  /** What stands as it was asked needs no second try. */
  const again = rest.some((each) => each.code !== 'changed-meanwhile' && !(each.became === 'lost' && each.stands === each.value)) ? [button('setting-again', null, [words.again], 'sm', { off })] : [];
  return note('am', 'dunno', parts.flatMap((part, n) => n === 0 ? part : [' ', ...part]), again);
}

/** The form of one group of settings, or the question before more money in its place. */
export function formOf(seen, now, off) {
  const { comes, code, list, first, more, isMore, unseen, asking, sending, report, isWaitingForList, changes, group } = seen;
  if (asking) return div('form', [questionBefore(asking, now, off)], { key: 'setting' });
  const rests = off || sending;
  const isNamed = group === 'areas' || new Set([...first, ...more].map(({ name }) => name)).size > 1;
  const says = comes === 'on-way' || isWaitingForList ? p('small', [words.asking])
    : comes === 'failed' ? note('am', 'dunno', code === 'too-old' || code === 'connection-ended' ? [refusals[code]] : [words.failed], [button('settings-again', null, [words.again], 'sm')]) : null;
  return div('form', [
    says,
    rowsOf(first, now, rests, isNamed),
    more.length ? press('settings-more', null, 'btn quiet', [isMore ? words.less : words.more], { expanded: isMore }) : null,
    isMore ? rowsOf(more, now, rests, isNamed) : null,
    list && comes === 'here' && !first.length && !more.length ? p('small', [words.none]) : null,
    unseen > 0 ? p('small', say(words.hidden, { n: unseen })) : null,
    sending ? p('small', [came.sending]) : null,
    report ? reportNote(report, rests) : null,
    div('acts', [
      [...first, ...more].some(({ changeable }) => changeable) ? button('setting-save', null, [words.save], 'go', { off: rests }) : null,
      button('setting-not-now', null, [changes ? question.notNow : words.close], 'quiet'),
    ]),
  ], { key: 'setting' });
}
export const opens = (value, label, off, look = 'sm') => button('settings-open', value, [label], look, { off });
