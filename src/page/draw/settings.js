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
  if (typeof value !== 'number') return String(value).replace(/\p{Bidi_Control}/gu, '');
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
const endsLine = (until, now) => say(words.ends, { time: byDayOf(until, now) });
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
  const { one, key, value, field, stepped, changeable, wrong, ends, stands, atLeast, back, below, leaves, renews } = view;
  const label = nameOf(one);
  const why = changeable ? null : one.can ? null : [one.why_says ?? own(fixed, one.why_not) ?? fixed.other];
  const lines = [
    one.says === null ? null : [one.says], why, setLine(one, now), untilLine(one, now), ends === null ? null : endsLine(ends, now), atLeast === null ? null : say(words.atLeast, { value: valueText(one, atLeast) }),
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
const isAmount = ({ to }) => typeof to === 'number';
function sumsOf(tried, currency, now) {
  const most = !tried || tried.costs_at_most === null ? null : say(ask.most, { value: moneyIn(tried.currency ?? currency)(tried.costs_at_most) });
  return [most, tried?.ends_at ? say(ask.lasts, { time: atOf(tried.ends_at, now) }) : null].filter(Boolean);
}
function questionBefore(asked, now, off) {
  const { raises, others, ends, isWaiting, renews, together } = asked;
  const lines = raises.flatMap(({ one, to, tried }) => {
    const money = moneyIn(one.currency), spent = one.used;
    const isKnown = isOfDayOrMonth({ one });
    const upTo = !isKnown ? say(isAmount({ to }) ? ask.upTo : ask.to, { name: nameOf(one), value: valueText(one, to) }) : say(one.id === 'rent.day' ? renting.upToDay : renting.upToMonth, { limit: money(to) });
    const used = !isKnown || spent === null ? null : one.id === 'rent.day' ? say(renting.usedToday, { used: money(spent) }) : renews === null ? say(renting.used, { used: money(spent) }) : say(renting.usedAnew, { used: money(spent), day: dateOf(renews, now) });
    return [upTo, used, isKnown && spent !== null && to <= spent ? belowLine(one, spent, renews, now) : null, ...sumsOf(tried, one.currency, now)].filter(Boolean);
  });
  /** Of several at once the sums hold for all together, so they stand once. */
  lines.push(...sumsOf(together, raises[0]?.one.currency, now));
  const also = others.map(({ one, to }) => `${nameOf(one)}, ${valueText(one, to)}`).join('; ');
  const sum = (id) => { const raise = raises.find(({ one }) => one.id === id); return raise ? moneyIn(raise.one.currency)(raise.to) : null; };
  const known = raises.every(isOfDayOrMonth);
  const [day, month] = [sum('rent.day'), sum('rent.month')];
  const yes = known && day && month ? say(renting.yesBoth, { day, month }) : known && month ? say(renting.yesMonth, { limit: month }) : known && day ? say(renting.yesDay, { limit: day })
    : raises.length > 1 ? [ask.yesMany] : isAmount(raises[0]) ? say(ask.yesOne, { value: valueText(raises[0].one, raises[0].to) }) : [ask.yesSave];
  const after = [...ends.map((until) => endsLine(until, now)), also ? say(ask.also, { all: also }) : null, isWaiting ? [ask.asking] : null].filter(Boolean);
  return askOf({ lines: [...lines, ...after], yes: { act: 'setting-yes', says: yes }, no: { act: 'setting-not-now', says: [question.notNow] }, off, rests: isWaiting });
}

const namesOf = (all) => inLine(all.map(({ one, id }) => one ? nameOf(one) : id));
/** After these a second try meets the same answer. */
const NO_SECOND = ['may-not-steer', 'card-says-no', 'no-effect-now', 'unknown-setting', 'too-old', 'out-of-bounds'];
/** What became of an order. `canAct`: in the form, where it can be tried again; on a card it is only read and put away. */
function reportNote({ all, read }, off, canAct, seen = null) {
  const done = all.filter(({ became }) => became === 'set'), lost = all.filter(({ became }) => became === 'lost'), not = all.filter(({ became }) => became !== 'set' && became !== 'lost');
  const done_ = seen === null ? [] : [button('setting-seen', seen, [words.seen], 'sm quiet', { off: false })];
  if (!lost.length && !not.length) return note('', 'ok', [came.set], done_);
  const first = all.find(({ became }) => became === 'lost' || became === 'refused') ?? not[0];
  const why = first.code === null ? first.became === 'lost' && read ? [came.noAnswer] : [] : own(refusals, first.code) ? [refusals[first.code]] : say(refusals.other, { code: first.code });
  const stands = !lost.length ? [] : !read ? [[came.cannotTell]] : lost.map((each) => each.one && 'stands' in each ? say(came.stands, { name: nameOf(each.one), value: valueText(each.one, each.stands) }) : [came.cannotTell]);
  const parts = [
    done.length ? say(came.done, { names: namesOf(done) }) : null,
    not.length ? done.length || lost.length ? say(came.rest, { names: namesOf(not) }) : all.length > 1 ? [came.nothing] : null : null,
    why, ...stands,
  ].filter((part) => part && part.length);
  /** What stands as it was asked, and what somebody else changed, needs no second try. */
  const isAgain = !NO_SECOND.includes(first.code) && [...lost, ...not].some((each) => each.code !== 'changed-meanwhile' && !(each.became === 'lost' && each.stands === each.value));
  const again = !canAct ? [] : lost.length && !read ? [button('settings-again', null, [words.again], 'sm')] : isAgain ? [button('setting-again', null, [words.again], 'sm', { off })] : [];
  return note('am', 'dunno', parts.flatMap((part, n) => n === 0 ? part : [' ', ...part]), [...again, ...done_]);
}

/** The form of one group of settings, or the question before more money in its place. */
export function formOf(seen, now, off) {
  const { comes, code, list, first, more, isMore, unseen, asking, sending, report, changes, group } = seen;
  if (asking) return div('form', [questionBefore(asking, now, off)], { key: 'setting' });
  const rests = off || sending;
  const shown = isMore ? [...first, ...more] : first;
  const isNamed = group === 'areas' || new Set([...first, ...more].map(({ name }) => name)).size > 1;
  /** One button reads the list again, and where nobody knows of a change it stands at that. */
  const isUnread = report !== null && !report.read && report.all.some(({ became }) => became === 'lost');
  const says = comes === 'on-way' ? p('small', [words.asking])
    : comes === 'failed' && !isUnread ? note('am', 'dunno', code === 'too-old' || code === 'connection-ended' ? [refusals[code]] : [words.failed], [button('settings-again', null, [words.again], 'sm')]) : null;
  return div('form', [
    says,
    rowsOf(shown, now, rests, isNamed),
    more.length ? press('settings-more', null, 'btn quiet', [isMore ? words.less : words.more], { expanded: isMore }) : null,
    list && comes === 'here' && !first.length && !more.length ? p('small', [words.none]) : null,
    unseen > 0 ? p('small', say(words.hidden, { n: unseen })) : null,
    sending ? p('small', [came.sending]) : null,
    report ? reportNote(report, rests, true) : null,
    div('acts', [
      [...first, ...more].some(({ changeable }) => changeable) ? button('setting-save', null, [words.save], 'go', { off: rests }) : null,
      button('setting-not-now', null, [changes && !sending ? question.notNow : words.close], 'quiet'),
    ]),
  ], { key: 'setting' });
}
/** What a card says of an order whose form is closed. */
export const outcomeOf = (one) => !one ? null : one.sending ? p('small', [came.sending]) : reportNote(one.report, false, false, one.value);
export const opens = (value, label, off, look = 'sm') => button('settings-open', value, [label], look, { off });
