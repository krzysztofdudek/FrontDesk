import { became, mark } from '../../words/sentences/became.js';
import { common } from '../../words/sentences/common.js';
import { home, more, news, said, trouble } from '../../words/sentences/home.js';
import { closed, files as fileSays, question } from '../../words/sentences/question.js';
import { answered } from './answer.js';
import { b, br, button, div, el, field, icon, link, note, p, press, shape, span, strip, whose } from './parts.js';
import { agents } from '../../words/sentences/agents.js';
export { field };
import { alarmLine } from './alarms.js';
import { isPlain, prose } from './prose.js';
import { say } from './say.js';
import { atOf, sinceOf, stampOf, untilOf } from './when.js';

/** Beside the field into which somebody wanted to put one more file. */
export const noRoomOf = (why) => why === null ? null : note('am', 'wait', [why === 'disk' ? fileSays.diskShort : fileSays.noRoom]);
export const fieldWords = (hint) => ({ hint, add: common.addFile, send: common.send, remove: common.remove });

function bandLine({ why, since }, now) {
  const never = (since ?? null) === null;
  const time = never ? '' : atOf(since, now);
  switch (why) {
    case 'no-net': return note('am', 'way', never ? [trouble.noNetworkYet] : say(trouble.noNetwork, { time }));
    case 'desk': return note('am', 'dunno', never ? [trouble.deskNotYet] : say(trouble.deskSilent, { time }));
    default: return note('am', 'dunno', [trouble.full]);
  }
}
/** Why the buttons of a question rest, on a phone, where the talk lies under it. */
export const awayOf = (away, now) => away === null ? null : away.why === 'no-net' ? note('am', 'way', [trouble.noNetworkHere]) : bandLine(away, now);
export const bandOf = ({ band, now }) => band.length ? div('band', band.map((one) => bandLine(one, now))) : null;

/** Each gives the bold line and the small one. */
const NEWS = {
  'does-not-count': ({ title }) => [[title], [news.doesNotCount]],
  'not-read': ({ title, at }, now) => [say(news.notRead, { time: atOf(at, now) }), [title]],
  withdrawn: ({ title, reason }) => [[reason ? say(closed.withdrawnWhy, { reason }) : closed.withdrawn], [title]],
  'went-back': ({ at }, now) => [say(news.wentBack, { time: atOf(at, now) }), [news.wentBackMeans]],
};
export const newsLine = (one, now) => {
  const [title, small] = one.known ? NEWS[one.code](one, now) : [[news.unknown], [one.title ?? '']];
  return strip(`news ${one.id}`, one.look, one.look === 'bad' ? 'bad' : 'wait', title, small, 'news', one.id);
};

export const dueWords = ({ at, past }, now) => say(past ? common.wasNeededBy : common.neededBy, { time: atOf(at, now) });
/** Hour and dot never part at the end of a line. */
export const dotted = (text) => `\u00a0·\u00a0${text}`;

export function pinOf(pin, now) {
  if (pin.n === 0) return press('list', null, 'pin', [span('t', [shape('dunno'), span('', say(common.oddOnes, { n: pin.odd })), icon('chevR', 's')])], { key: 'pin' });
  const old = pin.asOf === null ? [] : [' · ', say(home.asOf, { time: atOf(pin.asOf, now) })];
  return press('open', pin.id, pin.n > 1 ? 'pin many' : 'pin', [
    span('t', [shape(pin.stands ? 'bars' : 'wait'), span('', [say(common.waits, { n: pin.n }), old]), icon('chevR', 's')]),
    el('strong', '', [pin.title]),
    span('rowb', [whose(pin.area), pin.project, dotted(sinceOf(pin.since, now)), pin.due ? [' · ', dueWords(pin.due, now)] : null]),
    pin.odd ? span('rowb am', say(common.oddOnes, { n: pin.odd })) : null,
  ], { key: 'pin' });
}

