import { run, type Limits } from '../../../careful/programs.ts';
import { isOption, type Act } from '../../domain/standing.ts';
import { readRefusal } from '../../forms/refusal.ts';
import { readStatus } from '../../forms/status.ts';
import type { Acted, Answered, EngineRoom } from '../../ports/engine-room.ts';

/** The command that the settings name, with what always stands before the rest. */
export type Command = { program: string; given: readonly string[] };

const wordsOf = (act: Act) => { switch (act.do) {
  case 'pause': return ['out', act.group];
  case 'resume': return ['in', act.group];
  case 'pause-all': return ['pause'];
  case 'resume-all': return ['go', 'on'];
  case 'rent-on': return ['rent', 'on'];
  case 'rent-off': return ['rent', 'off'];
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
  async function act(one: Act): Promise<Acted> {
    if ('group' in one && isOption(one.group)) return 'could not ask';
    try {
      const { code, aside = new Uint8Array() } = await starts(program, [...given, ...wordsOf(one)], limits);
      if (code === 0) return 'done';
      const refused = readRefusal(textOf(aside));
      return refused === null ? 'could not ask' : { refused };
    } catch { return 'could not ask'; }
  }
  return { ask, act };
}
