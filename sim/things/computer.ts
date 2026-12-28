import type { Answer, Call, Letter, Question, SaidThere, CallOf, ReplyTo } from '../../src/questions/offers.ts';
import { sumOf } from '../../src/shared/domain/sum.ts';

export type { Question };
type Asks = (address: string, what: unknown) => Promise<{ status: number; bytes: Uint8Array } | null>;
/** Every reply of the desk to a computer, as its program reads it. Null when nobody heard one. */
export type Told = { ok: boolean; refused?: string; at?: string | null; files?: string[]; item?: number; print?: string } & Record<string, any>;
type Free<Do extends Call['do']> = Omit<Extract<Call, { do: Do }>, 'do' | 'form' | 'id'>;

const bytesOf = (what: string) => new TextEncoder().encode(what);
/** The bytes of an invented file. They are the same for the same name. */
export const contentOf = (name: string) => bytesOf(`This is ${name}, as an agent made it.\n`);
/** The files of a question as they lie on its computer. */
export const withFiles = (question: Question): Question => ({ ...question, files: question.files.map((file) => { const content = contentOf(file.name); return { ...file, sha256: sumOf(content), bytes: content.length }; }) });

type Words = Extract<Letter, { kind: 'words' }>;
/** The thread of a coordinator, as the carrier of its computer sees it. */
export function leadOf(name: string) {
  const lead = {
    /** Nobody can write into it or read it, and everything else on the computer goes on. */
    silent: false,
    working: false,
    letters: [] as Words[],
    /** What a person wrote to it on the page, in the order in which it came. */
    get got() { return lead.letters.map(({ mark, person, proof }) => { const { words, files } = proof.text as { words: string | null; files: { sha256: string; name: string }[] }; return { mark, person, text: words ?? '', files }; }); },
    /** Everything that was said there, and what of it the desk has. */
    said: [] as SaidThere[], known: new Set<string>(),
    saysThere(by: SaidThere['by'], text: string, at: string, files: readonly string[] = []) { lead.said.push({ id: `message of ${name} ${lead.said.length + 1}`, by, at, text, files }); },
  };
  return lead;
}
/** So long whoever finds a letter begun, and nothing of it in the thread, waits before it writes. */
const BEGUN_MS = 2 * 60_000;
type Listed = { entry: { id: string; vouched?: { by: string }; ended?: unknown } };

