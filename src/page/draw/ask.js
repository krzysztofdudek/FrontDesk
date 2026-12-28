import { outside } from '../../shared/both/address.js';
import { marked } from '../../shared/both/letters.js';
import { closed, files as fileWords, question } from '../../words/sentences/question.js';
import { asks } from '../../words/sentences/question.js';
import { common } from '../../words/sentences/common.js';
import { consent } from '../../words/sentences/consent.js';
import { home } from '../../words/sentences/home.js';
import { answered, choiceOf, leadsOf } from './answer.js';
import { became, cutOff as cutOffWords } from '../../words/sentences/became.js';
import { deviceNamed } from './keys.js';
import { fileRow, goneRow, pictures } from './files.js';
import { unseenMark } from './letters.js';
import { b, br, button, div, el, field, icon, label, note, p, press, shape, span, whose } from './parts.js';
import { beginningOf, prose } from './prose.js';
import { inLine, say } from './say.js';
import { awayOf, dotted, doubtWords, fieldWords, noRoomOf } from './talk.js';
import { atOf, dateOf, isToday, sinceOf, untilOf } from './when.js';
import { partsOf } from '../../shared/both/marks.js';
import { own } from '../../shared/both/own.js';

function headOf({ led, place }, device) {
  return el('header', 'head', [
    device === 'phone' ? press('close', null, 'back', [icon('chevL'), led ? common.talk : common.answers]) : span(''),
    place ? span('pages', [
      press('step', -1, 'tap', [icon('chevL')], { label: question.previous }), press('list', null, 'n', say(common.steps, place)), press('step', 1, 'tap', [icon('chevR')], { label: question.next }),
    ]) : null,
  ]);
}