const status = (id, { shape: sign, look = '', seconds = 0 }, words, acts) => div(`st ${sign === 'bad' ? 'bad' : look}`.trim(), [span('w', [shape(sign, seconds), span('', words)]), acts], { key: `status ${id}` });
export const filesOf = (files) => files.map(({ name }) => span('f', [icon('doc', 's'), name]));

/** What words that nobody has fetched wait for. They go in by themselves, once. */
const heldWords = (held, now) => held?.why === 'silent' ? say(said.silent, { computer: held.on, time: atOf(held.since, now) }) : [held?.why === 'no-thread' ? said.noThread : said.goesIn];
const SAID = {
  here: ({ id, noRoom }) => ['way', [noRoom ? said.noRoom : said.noNetwork], link('unsay', id, [said.takeBack])],
  sending: () => ['way', [said.onWay]],
  'on-way': () => ['way', [said.onWay]],
  unknown: () => ['dunno', [said.unsure]],
  unsure: () => ['dunno', [became.unsureThere], null, 'am'],
  refused: ({ text }) => ['bad', [common.notSent], link('copy', text, [agents.copyWords]), 'bad'],
  got: ({ arrivedAt }, now) => ['ok', say(said.arrived, { time: atOf(arrivedAt, now) })],
  waits: ({ held }, now) => ['way', [said.notRead, ' ', heldWords(held, now)], null, 'am'],
};
function mineOf(entry, now) {
  const me = div('me', [entry.text, filesOf(entry.files)], { key: entry.id });
  if (entry.state === null) return [me];
  const [sign, words, acts, look] = Object.hasOwn(SAID, entry.state) ? SAID[entry.state](entry, now) : ['dunno', [home.unknownEntry]];
  return [me, status(entry.id, { shape: sign, look }, words, acts)];
}

/** The buttons under an answer. Two that both hold it up stand beside each other. */
const actsOf = (acts) => {
  const all = acts.map(({ act, says, value }) => link(act, value, [became[says] ?? common[says]]));
  return acts.some(({ act }) => act === 'stop') ? span('two', all) : all;
};
function becameWords({ says, time, seconds, person, computer, words = '', area = '', pick = null }, { project, answer }, now) {
  const picked = (n) => answer.options[n - 1] ? answered({ ...answer, option: answer.options[n - 1] }) : String(n);
  const values = {
    project, seconds, computer, words, area, person, time: time ? atOf(time, now) : '', answer: pick === null ? became.inWords : picked(pick).replace(' · ', ', '),
  };
  /** One that stands alone has no full stop. */
  return says.flatMap((name, at) => [at > 0 ? isEnded(became[says[at - 1]]) ? ' ' : '. ' : '', say(became[name], values)]);
}
const isEnded = (sentence) => sentence === undefined || /[.?!”]$/.test(sentence);

/** What the agent said last stands inside the sentence that says so, or below it when it has more than one line, or marks. */
function repliedOf({ became: end, replies }) {
  const last = replies.at(-1);
  if (!last || !end.says.includes('answeredYou')) return { end, replies };
  if (isPlain(last.words)) return { end, replies: replies.slice(0, -1) };
  return { end: { ...end, says: end.says.map((name) => name === 'answeredYou' ? 'answeredYouBelow' : name) }, replies };
}

/** Under an answer: what became of it, what can be done, and what its agent said to it. */
export function afterAnswer(entry, now) {
  const { end, replies } = repliedOf(entry);
  return [
    status(entry.id, end, becameWords(end, entry, now), actsOf(end.acts)),
    replies.map((one, n) => div('msg md', [el('small', '', [entry.project, dotted(atOf(one.at, now))]), prose(one.words)], { key: `reply ${entry.id} ${n}` })),
  ];
}
function answerOf(entry, now) {
  const { id, answer, before, consent } = entry;
  const chosen = consent ? mark.consent : answered(answer);
  const rank = (sentence, at) => span('rank', [say(sentence, { time: atOf(at, now) })]);
  const old = before && (before.answer.kind === 'consent' && before.answer.option?.code === 'approve' ? mark.consent : answered(before.answer) || before.answer.words);
  const me = div(entry.off ? 'me off' : 'me', [
    el('small', '', [whose(entry.area), entry.title]),
    before ? [before.both ? rank(mark.first, before.at) : null, span('rep', [old]), before.both ? rank(mark.now, entry.at) : null] : null,
    chosen, answer.words === null ? null : [chosen === '' ? null : br(), answer.words], filesOf(entry.files),
  ], { key: id });
  return [me, afterAnswer(entry, now)];
}

