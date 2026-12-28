import { writePeople } from '../src/people/offers.ts';
import { doorsOf } from '../src/doors/http.ts';
import { keyWindow, publicOf, type Ring } from './things/computer-keys.ts';
import { pairFor, request, type Browser, type OpenHouse } from './house.ts';
import { answerText, canonical, momentOf } from '../src/shared/both/text.js';

/** What somebody hands in who does not use the page. The answers have the shape that an open page of 0.1.8 sends, with nothing signed: the desk looks at no signature. */
export const meIn = (page: Browser) => ({ person: page.person ?? '', key: 'none' });
export const moment = (at: OpenHouse, seconds = 0) => momentOf(Date.parse(at.clock.now()) + seconds * 1000);
export const waiting = (page: Browser, item: string) => { const { now: _, ...question } = page.state.given.waits.find((one: { item: string }) => one.item === item); return question; };
export const unsigned = () => ({ key: 'none', proof: {} });
export const answerTo = (at: OpenHouse, page: Browser, item: string, more = {}) => answerText({ ...meIn(page), desk: 'attic', area: 'Home', item, kind: 'decision', print: waiting(page, item).print, pick: 1, agreed: null, words: null, files: [], at: moment(at), ...more });
export const hand = async (page: Browser, what: object) => (await page.asks('hand-in', what))!.said;
export const answers = async (at: OpenHouse, page: Browser, id: string, text: object, item = '121') => hand(page, { do: 'answer', id, about: null, instead: null, question: waiting(page, item), proof: { text, signed: unsigned() } });
/** Hands something in at a door, as a computer that signs with the key of this name, or as anybody. */
export const knocks = async (at: OpenHouse, door: string, what: unknown, by: string | null, now = at.clock.now()) => (await at.ask(`${at.page}/${door}`, await request(door, what, now, by === null ? undefined : await pairFor(by))))!.status;

type Takes = ReturnType<typeof doorsOf>;
/** One request as it comes over the network, part by part. `read` says how many parts were taken in, and `ends` how it ended: with a status, or `isCut`, its connection taken away. */
export function sends(takes: Takes, { method = 'POST', address, headers = {}, parts = [] }: { method?: string; address: string; headers?: Record<string, string>; parts?: Iterable<Uint8Array | Promise<Uint8Array>> }) {
  const cut = Promise.withResolvers<never>();
  cut.promise.catch(() => {});
  const one = { read: 0, status: null as number | null, isCut: false, body: new Uint8Array(), headers: [] as readonly string[], ends: Promise.resolve() };
  async function* body() { for (const part of parts) { const came = await Promise.race([part, cut.promise]); one.read += 1; yield came; } }
  one.ends = takes(Object.assign(body(), { method, url: address, headers }), {
    destroy() { one.isCut = true; cut.reject(new Error('cut off')); return undefined as never; },
    writeHead(status: number, headers: readonly string[]) { [one.status, one.headers] = [status, headers]; },
    end(said?: Uint8Array) { one.body = new Uint8Array(said ?? []); },
  });
  return one;
}
/** The doors of this house, as the network reaches them. */
export function overTheNetwork(at: OpenHouse, allows?: Parameters<typeof doorsOf>[2], watch?: Parameters<typeof doorsOf>[0]['watch']): Takes {
  const takes = doorsOf({ desk: at.own.desk, page: { at: () => null }, ...watch ? { watch } : {} }, (error) => { at.own.failed.push(error); }, allows);
  /** As a browser at the page of this house writes where it comes from, unless the call says something else. */
  return (asked, out) => takes(Object.assign(asked, { headers: { origin: at.page, ...asked.headers } }), out);
}

/** The page of a version up to 0.1.8, as far as a test needs it: a device that its desk knows, which signs every request, and a finger that signs what is handed in. */
export async function pageOfBefore(at: OpenHouse, person: string, { key, held = at.rings.get(person)!, name = person } = {} as { key?: string; held?: Ring; name?: string }) {
  const its = key ?? at.own.keys.find((one) => one.person === person)!.made.id;
  const pair = await pairFor(`the device of ${name}`);
  const window = keyWindow(held, at.page);
  const file = 'desk/people.jsonl';
  at.disk.files.set(file, `${at.disk.files.get(file)}${writePeople({ kind: 'device', at: at.clock.now(), device: publicOf(pair), key: its, person })}\n`);
  await at.own.start();
  const asks = async (door: string, what: unknown) => {
    const came = (await at.ask(`${at.page}/${door}`, await request(door, what, at.clock.now(), pair)))!;
    return came.status === 200 ? JSON.parse(new TextDecoder().decode(came.bytes)) : { status: came.status };
  };
  const signs = async (text: object) => ({ ...(await window.signWithFinger(canonical(text), { site: at.site, keys: [] })).signed!, session: null });
  return {
    me: { person, key: its },
    asks,
    signs,
    hand: (what: object) => asks('hand-in', what),
    look: async () => (await asks('look', {})).look,
    waiting: async (item: string) => { const { now: _, ...question } = (await asks('look', {})).look.waits.find((one: { item: string }) => one.item === item); return question; },
  };
}
