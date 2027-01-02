import { present } from '../../src/computers/domain/present.ts';
import { changedSince, isOtherwise, notOffered, notSent, settledOf, stoodIn, type Change, type Settled } from '../../src/computers/domain/settings.ts';
import { aboutOf, PROGRAM_HOLDS, type Act } from '../../src/computers/domain/standing.ts';
import { readList, readSet } from '../../src/computers/forms/settings.ts';
import { fits } from '../../src/shared/both/settings.js';
import { readStatus } from '../../src/computers/forms/status.ts';
import { listedBy, setBy, triedAllBy } from './engine-settings.ts';
import { happens, makeRoom, type InventedRoom, type Written } from './engine-room.ts';

type Asked = { do?: string; group?: string; until?: string; day?: string; computer?: string; project?: string; changes?: Change[] };
/** What the desk says of the computers, as the page hears it, and what becomes of whatever the page asks for. */
export function makeMachines(written: Written, now: () => string, zone: string) {
  const standingNow = () => {
    const told = readStatus(JSON.stringify({ ...machines.written, at: `${(machines.since ?? now()).slice(0, 19)}Z` }));
    if (told?.kind !== 'standing') throw new Error('the invented Engine Room writes what nobody can read');
    return told.standing;
  };
  const machines = {
    written, zone, said: 'standing', code: null as string | null,
    /** The hour of the last answer, when it was not a moment ago. Then Engine Room is silent. */
    since: null as string | null,
    orders: [] as { do: string; group: string | null; computer?: string; project?: string; until?: string; day?: string; became: string; code: string | null }[],
    /** What becomes of the next thing that somebody asks for. Without a word for it, it happens. */
    becomes: null as { became: string; code?: string } | null,
    /** The Engine Room behind the settings, with what stands on the cards. */
    room: null as unknown as InventedRoom,
    /** Nothing about the settings is answered yet: the page hears nothing until it is let go. */
    slow: false,
    /** Everything that the page asked for. */
    asked: [] as Asked[],
    /** What the page asks for, and what it hears then. Null when nothing is there. */
    take(what: Asked) {
      machines.asked.push(what);
      if (what.do === 'seen') return null;
      if (machines.slow && (what.do === 'settings' || what.do === 'set' || what.do === 'try')) return 'no answer' as const;
      const settled = what.do === 'settings' || what.do === 'set' || what.do === 'try' ? settles(what.do, what.changes ?? []) : null;
      if (what.do && !settled) {
        const group = what.group ?? null;
        const about = aboutOf({ ...what, ...group === null ? {} : { group } } as Act);
        machines.orders = machines.orders.filter(({ group: its, ...one }) => aboutOf({ ...one, ...its === null ? {} : { group: its } } as unknown as Act) !== about);
        const holds = what.do === 'resume' && machines.written.groups.some(({ name, held }) => name === group && held?.some(({ by }) => by === 'program'));
        const becomes = machines.becomes ?? (holds ? { became: 'turned-down', code: PROGRAM_HOLDS } : null);
        if (becomes) machines.orders.push({ do: what.do, group, ...what.computer !== undefined && { computer: what.computer }, ...what.project !== undefined && { project: what.project }, ...what.until !== undefined && { until: what.until }, ...what.day !== undefined && { day: what.day }, code: null, ...becomes });
        else happens(machines.written, what as Act);
      }
      /** A desk of an earlier version says none. */
      const where: { zone?: string } = { zone: machines.zone };
      return { at: now(), ...where, said: machines.said, code: machines.code, standing: machines.said === 'standing' ? present(standingNow()) : null, silent: machines.since !== null, orders: machines.orders, ...settled && { settings: settled } };
    },
  };
  machines.room = makeRoom(written);
  /** As the page writes it, so that the room and the card are one. */
  machines.room.written = written;
  /** What the desk says of the settings: the same steps as its own, over the same invented room. */
  function settles(what: 'settings' | 'set' | 'try', changes: readonly Change[]) {
    const { room } = machines;
    const read = () => { const came = room.noList || room.silent ? null : readList(JSON.stringify(listedBy(room))); return came?.kind === 'listed' ? { comes: 'here' as const, code: null, list: came.list } : { comes: 'failed' as const, code: came?.code ?? null, list: null }; };
    if (what === 'settings') return read();
    const found = (change: Change) => room.settings?.find((one) => one.id === change.id && one.of.kind === change.kind && one.of.name === change.name);
    const isTakable = changes.every((change) => { const one = found(change); return one !== undefined && fits(one, change.value); });
    const oneTried = (came: object | null) => { const told = came && readSet(JSON.stringify(came)); return told?.kind === 'tried' ? told.tried : null; };
    if (what === 'try' && isTakable && changes.length > 1) {
      const listed = read();
      const can = listed.list?.unseenBy !== undefined && changes.every(({ name }) => name === changes[0]!.name);
      return { ...listed, tried: [], together: can ? oneTried(triedAllBy(room, changes)) : null };
    }
    if (what === 'try') return { ...read(), tried: isTakable ? changes.map((change) => { const came = setBy(room, change, true); const tried = came && readSet(JSON.stringify(came)); return tried?.kind === 'tried' ? { id: change.id, kind: change.kind, name: change.name, value: change.value, ...tried.tried } : null; }) : [] };
    if (!isTakable) return { ...read(), report: notOffered(changes), read: true };
    const listed = read();
    const other = changes.find((change) => { const one = listed.list?.settings.find((each) => each.id === change.id && each.of.kind === change.kind && each.of.name === change.name); return one !== undefined && isOtherwise(one, change); });
    if (other) return { ...listed, report: changedSince(changes, other), read: true };
    const report: Settled[] = [];
    for (const change of changes) {
      if (report.some(({ became }) => became !== 'set')) { report.push(notSent(change)); continue; }
      const came = room.deaf ? null : setBy(room, change, false);
      const told = came && readSet(JSON.stringify(came));
      report.push(told?.kind === 'set' ? settledOf(change, 'set') : settledOf(change, { refused: told?.kind === 'refused' ? told.code : null }));
    }
    const after = read();
    return { ...after, read: after.comes === 'here', report: after.list ? stoodIn(report, after.list) : report };
  }
  return machines;
}
export type Machines = ReturnType<typeof makeMachines>;
