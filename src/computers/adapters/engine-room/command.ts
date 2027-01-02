import { wallOf } from '../../../shared/both/hours.js';
import { run, type Limits } from '../../../careful/programs.ts';
import { isOption, type Sent } from '../../domain/standing.ts';
import { readRefusal } from '../../forms/refusal.ts';
import { readList, readSet, type Came, type Listed } from '../../forms/settings.ts';
import { readStatus } from '../../forms/status.ts';
import type { Change, Value } from '../../domain/settings.ts';
import type { Acted, Answered, EngineRoom } from '../../ports/engine-room.ts';

/** The command that the settings name, with what always stands before the rest. */
export type Command = { program: string; given: readonly string[] };

/** Engine Room takes an hour of its own clock, which is that of this computer, and means its next one. */
const hourOf = (moment: string, zone: string) => { const { hour, minute } = wallOf(moment, zone); return `${hour}:${String(minute).padStart(2, '0')}`; };
/** A value as the command reads it: `on`, `off`, or digits with at most six after the point. */
const wordOf = (value: Value) => typeof value === 'boolean' ? (value ? 'on' : 'off') : typeof value === 'number' ? value.toFixed(6).replace(/\.?0+$/, '') : value;
/** `--was` stands once for each of several or not at all, and so does `--was-until`, which goes only beside it. No end is typed where a change brings none. */
function setWords(changes: readonly Change[], tries: boolean) {
  const blind = changes.some(({ was }) => was === null), endless = blind || changes.some(({ until }) => until === undefined);
  const name = changes[0]!.name;
  return ['set', ...changes.flatMap(({ id, value }) => [id, wordOf(value)]), ...name === null ? [] : ['--of', name],
    ...changes.flatMap(({ was, until }) => [...blind ? [] : ['--was', wordOf(was!)], ...endless ? [] : ['--was-until', until ?? 'never']]), ...!tries ? [] : ['--try'], '--from', 'page', '--json'];
}
const wordsOf = (act: Sent) => { switch (act.do) {
  case 'full': case 'shared': return [act.do, act.group, '--until', act.day ?? hourOf(act.until, act.zone!)];
  case 'full-end': return ['full', act.group, '--end'];
  case 'shared-end': return ['shared', act.group, '--end'];
  case 'pause': return ['out', act.group];
  case 'resume': return ['in', act.group];
  case 'pause-all': return ['pause'];
  case 'resume-all': return ['go', 'on'];
  case 'rent-on': return ['rent', 'on'];
  case 'rent-off': return ['rent', 'off'];
  case 'first': return ['first', '--project', act.project, '--until', hourOf(act.until, act.zone!)];
  case 'first-end': return ['first', '--project', act.project, '--end'];
  case 'avoid-end': return ['avoid', act.computer, '--project', act.project, '--end'];
} };

/** `starts` is the way to a program of this computer. */
export function engineRoomBy({ program, given }: Command, limits: Limits, starts = run): EngineRoom {
  const textOf = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  async function ask(): Promise<Answered> {
    try {
      const { code, said } = await starts(program, [...given, 'status', '--json'], limits);
      const told = readStatus(textOf(said));
      /** A program that ended badly may still have written how things stood before. */
      return told === null || (code !== 0 && told.kind !== 'refused') ? 'could not ask' : told;
    } catch { return 'could not ask'; }
  }
  /** It takes no `--json` here and answers in words for people, so the way it ends says whether it was done. */
  async function act(one: Sent): Promise<Acted> {
    if (('group' in one && isOption(one.group)) || ('project' in one && isOption(one.project)) || (one.do === 'avoid-end' && isOption(one.computer)) || ('until' in one && !one.zone)) return 'could not ask';
    try {
      const { code, aside = new Uint8Array() } = await starts(program, [...given, ...wordsOf(one)], limits);
      if (code === 0) return 'done';
      const refused = readRefusal(textOf(aside));
      return refused === null ? 'could not ask' : { refused };
    } catch { return 'could not ask'; }
  }
  /** A refusal ends badly and still says what stands there. */
  async function settings(): Promise<Listed | 'could not ask'> {
    try {
      const { code, said } = await starts(program, [...given, 'settings', '--json'], limits);
      const told = readList(textOf(said));
      return told === null || (code !== 0 && told.kind !== 'refused') ? 'could not ask' : told;
    } catch { return 'could not ask'; }
  }
  async function types(changes: readonly Change[], tries: boolean): Promise<Came | 'could not ask'> {
    /** What reads as an option never gets there. */
    if (changes.some((change) => [change.id, change.value, change.was, change.until].some((one) => typeof one === 'string' && isOption(one)))) return 'could not ask';
    try {
      const { code, said } = await starts(program, [...given, ...setWords(changes, tries)], limits);
      const told = readSet(textOf(said));
      return told === null || (code !== 0) !== (told.kind === 'refused') ? 'could not ask' : told;
    } catch { return 'could not ask'; }
  }
  return { ask, act, settings, set: (change, tries) => types([change], tries), tryAll: (changes) => types(changes, true) };
}
