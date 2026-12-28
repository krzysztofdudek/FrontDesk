import { common } from '../../words/sentences/common.js';
import { list, odd } from '../../words/sentences/list.js';
import { b, button, div, el, icon, label, note, press, shape, whose } from './parts.js';
import { say } from './say.js';
import { dotted, dueWords } from './talk.js';
import { atOf, sinceOf, untilOf } from './when.js';

function oddLine({ why, project, at, find }, { runs, owner }, now) {
  const values = { project: project ?? common.name, time: atOf(at, now), person: owner };
  const says = why === 'print' ? odd.print : runs ? odd.kindRuns : odd.kind;
  return note('am', 'dunno', say(says, values), runs ? [button('copy-for-agent', find, [icon('copy', 's'), common.copyForAgent], 'sm')] : []);
}

export function rowOf(row, now) {
  const { id, area, title, project, since, later, waitsFor, forNobody, due, stands, quiet } = row;
  const until = later && { person: later.person, until: untilOf(later.until, now) };
  return press('open', id, 'row lrow', [
    shape(quiet ? 'way' : stands ? 'bars' : 'wait'),
    div('gr', [
      b([title]),
      el('small', '', [whose(area), project, dotted(sinceOf(since, now)), until ? [' · ', say(until.person ? list.putOffBy : list.until, until)] : null, waitsFor ? [' · ', say(list.waitsFor, { person: waitsFor })] : forNobody ? [' · ', list.forNobody] : null, due && !due.past ? [' · ', dueWords(due, now)] : null]),
      stands ? el('small', 'am', [stands]) : null, due?.past ? el('small', 'am', dueWords(due, now)) : null,
    ]),
    icon('chevR', 's'),
  ], { key: `row ${id}` });
}

const group = (title, rows, now) => rows.length ? div('', [title ? label([title]) : null, div('panel rows', rows.map((row) => rowOf(row, now)))]) : null;
export const lists = (shown, who, now, title = null) => div('list', [
  shown.odd.length ? div('', shown.odd.map((one) => oddLine(one, who, now))) : null, group(title, shown.waits, now), group(list.putOff, shown.putOff, now), group(list.waitsForOther, shown.others, now),
]);

export function listScreen(shown, who, now) {
  const title = shown.n > 0 ? say(common.waits, { n: shown.n }) : [shown.certain ? common.nothingWaits : common.cannotTellWaits];
  return el('section', 'ask', [
    el('header', 'head', [press('unlist', null, 'back', [icon('chevL'), shown.hasQuestion ? common.question : shown.led ? common.talk : common.answers])]),
    div('scr', [el('h1', '', title), lists(shown, who, now)], { scrolls: 'list', key: 'all' }),
  ], { key: 'ask' });
}
