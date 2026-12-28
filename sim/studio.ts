import { comparingText, digitsFrom } from '../src/shared/both/signed.js';
import { sumOf } from '../src/shared/domain/sum.ts';
import { agentsComputer, SET_UP } from './command.ts';
import type { Browser, OpenHouse } from './house.ts';
import type { Question } from './things/computer.ts';

/** A carrier has come once more. */
export const SOON = 7000;
/** The ten seconds of an answer are over, and a carrier has come. */
export const GONE_OUT = 10_000 + SOON;

/**
 * A real computer in an invented house, Studio when nothing else is said: the command and the carrier as they ship, with the desk of that house. `trusts`: somebody has
 * typed the digits of Hanna's key there. `thread`: null for a terminal outside every thread. `title`: that of the thread in which somebody types. `folders`: what somebody has made there by hand. `late`: its clock is so many milliseconds behind that of the desk.
 */
export async function studioIn(at: OpenHouse, { called = 'Studio', area = 'Home', trusts = true, wants = {} as object, thread = undefined as null | undefined, title = undefined as string | undefined, folders = [] as readonly string[], late = 0 } = {}) {
  /** The invented computer of this name rests, for the real one has its key. */
  at.own.computer(called).silent = true;
  const pages = [at.own.page];
  const studio = agentsComputer({ called, folders, desk: { ask: at.own.ask, isOff: () => at.own.silent, clock: late === 0 ? at.clock : { ...at.clock, now: () => new Date(Date.parse(at.clock.now()) - late).toISOString() } }, settings: { ...SET_UP, name: called, area, pages, ...wants }, ...thread === null ? { thread } : {}, ...title === undefined ? {} : { turn: { title } } });
  const carrier = await studio.carries();
  await at.pass(SOON);
  const { made: { id, public: whole } } = at.own.keys[0]!;
  const digits = digitsFrom(sumOf(comparingText({ key: id, sum: sumOf(Buffer.from(whole, 'base64url')), site: at.own.site, pages })));
  const types = async (...words: string[]) => { const { code, says } = await studio.types(...words); return { code, says: says ?? '' }; };
  /** A person reads the digits of their key aloud, and somebody types them. */
  const trust = async () => { const { code, says } = await types('trust', digits, '--person', 'Hanna Wilk'); if (code !== 0) throw new Error(says); };
  if (trusts) await trust();
  return {
    at, studio, carrier, trust, types, digits,
    /** The thread that asks. */
    thread: studio.threads.all[0]!,
    /** An agent there writes the file that `front-desk template` prints, hands it in and gets this number. */
    async asks({ files: _, agree, options, steps, ...shown }: Question): Promise<string> {
      const { text, ...goes } = agree ?? { text: null };
      if (text !== null) studio.lays('mail.txt', text);
      studio.lays('question.json', { ...thread === null ? { project: 'Returns portal' } : {}, ...shown, ...goes, ...text === null ? {} : { agree: 'mail.txt' }, ...options.length ? { options } : {}, ...steps.length ? { steps } : {} });
      const { code, says } = await types('ask', 'question.json');
      const item = /\d+/.exec(says)?.[0];
      if (code !== 0 || item === undefined) throw new Error(says);
      return item;
    },
    /** What the desk says to this computer from now on, changed on the way by somebody who has the desk. */
    lies(change: (door: string, said: any) => void) {
      const behind = studio.desk.takes;
      studio.desk.takes = async (heard) => {
        const came = await behind(heard);
        if (came?.status !== 200) return came;
        const said = JSON.parse(new TextDecoder().decode(came.bytes));
        change((JSON.parse(new TextDecoder().decode(heard.body)) as { do: string }).do, said);
        return { status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) };
      };
    },
  };
}
/** Hanna opens this question on her phone and presses one of its buttons. */
export async function answers(at: OpenHouse, page: Browser, item: string, button: string, words: string | null = null) {
  await at.pass(SOON);
  await page.sight(true);
  await page.go(item);
  page.scrollToEnd();
  if (words !== null) await page.answer(words);
  await page.press(button);
}
