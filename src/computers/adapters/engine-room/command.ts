import { wallOf } from '../../../shared/both/hours.js';
import { run, type Limits } from '../../../careful/programs.ts';
import { isOption, type Sent } from '../../domain/standing.ts';
import { readRefusal } from '../../forms/refusal.ts';
import { readStatus } from '../../forms/status.ts';
import type { Acted, Answered, EngineRoom } from '../../ports/engine-room.ts';

/** The command that the settings name, with what always stands before the rest. */
export type Command = { program: string; given: readonly string[] };

/** Engine Room takes an hour of its own clock, which is that of this computer, and means its next one. */
const hourOf = (moment: string, zone: string) => { const { hour, minute } = wallOf(moment, zone); return `${hour}:${String(minute).padStart(2, '0')}`; };
/** Whole cents as the command reads a sum of money: digits, a point and two digits. */
const sumOf = (cents: number) => `${Math.trunc(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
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
  case 'rent-size': return ['rent', 'size', String(act.size)];
  case 'rent-limit': return ['rent', 'limit', sumOf(act.day), sumOf(act.month)];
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
  return { ask, act };
}