export function entryOf(entry, now) {
  switch (entry.is) {
    case 'day': return p('stamp', [stampOf(entry.at, now)], { key: entry.id });
    case 'coordinator': return div('msg md', prose(entry.text), { key: entry.id });
    case 'mine': return mineOf(entry, now);
    case 'typed': return div('me', [el('small', '', [home.typedThere]), entry.text, filesOf(entry.files)], { key: entry.id });
    case 'working': return p('work', [home.working], { key: entry.id });
    case 'answer': return answerOf(entry, now);
    case 'put-off': return p('lt', [span('', say(home.putOff, { until: untilOf(entry.until, now), title: [whose(entry.area), entry.title].flat().filter(Boolean) })), link('bring-back', entry.id, [home.bringBack])], { key: entry.id });
    default: return p('lt', [span('', [home.unknownEntry])], { key: entry.id });
  }
}

function emptyOf({ is, inTalk, project }) {
  if (is === 'cannot-tell') return inTalk ? p('lt none', [common.cannotTellWaits]) : div('empty', [el('h1', '', [common.cannotTellWaits])]);
  if (inTalk) return p('lt none', [home.noneInTalk]);
  if (is === 'first') return div('empty', [el('h1', '', [home.noQuestionsYet]), p('', project === null ? [home.firstRuns] : say(home.first, { project }))]);
  return div('empty', [el('h1', '', [common.nothingWaits]), p('', [home.workGoesOn])]);
}

const LINES = [70, 88, 44];
export function footOf({ lost = null, area, noRoom, field: box }) {
  if (lost !== null) return div('foot', [note('am', 'dunno', say(home.cannotRead, { computer: lost }), [button('copy-for-agent', 'front-desk status', [icon('copy', 's'), common.copyForAgent], 'sm')])]);
  return div('foot', [
    area === null ? null : div('whom', [p('hint', say(home.namesArea, { area })), div('acts', [button('to-coordinator', null, [home.sendToCoordinator])])], { key: 'whom' }),
    field(box, fieldWords(common.writeAnything)), noRoomOf(noRoom),
  ]);
}

/** A device that does not call yet says so, below what waits. */
export const offerOf = () => div('band', [note('', 'way', [more.notCalled], [button('notice', null, [icon('bell', 's'), more.turnOn], 'sm'), button('no-notice', null, [question.notNow], 'quiet sm')])], { key: 'offer' });

export function talk(seen) {
  const { talk: shown, now, led } = seen;
  const { empty } = shown;
  return el('section', 'talk', [
    el('header', 'head', [seen.agentsOn ? press('go', 'home', 'back', [icon('chevL'), agents.title]) : el('h2', '', [led ? common.coordinator : common.yourAnswers]), press('go', 'more', 'tap', [common.more])]),
    bandOf(seen), shown.alarm ? alarmLine(shown.alarm, now) : null, shown.news.map((one) => newsLine(one, now)), shown.pin ? pinOf(shown.pin, now) : null, shown.offer ? offerOf() : null,
    div(led ? 'log' : 'log list', [div('in', [
      shown.loading ? LINES.map((n) => div(`sk w${n}`)) : null,
      empty && !(empty.inTalk && led) ? emptyOf(empty) : null, shown.log.map((entry) => entryOf(entry, now)), empty?.inTalk && led ? emptyOf(empty) : null,
    ])], led ? { scrolls: 'log' } : { scrolls: 'log', top: String(shown.top ?? '') }),
    shown.foot ? footOf(shown.foot) : null,
  ], { key: 'talk' });
}
