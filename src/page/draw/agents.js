import { agents } from '../../words/sentences/agents.js';
import { common } from '../../words/sentences/common.js';
import { home, said } from '../../words/sentences/home.js';
import { became } from '../../words/sentences/became.js';
import { alarmLine } from './alarms.js';
import { rowOf } from './list.js';
import { tabs } from './tabs.js';
import { fileOf } from '../../shared/both/address.js';
import { question } from '../../words/sentences/question.js';
import { fileRow } from './files.js';
import { b, button, div, el, icon, link, note, p, press, shape, span, strip, whose } from './parts.js';
import { prose } from './prose.js';
import { say } from './say.js';
import { bandOf, entryOf as loggedOf, field, filesOf, footOf as coordinatorFoot, newsLine, noRoomOf, offerOf, pinOf } from './talk.js';
import { atOf, dateOf, sinceOf, stampOf } from './when.js';
import { dayOf } from '../../shared/both/hours.js';

const nameRow = (row, now) => {
  const says = row.silent ? say(agents.silent, { computer: row.silent.on, time: atOf(row.silent.since, now) })
    : row.answered ? say(agents.answeredAt, { time: atOf(row.answered, now) })
    : row.works ? say(agents.worksSince, { time: atOf(row.works, now) })
    : row.isShut ? [agents.closed]
    : row.talked ? say(agents.talked, { time: sinceOf(row.talked, now) }) : [];
  return press('agent', row.value, `row${row.lead ? ' lead' : ''}${row.answered ? ' new' : ''}`, [
    div('gr', [b([whose(row.area ?? null), row.title]), el('small', '', [says, row.twin ? [' · ', say(agents.onComputer, { computer: row.twin })] : null])]), icon('chevR', 's'),
  ], { key: `agent ${row.value}`, ...row.current ? { pressed: true } : {} });
};

export function agentsScreen(seen) {
  const { agentsList: shown, now } = seen;
  return el('section', 'talk', [
    el('header', 'head', [tabs('home'), press('go', 'more', 'tap', [common.more])]),
    bandOf(seen), shown.alarm ? alarmLine(shown.alarm, now) : null, shown.news.map((one) => newsLine(one, now)), shown.pin ? pinOf(shown.pin, now) : null, shown.offer ? offerOf() : null,
    div('scr agents', [
      shown.did.length ? div('did', shown.did.map((one) => loggedOf(one, now)), { key: 'did' }) : null,
      shown.loading ? [div('sk', [], { style: 'height: 52px' }), div('sk', [], { style: 'height: 52px' }), shown.silent.map(({ on, since }) => p('fine', say(agents.silent, { computer: on, time: atOf(since, now) })))] : null,
      shown.groups.map(({ name, rows }) => div('', [shown.alone ? null : p('label', [name ?? agents.noGroup]), div('panel rows', rows.map((row) => nameRow(row, now)))], { key: `group ${name}` })),
    ], { scrolls: 'agents' }),
  ], { key: 'agents' });
}

const wayWords = {
  'on-way': () => ['way', '', [agents.onWay]],
  here: (_entry, way, now, noRoom) => ['way', '', [noRoom ? said.noRoom : said.noNetwork], 'unsay'],
  in: (_entry, way, now) => ['ok', '', say(agents.inThread, { time: atOf(way.since, now) })],
  next: (_entry, way, now) => ['way', '', say(agents.next, { time: atOf(way.since, now) })],
  silent: (_entry, way, now) => ['way', '', say(agents.asleep, { computer: way.on, time: atOf(way.since, now) }), 'take-back-words'],
  asks: (_entry, way) => ['way', '', say(agents.asking, { computer: way.on }), 'take-back-words'],
  'answered-there': (_entry, way, now) => ['wait', 'am', say(agents.choice, { time: atOf(way.since, now) })],
  held: (_entry, way, now) => ['wait', 'am', say(agents.held, { time: atOf(way.since, now), computer: way.on })],
  dropped: () => ['wait', 'am', [agents.dropped], 'send-again'],
  moved: (_entry, _way, _now, _noRoom, shown) => ['wait', 'am', shown.movedTo ? say(agents.moved, { computer: JSON.parse(shown.movedTo)[0] }) : [agents.movedAway], shown.movedTo ? 'agent' : 'copy-words'],
  gone: () => ['wait', 'am', [agents.gone], 'copy-words'],
  unsure: () => ['dunno', 'am', [became.unsureThere]],
  refused: () => ['bad', 'bad', [common.notSent], 'copy-words'],
};
const ACT_WORDS = { unsay: said.takeBack, 'take-back-words': agents.takeBack, 'send-again': agents.again, 'copy-words': agents.copyWords, agent: agents.openThere };

function statusOf(entry, shown, now) {
  const [sign, look, words, offers] = (wayWords[entry.way.state] ?? wayWords.unsure)(entry, entry.way, now, entry.noRoom, shown);
  const act = entry.again ? null : offers;
  return div(`st ${look}`.trim(), [span('w', [shape(sign), span('', words)]), act ? link(act, act === 'agent' ? shown.movedTo : entry.id, [ACT_WORDS[act]]) : null], { key: `status ${entry.id}` });
}
const PICTURE = /^image\/(png|jpeg|gif|webp|avif)$/;
/** A picture shows itself; anything else stands by its name. */
const saidFiles = (files) => files.map((file) => file.sha256 && PICTURE.test(file.type)
  ? press('look', file.sha256, 'shot', [el('img', '', [], { src: fileOf(file), alt: file.name })], { label: `${question.enlarge}: ${file.name}` })
  : filesOf([file]));
