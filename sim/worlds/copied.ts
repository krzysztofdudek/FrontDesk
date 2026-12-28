import { studioIn } from '../studio.ts';
import { twoAreas } from './two-areas.ts';

/** The folder of all copies on Studio, on a disk of its own. */
export const ROOT = '/srv/copies/front-desk';
export const [MINUTE, HOUR] = [60_000, 3_600_000];
/** Studio looks once in this time. */
export const LOOKS = 11 * MINUTE;
/** The files of a desk that a copy holds, by the names that both sides give them. */
export const PARTS = ['talk.jsonl', 'answers.jsonl', 'questions.jsonl', 'people.jsonl', 'desk.json'] as const;

/** The desk of two areas on Attic, whose copy Studio keeps. `keeper`: the computer that the settings of the desk name for it, and null when they name none. `folders`: what somebody has made on Studio by hand. */
export async function copiedDesk({ keeper = 'Studio' as string | null, folders = [ROOT] as readonly string[], start = undefined as string | undefined } = {}) {
  const { at, attic, mill } = await twoAreas(keeper === null ? undefined : { copies: [keeper] }, start);
  await at.own.writeSettings(keeper);
  const [attics, whole] = [at.own.disk, { copies: ROOT }];
  const studio = await studioIn(at, { wants: whole, folders });
  const { disk, openCopy, newestCopy, notes } = studio.studio;
  /** Every request of Studio to the desk about a copy, in the order in which they left: `copy`, `copied`, or of what it wants a piece. */
  const calls: string[] = [];
  const [behind, between] = [studio.studio.desk.takes, { does: null as ((what: string) => Promise<boolean | void> | boolean | void) | null }];
  studio.studio.desk.takes = async (heard) => {
    const { do: what, of } = JSON.parse(new TextDecoder().decode(heard.body)) as { do?: string; of?: string };
    const about = what === 'copy' || what === 'copied' ? what : of;
    if (about === undefined) return behind(heard);
    calls.push(about);
    return await between.does?.(about) === false ? null : behind(heard);
  };
  return {
    ...studio, at, attic, mill, disk, attics, calls, openCopy, newestCopy,
    /** The copies that lie on Studio, the oldest first. */
    copies: () => studio.studio.copiesIn(ROOT),
    /** Something happens just before the desk hears of this request, and with `false` it never does. */
    meanwhile(does: typeof between.does) { between.does = does; },
    /** A day later, when Studio has looked once more. */
    async nextDay() { at.clock.set(new Date(Date.parse(at.clock.now()) + 24 * HOUR).toISOString()); await at.pass(LOOKS); },
    /** What came of the last try, as Studio wrote it down. */
    notes,
    /** What the desk has heard of it. */
    told: () => JSON.parse(attics.files.get('desk/copied.json') ?? 'null') as { tried: string; held: boolean; copied: string | null; where: string } | null,
    /** The whole disk of Studio below the folder of the copies. */
    lies: () => [...disk.files.keys()].filter((path) => path.startsWith(`${ROOT}/`)).map((path) => path.slice(ROOT.length + 1)).toSorted(),
    /** Until the clock of Studio, which is that of Attic, shows this moment. */
    until: (moment: string) => at.pass(Date.parse(moment) - Date.parse(at.clock.now())),
    /** An agent of this area asks, and the desk writes that down. */
    asks: (area: 'Home' | 'Halden', question: Parameters<typeof attic.ask>[0]) => (area === 'Home' ? attic : mill).ask(question, { project: area === 'Home' ? 'Rezepte' : 'Intake', thread: null, for: null }),
  };
}
export type CopiedDesk = Awaited<ReturnType<typeof copiedDesk>>;
