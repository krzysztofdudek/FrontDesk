import { agreesTo, answerText, canonical, momentOf } from '../../src/shared/both/text.js';
import { endText, openingText, vouchText } from './old-texts.ts';
import { textOf } from '../../src/shared/both/bytes.js';
import { sumOf } from '../../src/shared/domain/sum.ts';
import type { Asked } from '../../src/questions/offers.ts';
import { keyWindow, pairFor, publicOf, ring, signedWith } from './computer-keys.ts';

const HERE = { site: 'example.com', page: 'https://desk.example.com:8443' };
type Says = { pick?: number | null; words?: string | null; agreed?: string | null; files?: readonly { name: string; sha256: string; bytes: number; type: string; says: string | null }[]; at: string };

const summed = (sent: string | null) => sent === null ? null : sumOf(sent);
/** A person with one key of their own, who answers past every page: signed as a page would sign it. */
export async function signer(person: string, { site, page } = HERE, name = person) {
  const window = keyWindow(ring(name), page);
  const { made } = await window.makeKey('a key', { site, name: person, keys: [] });
  if (!made) throw new Error('no key was made');
  /** The key as a computer keeps it, before anybody vouched for it. */
  const entry = { id: made.id, public: made.public, site, pages: [page], from: '2026-10-01T08:00:00Z', until: null };
  const finger = async (text: object) => (await window.signWithFinger(canonical(text), { site, keys: [] })).signed!;
  const textFor = ({ desk, area, item, kind, print, shown }: Asked, { pick = null, words = null, agreed, files = [], at }: Says) => answerText({
    desk, area, item, kind, print, pick, words, files, person, key: made.id, at: momentOf(Date.parse(at)),
    agreed: agreed === undefined ? summed(agreesTo({ kind, shown }, pick)) : agreed,
  });
  return {
    person, entry,
    async answers(question: Asked, says: Says) { const text = textFor(question, says); return { text, signed: { ...await finger(text), session: null } }; },
    /** The same with a key that a finger has opened for two hours. */
    async answersInSession(question: Asked, says: Says) {
      const [pair, from] = [await pairFor('a session of an answer'), Date.parse(says.at)];
      const whole = publicOf(pair);
      const opened = { public: whole, from: momentOf(from), until: momentOf(from + 7_200_000) };
      const under = await finger(openingText({ person, key: made.id, session: whole, ...opened }));
      const text = textFor(question, says);
      const signature = textOf(signedWith(pair, new TextEncoder().encode(canonical(text))));
      return { text, signed: { ...under, session: { ...opened, signature } } };
    },
    /** Ends a key of the same person, as the desk tells of it. */
    async ends<Entry extends { id: string }>(other: Entry, at: string) {
      const text = endText({ person, key: other.id, by: made.id, at: momentOf(Date.parse(at)) });
      return { ...other, until: at, ended: { ...text, signed: { ...await finger(text), session: null } } };
    },
    /** Lets another key of the same person in. */
    async vouches(other: typeof entry, at: string) {
      const text = vouchText({ person, key: other.id, sum: sumOf(Buffer.from(other.public, 'base64url')), site: other.site, pages: other.pages, by: made.id, at: momentOf(Date.parse(at)) });
      return { ...other, vouched: { ...text, signed: { ...await finger(text), session: null } } };
    },
  };
}
export type Signer = Awaited<ReturnType<typeof signer>>;