const sentRows = (entry) => entry.files?.length ? div('files', [div('panel rows', entry.files.map(fileRow))], { key: `files ${entry.id}` }) : null;
const BY = { typed: agents.typed, spoken: agents.spoken, maya: agents.maya };
const line = (key, words) => p('lt none', words, { key });

function entryOf(entry, shown, now, n) {
  switch (entry.kind) {
    case 'mine': return [div('me', [BY[entry.by] ? span('by', [BY[entry.by]]) : null, entry.text, entry.files?.length ? saidFiles(entry.files) : null], { key: entry.id }), entry.way ? statusOf(entry, shown, now) : null];
    case 'log': return loggedOf(entry.seen, now);
    case 'before': return div('msg md', prose(entry.text), { key: entry.id });
    case 'answer': return [shown.entries[n - 1]?.kind === 'before' ? line(`after ${entry.id}`, say(agents.afterOthers, { time: atOf(entry.at, now) })) : null, div('msg md', prose(entry.text), { key: entry.id }), entry.isCut ? line(`cut ${entry.id}`, [agents.cut]) : null];
    case 'later': return [line(`later ${entry.id}`, say(agents.later, { time: atOf(entry.at, now), words: entry.to })), div('msg md', prose(entry.text), { key: entry.id }), sentRows(entry), entry.isCut ? line(`cut ${entry.id}`, [agents.cut]) : null];
    case 'working': return p('work', say(agents.worksSince, { time: atOf(entry.at, now) }), { key: 'working' });
    case 'nothing': return line(`nothing ${n}`, say(agents.wroteNothing, { time: atOf(entry.at, now) }));
    case 'stopped': return line(`stopped ${n}`, say(agents.stopped, { time: atOf(entry.at, now) }));
    case 'asks': return div('', [div('panel rows', [rowOf(entry.row, now)])], { key: `asks ${entry.row.id}` });
    default: return line(`unknown ${n}`, [home.unknownEntry]);
  }
}
function entriesDrawn(shown, now) {
  let day = null;
  return shown.entries.map((entry, n) => {
    const today = entry.at ? dayOf(entry.at, now.zone) : day;
    const stamp = today === day || entry.at === undefined ? null : p('stamp', [stampOf(entry.at, now)], { key: `day ${today}` });
    day = today;
    return [stamp, entryOf(entry, shown, now, n)];
  });
}

function footOf(foot, now) {
  return div('foot', [
    foot.asOf === null ? null : note('', 'way', say(agents.asOf, { time: atOf(foot.asOf, now) })),
    foot.stopped === null ? null : note('am', 'wait', say(agents.stopped, { time: atOf(foot.stopped, now) })),
    foot.isShut ? note('', 'way', [foot.newer ? agents.tookPlace : foot.archived ? agents.archived : foot.reopens ? agents.opensAgain : agents.closedThread], foot.newer ? [link('agent', foot.newer, [agents.openNewer])] : []) : null,
    foot.toCoordinator ? coordinatorFoot(foot.toCoordinator).children : null,
    foot.field ? [field(foot.field, { hint: agents.toThisAgent, add: common.addFile, send: common.send, remove: common.remove }), noRoomOf(foot.noRoom)] : null,
  ]);
}

export function agentTalk(seen) {
  const { agentTalk: shown, now } = seen;
  const { device } = shown;
  const empty = !shown.loading && shown.entries.length === 0 && shown.state === 'open' && shown.replaced === null;
  return el('section', 'talk', [
    el('header', 'head two', [
      press('unagent', null, 'back', [icon(device === 'computer' ? 'x' : 'chevL')], { label: agents.title }),
      div('gr', [el('h2', '', [whose(shown.area ?? null), shown.title]), el('small', '', [say(agents.onComputer, { computer: shown.on }), shown.isShut ? [' · ', agents.closedToo] : null])]),
    ]),
    bandOf(seen),
    shown.waiting ? strip('waits', 'am', shown.waiting.stands ? 'bars' : 'wait', say(common.waits, { n: shown.waiting.n }), [shown.waiting.title], 'open', shown.waiting.id) : null,
    div('log', [div('in', [
      shown.loading ? [70, 88, 44].map((n) => div(`sk w${n}`)) : null,
      shown.replaced ? line('replaced', say(agents.replaced, { day: dateOf(shown.replaced, now) })) : null,
      shown.replaced && shown.older ? p('lt none', [link('agent', shown.older, [agents.openOlder])], { key: 'older' }) : null,
      empty ? div('empty', [el('h1', '', [agents.noTalkYet]), p('', [agents.whatYouWrite])]) : null,
      shown.nowhere ? p('lt none', [agents.notHere], { key: 'nowhere' }) : null,
      entriesDrawn(shown, now),
    ])], { scrolls: 'log' }),
    shown.foot ? footOf(shown.foot, now) : null,
  ], { key: `agent ${shown.on} ${shown.title}` });
}
