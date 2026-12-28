import { CALL, REPLIES, type Call, type Letter } from '../../src/questions/offers.ts';

type Ordered = { list: 'no' | 'open' | 'all'; read: { thread: string; turns: number; after: string | null }[]; next_ms: number };

/** A desk that hands out words for threads, asks for what a test names, and takes down what it hears. */
export function makeDeskOfTalks() {
  const desk = {
    now: () => '2031-03-10T09:00:00.000Z',
    calls: [] as Call[],
    ordered: { list: 'no', read: [], next_ms: 1000 } as Ordered,
    waiting: [] as Extract<Letter, { kind: 'words' }>[],
    /** So many calls from now the reply is lost on the way, though the desk has heard the call. */
    loses: 0,
    heard: <Do extends Call['do']>(what: Do) => desk.calls.filter((call): call is Extract<Call, { do: Do }> => call.do === what),
    words(mark: string, text: string, to: { id: string; title: string }): Extract<Letter, { kind: 'words' }> {
      const at = desk.now();
      return {
        kind: 'words', mark, at, way: { state: 'waits', at, on: null, by: null, thread: null }, to, person: 'Hanna Wilk',
        proof: { text: { form: 'front-desk says 1', desk: 'attic', area: 'Home', item: 'say', kind: 'say', print: `1:${'a'.repeat(64)}`, pick: null, agreed: null, words: text, files: [], person: 'Hanna Wilk', key: 'key', at: '2031-03-10T09:00:00Z' }, signed: {} },
      };
    },
    async takes({ body }: { body: Uint8Array }): Promise<{ status: number; bytes: Uint8Array } | null> {
      const call = JSON.parse(new TextDecoder().decode(body)) as Call;
      const wrong = CALL(call);
      if (wrong) throw new Error(`the desk cannot read ${call.do}: ${wrong.at}`);
      desk.calls.push(call);
      let more: object = {};
      if (call.do === 'round') more = { at: desk.now(), letters: desk.waiting, keys: [], talk: null, ...call.talks ? { talks: desk.ordered } : {} };
      if (call.do === 'letter' || call.do === 'release') {
        const one = desk.waiting.find(({ mark }) => mark === call.mark);
        if (one && call.do === 'release') one.way = { ...one.way, state: 'waits', by: null };
        if (one && call.do === 'letter' && call.became === 'begun') one.way = { state: 'begun', at: desk.now(), on: 'Studio', by: call.by, thread: call.thread };
        if (one && call.do === 'letter' && call.became === 'moved') one.way = { ...one.way, thread: call.thread };
        if (call.do === 'letter' && call.became === 'ended') desk.waiting = desk.waiting.filter((other) => other !== one);
      }
      const reply = { form: 1, ok: true, ...more };
      if (call.do === 'round' && REPLIES.round(reply)) throw new Error('the desk would say what no computer can read');
      if (desk.loses > 0 && --desk.loses === 0) return null;
      return { status: 200, bytes: new TextEncoder().encode(JSON.stringify(reply)) };
    },
  };
  return desk;
}