/** An invented computer whose agents ask the desk. It speaks as the command and the carrier do, and brings what the desk lacks. */
export function makeComputer(name: string, asks: Asks) {
  let calls = 0;
  /** The desk has said that the coordinator works here. */
  let isLed = false;
  const said = async (what: unknown, address = 'computer'): Promise<Told | null> => { const came = await asks(address, what); return came === null ? null : came.status === 200 ? JSON.parse(new TextDecoder().decode(came.bytes)) : { ok: false, status: came.status }; };
  const nextId = (): string => `${name} call number ${calls += 1}`.replaceAll(' ', '-');
  const computer = {
    name,
    /** The next name of a call. Whoever repeats a call gives its name. */
    nextId,
    said,
    call: <Do extends Call['do']>(what: Do, more: Free<Do>, id = nextId()): Promise<Told | null> => said({ do: what, form: 1, ...['list', 'show', 'look', 'find', 'answers', 'status', 'copy', 'copied', 'left', 'round', 'letter', 'talk', 'words', 'threads', 'turns'].includes(what) ? {} : { id }, ...more }),
    bring: (file: string, part = 0, content = contentOf(file)) => said(new Uint8Array([...bytesOf(`${JSON.stringify({ form: 1, sha256: sumOf(content), part })}\n`), ...content]), 'computer/bring'),
    /** The bytes of a piece of a copy of the whole desk, or null when nothing is there. */
    copyPiece: async (one: { of: string; sha256: string | null; from: number; bytes: number }) => { const came = await asks('computer/piece', { form: 1, ...one }); return came?.status === 200 ? came.bytes : null; },
    piece: async (sha256: string, from = 0, bytes = 1000) => { const came = await asks('computer/piece', { form: 1, sha256, from, bytes }); return came?.status === 200 ? new TextDecoder().decode(came.bytes) : null; },
    /** Asks as an agent does: brings the files that the desk names, and asks once more with the same name. */
    async ask(question: Question, more: Partial<Free<'ask'>> = {}): Promise<Told | null> {
      const [id, whole] = [nextId(), { project: 'Returns portal', thread: null, for: null, question: withFiles(question), put_off: null, ...more }];
      const first = await computer.call('ask', whole, id);
      if (first?.refused !== 'no-file') return first;
      for (const { name: file, sha256 } of whole.question.files) if (first.files?.includes(sha256)) await computer.bring(file);
      return computer.call('ask', whole, id);
    },

    /** What its settings let it say of its threads in a round, and what the desk asked of it last. */
    talks: null as CallOf<'round'>['talks'] | null,
    asked: null as ReplyTo<'round'>['talks'] | null,
    /** It sleeps, or nobody reaches it. */
    silent: false,
    /** No thread of its agents is open. */
    noThread: false,
    /** What it says of a letter reaches the desk, and the reply is lost on the way. */
    loses: false,
    /** The keys that its own checker counts, each with the word for why not, or null. */
    counts: new Map<string, string | null>(),
    /** It takes in what the desk says of the keys. */
    learns: true,
    /** What it thinks of the page. */
    doubt: null as { why: string; since: string; until: string | null } | null,
    /** The thread that coordinates the area, on the computer where it works. */
    lead: leadOf(name),
    /** Every letter that was written into a thread here, in its order. */
    got: [] as Letter[],
    /** The answers among them. */
    answers: (project?: string): Answer[] => computer.got.flatMap((one) => one.kind === 'answer' && (project === undefined || one.answer.question.project === project) ? [one.answer] : []),
    /** Comes for its letters once, as the carrier does every few seconds. */
    async round(now: string): Promise<void> {
      if (computer.silent) return;
      const { lead } = computer;
      const works = isLed ? !lead.silent && lead.working : null;
      const came = await computer.call('round', { counts: [...computer.counts].map(([key, why]) => ({ key, why })), doubt: computer.doubt, working: works, ...computer.talks ? { talks: computer.talks } : {} });
      if (!came?.ok) return;
      computer.asked = (came['talks'] ?? null) as ReplyTo<'round'>['talks'] | null;
      if (computer.learns) for (const { entry } of came['keys'] as Listed[]) learn(entry);
      for (const letter of came['letters'] as Letter[]) if (letter.kind !== 'words' || !lead.silent) await carry(letter, now);
      isLed = came['talk'] !== null;
      const more = lead.said.filter(({ id }) => !lead.known.has(id));
      if (!isLed || lead.silent || more.length === 0) return;
      if ((await computer.call('talk', { said: more }))?.ok) for (const { id } of more) lead.known.add(id);
    },
  };
  /** A key counts here once one that counts has vouched for it, and no more once it has ended. */
  function learn({ id, vouched, ended }: Listed['entry']) {
    const known = computer.counts.get(id);
    if (ended) { if (known !== undefined) computer.counts.set(id, 'ended'); } else if (known !== null) computer.counts.set(id, vouched && computer.counts.get(vouched.by) === null ? null : 'unknown-key');
  }
  const doubtOf = (letter: Letter) => letter.kind !== 'answer' ? null : computer.counts.get((letter.answer.proof.signed as { key: string }).key) !== null ? 'unknown-key' : computer.doubt?.why ?? null;
  async function carry(letter: Letter, now: string) {
    const { mark, way, to: { id, title } } = letter;
    const says = async (became: 'begun' | 'ended' | 'no-thread', more = {}) => { const came = await computer.call('letter', { mark, became, by: 'carrier', thread: id === null ? null : { id, title }, doubt: null, ...more }); return computer.loses ? null : came; };
    if (computer.noThread) { if (way.state === 'waits') await says('no-thread', { thread: null }); return; }
    if (![...computer.got, ...computer.lead.letters].some((one) => one.mark === mark)) {
      if (way.state === 'waits' ? !(await says('begun', { doubt: doubtOf(letter) }))?.ok : Date.parse(now) - Date.parse(way.at) < BEGUN_MS) return;
      if (letter.kind === 'words') computer.lead.letters.push(letter); else computer.got.push(letter);
    }
    await says('ended');
  }
  return computer;
}
export type InventedComputer = ReturnType<typeof makeComputer>;