/** An address stands without its beginning, as the browser spells it, and opens outside. One that the page does not open stands as it was written. */
const shownAddress = (text) => outside(text).replace(/^https:\/\//, '');
/** Where a button leads that does not say it itself. */
const leadsTo = (text) => outside(text) === null ? null : el('small', 'to', [shownAddress(text)]);
const leave = (text, look, children) => outside(text) === null ? span('raw', [text]) : el('a', look, children, { href: outside(text), away: true });

function above(seen, now) {
  const { item, area, askedBy, stands, due, final, doubt, project, end } = seen;
  const time = due ? atOf(due.at, now) : '';
  return [
    p('who', [whose(area), b([project]), ' ', own(asks, item.kind), dotted(sinceOf(item.since, now))]),
    askedBy ? p('who', say(question.askedBy, { title: askedBy })) : null,
    item.shown.was ? p('who', say(question.askedBefore, { number: item.shown.was })) : null,
    stands ? p('who am', [shape('bars'), stands]) : null,
    due ? p(due.past ? 'who am' : 'who', [shape(due.past ? 'wait' : 'way'), say(due.past ? question.wasNeeded : question.needed, { time })], { key: 'due' }) : null,
    final ? p('who', [shape('bad'), span('strong', [question.cannotBeUndone]), final.says ? [' ', final.says] : null], { key: 'final' }) : null,
    doubt && !end ? p('who', [shape('dunno'), doubtWords({ ...doubt, project }, now), ' ', question.waitsUntilClear], { key: 'doubt' }) : null,
  ];
}

/** Right under the heading, so that nobody answers without having seen it. */
function cutOffOf(one, now) {
  if (one === null) return null;
  const { id, consent: isConsent, answer, words, key, project, canTake } = one;
  const said = [isConsent ? '' : answered(answer), words ?? ''].filter(Boolean);
  return div('cut', [note('am', 'wait', [
    b([isConsent ? cutOffWords.consent : cutOffWords.answer]), said.length ? div('raw', said.flatMap((line, at) => at > 0 ? [br(), line] : [line])) : br(),
    span('small', [say(isConsent ? became.consentKeyEnded : became.keyEnded, { key: deviceNamed(key), time: atOf(key.at, now), project }), ' ', isConsent ? cutOffWords.notGiven : cutOffWords.notYours]),
  ], canTake ? [button('take-over', id, [cutOffWords.takeOver], 'sm')] : [])], { key: 'cut off' });
}

function textOf({ text, item, files }, now) {
  const { agree } = item.shown;
  const goes = files.some(({ file }) => file.goes_out === true);
  const part = ({ text: words, at, before, differs }, n) => {
    const inside = [before === null ? null : span('rep', [before]), words === null ? null : prose(words)];
    const look = `p md${differs ? ' new' : ''}${at !== null && text.about === at ? ' on' : ''}`;
    return at !== null && text.canRemark ? press('remark', at, look, inside, { key: `paragraph ${n}` }) : div(look, inside, { key: `paragraph ${n}` });
  };
  return div('sec', [
    label([consent.textThatGoes]),
    p('small', [consent.to, ': ', b([agree.to], text.to === null ? '' : 'differs'), text.to === null ? null : [br(), span('rep', [text.to])], br(), text.place === null ? agree.place : [span('differs', [agree.place]), br(), span('rep', [text.place])]]),
    text.unseen > 0 ? note('am', 'wait', say(consent.unseen, { n: text.unseen, mark: unseenMark() })) : null,
    div('raw', text.paragraphs.map(part), { ends: !goes }),
    text.seenAt !== null ? p('small', [say(consent.compared, { time: atOf(text.seenAt, now) }), text.blank ? [' ', consent.blankDiffers] : null]) : text.canRemark ? p('small', [consent.tapToWrite]) : null,
  ]);
}


/** What is gone stands in the group in which it stood. */
function filesOf(all, missing) {
  const files = all.filter(({ old }) => !old);
  const gone = [...missing.map((file) => ({ file, why: fileWords.gone })), ...all.filter(({ old }) => old).map(({ file }) => ({ file, why: fileWords.old }))];
  const goes = files.filter(({ file }) => file.goes_out === true);
  const [goneOut, goneRest] = [gone.filter(({ file }) => file.goes_out === true), gone.filter(({ file }) => file.goes_out !== true)];
  const out = goes.length + goneOut.length > 0;
  const rest = files.filter(({ file, picture }) => file.goes_out !== true && !picture);
  /** Beside files that go out, a picture that does not go out is a file in the other group. */
  const pics = files.filter(({ file, picture }) => file.goes_out !== true && picture);
  const alone = out ? [...rest, ...pics] : rest;
  return [
    out ? null : pictures(pics),
    out ? div('sec files', [label([fileWords.goesOut], 'am'), div('panel rows', [goes.map(fileRow), goneOut.map(goneRow)])], { ends: goes.length > 0 }) : null,
    alone.length + goneRest.length > 0 ? div('sec files', [label([out ? fileWords.justForYou : question.toLookAt]), div('panel rows', [alone.map(fileRow), goneRest.map(goneRow)])]) : null,
  ];
}
const linkRow = (address) => outside(address) === null
  ? div('row', [icon('out'), div('gr', [b([address])])])
  : el('a', 'row', [icon('out'), div('gr', [b([shownAddress(address)]), el('small', '', [question.outside])]), icon('chevR', 's')], { href: outside(address), away: true });
const linksOf = ({ shown: { links } }) => links.length ? div('sec files', [label([question.links]), div('panel rows', links.map(linkRow))]) : null;

const stepsOf = ({ shown }, ticks) => shown.steps.length ? el('ol', 'steps sec', shown.steps.map(({ text, open, copy }, at) => {
  const done = ticks.includes(at);
  return el('li', done ? 'done' : '', [
    press('tick', at, 'tick', [el('i', '', [done ? icon('check', 's') : String(at + 1)])], { label: `${question.step} ${at + 1}`, pressed: done }),
    div('', [p('', [text]), open ? [div('acts', [leave(open, 'btn sm', [icon('out', 's'), question.open])]), leadsTo(open)] : null, copy ? [div('raw code', [copy]), button('copy', marked(copy), [icon('copy', 's'), common.copy], 'sm')] : null]),
  ], { key: `step ${at}` });
})) : null;

/** What an answer does, and what it did when the person last saw the text. */
const doesOf = (does, did) => did === null ? does : [does ? [span('differs', [does]), br()] : null, did.does ? span('rep', [did.does]) : null];
const besidesOf = ({ does, meanwhile, without }, did) => does || did || meanwhile || without ? div('after', [does || did ? p('', [question.afterThat, ': ', doesOf(does, did)]) : null, meanwhile ? p('', [question.meanwhile, ': ', meanwhile]) : null, without ? p('', [question.without, ': ', without]) : null]) : null;
const copiedOf = (copied) => copied ? div('later', [note('am', 'wait', [question.answerOnceMore])]) : null;
const laterOf = (later, now) => later ? div('later', [note('', 'way', later.person ? say(question.putOffBy, { person: later.person, until: untilOf(later.until, now) }) : say(question.putOff, { until: untilOf(later.until, now) }))]) : null;
const foldOf = (name, title, inside, open) => div(open ? 'fold open' : 'fold', [press('fold', name, '', [title, icon('chevD', 's')], { expanded: open }), div('', [div('', [inside])])], { key: name });
/** Words that went back and forth stand above the answers. */
const spokeOf = (one, now) => one ? div('sec spoke', [
  p('small', say(question.youAt, { time: atOf(one.at, now) })), p('', [[answered(one.answer), one.words].filter(Boolean).join('. ')]),
  one.replies.flatMap(({ at, words }) => [p('small', say(question.projectAt, { project: one.project, time: atOf(at, now) })), div('md', prose(words))]),
], { key: 'spoke' }) : null;
const detailsOf = ({ details }, opened) => details ? foldOf('details', question.details, div('tech md', prose(details)), opened.includes('details')) : null;
/** What stands before the first heading is there at once, and each part under one opens at a touch. */
function contextOf(text, opened) {
  const { before, parts } = partsOf(text);
  return [div('ctx md', prose(before)), parts.length ? div('parts', parts.map((one, at) => foldOf(`part${at}`, one.title, div('md', prose(one.text)), opened.includes(`part${at}`)))) : null];
}

function optionOf({ n, option, letter, gold, was, marked }, item, { mine, alive }) {
  const inside = [
    letter ? el('i', '', [letter]) : null, el('strong', '', [choiceOf(item, option), marked ? el('em', '', [question.enterSends]) : null]), span('', [leadsOf(item, option)]),
    option.preview?.length ? span('pv', option.preview.map(([name, value]) => [el('u', '', [name]), b([value])])) : null,
    option.recommended ? span('why', say(question.advised, { reason: option.recommended })) : null,
  ];
  const look = `opt${gold ? ' first' : ''}${letter ? '' : ' plain'}${was ? ' was' : ''}${marked ? ' mark' : ''}`;
  return mine ? press('pick', n, look, inside, { off: !alive, key: `option ${n}` }) : div(`opt still${letter ? '' : ' plain'}`, inside);
}
const optionsOf = (seen) => seen.options.length ? div(seen.options.length < 3 || seen.options.length === 4 ? 'opts two' : 'opts', seen.options.map((one) => optionOf(one, seen.item, seen)), { key: 'options', scrolls: 'options' }) : null;

const ANSWERED_ON = { phone: closed.onPhone, tablet: closed.onTablet, computer: closed.onLaptop };
/** What the coordinator found, with its day. */
const beforeOf = ({ quotes, at }, now) => {
  const answer = say(closed.quoted, { words: quotes === null ? '' : quotes.replaceAll('\n', ', ') });
  return at !== null && !isToday(at, now) ? say(closed.before, { day: dateOf(at, now), answer }) : say(closed.beforeToday, { answer });
};
function endOf(end, now) {
  const { why, words, toLead, canShowNew, person, device, answer, quotes, reason, at } = end;
  if (why === 'changed' && canShowNew) return div('foot', [note('am', 'wait', [closed.changed]), button('show-new', null, [closed.showNew], 'go wide')]);
  const values = { person, answer: answer ? answer.option ? choiceOf(answer, answer.option) : closed.inWords : '', quotes, time: at ? atOf(at, now) : '' };
  const [look, sign, says] = why === 'by-other' ? ['ok', 'ok', say(closed.byOther, values)]
    : why === 'elsewhere' ? ['ok', 'ok', say(own(ANSWERED_ON, device) ?? closed.onPhone, values)] : why === 'settled' ? ['ok', 'ok', say(closed.settled, values)] : why === 'answered-before' ? ['ok', 'ok', beforeOf(end, now)] : why === 'went-back' ? ['am', 'wait', [closed.wentBack]] : ['', 'way', reason ? say(closed.withdrawnWhy, { reason }) : [closed.withdrawn]];
  return div('foot', [note(look, sign, [says, words ? [' ', closed.wordsStay] : null]), words ? [div('raw', [words]), button('words-on', null, [toLead ? closed.sendWords : closed.copyWords], 'wide')] : null, why === 'answered-before' ? button('anyway', null, [closed.anyway], 'wide') : null, button('close-ended', null, [common.close], why === 'answered-before' ? 'quiet wide' : 'wide')]);
}

const HINTS = {
  'as-letter': ({ pick }) => say(question.goesOutAs, { letter: 'ABCD'[pick - 1] }), 'as-letter-with-words': ({ pick }) => say(question.goesOutWithWords, { letter: 'ABCD'[pick - 1] }),
  'words-hold-up': ({ pick }) => [pick === null ? null : [say(question.goesOutWithWords, { letter: 'ABCD'[pick - 1] }), br()], question.wordsHoldUp],
  'goes-as-written': (_hint, kind) => [kind === 'steps' ? question.goesWithoutDone : question.goesAsWritten], 'decides-nothing': () => [question.aloneDecideNothing],
};
const CHIPS = { hour: question.inAnHour, evening: question.thisEvening, morning: question.tomorrowMorning };
const moreScreens = (n) => say(question.moreScreens, { n });

function signingOf({ read, to, toDiffers, files }, { device, alive, below }) {
  const readOn = read ? null : press('read-on', 'text', 'readon', [common.readOn, span('', below?.screens ? moreScreens(below.screens) : []), icon('chevD', 's')], { key: 'read on' });
  const covers = files.length > 3 ? say(consent.coversMany, { n: files.length }) : files.length ? say(consent.covers, { all: inLine([consent.recipients, consent.way, consent.text, ...files]) }) : say(consent.covers, { all: inLine([consent.recipients, consent.way, consent.text]) });
  const phone = device === 'phone';
  return [
    device === 'computer' ? null : readOn, p('hint over', [say(consent.goesTo, { people: b([to], toDiffers ? 'differs' : '') }), ' ', covers]),
    button('sign', null, [icon(phone ? 'face' : 'finger'), phone ? consent.signFace : consent.signFinger], read ? 'go wide' : 'wide', { off: !alive }), device === 'computer' ? readOn : null,
  ];
}

function outsOf({ foot, id, isRedo, alive }) {
  const { refuse, when, computer } = foot;
  const drop = (look) => refuse ? button('pick', refuse.n, [choiceOf({ kind: 'consent' }, refuse.option)], look, { off: !alive }) : null;
  if (isRedo) return [drop('wide'), div('outs redo', [button('keep', id, [question.leaveAsItWas], 'quiet')])];
  if (when) return [p('hint', [question.whenBack]), div('acts', when.map((name) => press('put-off', name, 'chip', [CHIPS[name]], { off: !alive })))];
  return div('outs', [button('when', id, [question.notNow], 'quiet', { off: !alive }), computer ? button('put-off', 'computer', [question.onComputer], 'quiet', { off: !alive }) : null, drop('quiet')]);
}

const moreAnswers = (below) => below?.answers ? press('read-on', 'answers', 'moretext answers', [say(question.moreAnswers, { n: below.answers }), icon('chevD', 's')], { key: 'more answers' }) : null;
/** While the gold button reads on, nothing else has to. */
const moreText = ({ below, foot }) => foot && below?.screens && !(foot.signing && !foot.signing.read) ? press('read-on', 'text', 'moretext text', [moreScreens(below.screens), icon('chevD', 's')], { key: 'more text' }) : null;
function footOf(seen, now) {
  const { end, waitsFor, nobody, mine, foot, long, options, device, sheet, item, below } = seen;
  if (end) return endOf(end, now);
  if (nobody) return div('foot', [note('am', 'wait', say(consent.forNobody, { project: seen.project }), [button('copy-for-agent', nobody.find, [icon('copy', 's'), common.copyForAgent], 'sm')])]);
  if (!mine) return div('foot', [note('', 'way', say(question.waitsFor, { person: waitsFor }))]);
  if (!foot) return null;
  const advised = options.find(({ gold, letter }) => gold && letter);
  const drawer = !long || !options.length ? null : options.length === 1 && device !== 'computer' ? [optionsOf(seen)] : [
    press('sheet', null, sheet ? 'drawer open' : 'drawer', [sheet ? common.readOn : question.answers, span('', !sheet && advised ? say(question.advisedLetter, { letter: advised.letter }) : []), icon('chevD', 's')], { expanded: sheet }),
    div(sheet ? 'sheet open' : 'sheet', [div('', [optionsOf(seen), device !== 'computer' && sheet ? moreAnswers(below) : null])], { key: 'sheet' }),
  ];
  return div('foot', [
    awayOf(foot.away, now), drawer,
    device !== 'computer' && !sheet ? moreText(seen) : null,
    foot.signing ? signingOf(foot.signing, seen) : null,
    foot.about ? p('hint over', say(consent.about, { title: beginningOf(foot.about.paragraph) })) : null,
    field(foot.field, fieldWords(item.kind === 'consent' ? consent.writeWhat : item.kind === 'steps' ? question.wentWrong : question.writeAnswer)),
    noRoomOf(foot.noRoom),
    foot.hint ? p('hint', HINTS[foot.hint.hint](foot.hint, item.kind)) : null,
    outsOf(seen),
  ]);
}

export function ask(seen, now, device) {
  if (seen.is === 'none') return el('section', 'ask off', [], { key: 'ask' });
  const { item, long, near, mine, end, id, print } = seen;
  /** A question that has ended keeps its places, so that nothing moves under the eyes of whoever reads it. */
  const beside = long && (mine || seen.nobody !== null);
  const inFoot = long && mine && !end;
  const scroll = div('scr', [
    above(seen, now), el('h1', '', [item.shown.text]), cutOffOf(seen.cutOff, now), contextOf(item.shown.context ?? '', seen.opened),
    seen.text ? textOf(seen, now) : null, filesOf(seen.files, seen.text?.gone ?? []), linksOf(item), stepsOf(item, seen.ticks), spokeOf(seen.spoke, now), besidesOf(item.shown, seen.text?.does ?? null), copiedOf(seen.copied), laterOf(seen.later, now), detailsOf(item.shown, seen.opened),
    inFoot || end ? null : div('opts wrap', [optionsOf(seen)], { key: 'answers' }),
  ], { scrolls: 'question' });
  return el('section', 'ask', [headOf(seen.head, device), div(`q${beside ? ' long' : ''}${near ? ' near' : ''}`, [scroll, footOf(seen, now), device === 'computer' && inFoot ? [moreText(seen), moreAnswers(seen.below)] : null], { key: `question ${id} ${print}`, question: id, print })], { key: 'ask' });
}
