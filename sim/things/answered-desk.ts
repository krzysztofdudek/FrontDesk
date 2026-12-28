import type { Answer, Asked, Call } from '../../src/questions/offers.ts';
import { canonical } from '../../src/shared/both/signed.js';
import { sumOf } from '../../src/shared/domain/sum.ts';
import type { InventedDesk } from './desk-of-questions.ts';

type Takes = InventedDesk['takes'];
type Kept = { -readonly [Name in keyof Answer]: Answer[Name] };
const said = (what: object) => new TextEncoder().encode(JSON.stringify({ form: 1, ...what }));

/**
 * What a desk does once a question is answered, before a real one: the calls that `behind` does not serve yet. It believes whatever a
 * test hands in, also a signature that is none, for a desk that lies is what a computer guards itself against.
 */
export function makeAnsweredDesk(behind: Takes, now: () => string) {
  const answers = new Map<number, Kept[]>();
  const known = new Map<string, { sum: string; reply: object }>();
  const files = new Map<string, Uint8Array>();
  const desk = {
    /** Every call that this one took by itself. */
    heard: [] as Call[],
    /** The answers of these calls get lost on the way, though the desk did its work. */
    loses: new Set<string>(),
    files,
    /** A person answers. The one before gives way. */
    answers(question: Asked, proof: object, more: Partial<Kept> = {}): Kept {
      const item = Number(question.item);
      const before = answers.get(item) ?? [];
      for (const one of before) one.ended ??= { at: now(), why: 'replaced' };
      const one = { mark: `${item}/${before.length + 1}`, person: 'Hanna Wilk', at: now(), question, proof, ended: null, use: null, replies: [], ...more } as Kept;
      answers.set(item, [...before, one]);
      return one;
    },
    takes: (async (heard) => {
      if (heard.address === '/computer/piece') {
        const { sha256, from, bytes } = JSON.parse(new TextDecoder().decode(heard.body)) as { sha256: string; from: number; bytes: number };
        const own = files.get(sha256);
        return own ? { status: 200, bytes: own.slice(from, from + bytes) } : behind(heard);
      }
      if (heard.address !== '/computer') return behind(heard);
      const call = JSON.parse(new TextDecoder().decode(heard.body)) as Call;
      const own = await does(call);
      if (own === null) return behind(heard);
      if (call.do === 'show') {
        const came = await behind(heard);
        const all = answers.get(call.item);
        if (!came || !all) return came;
        const there = JSON.parse(new TextDecoder().decode(came.bytes)) as { ok: boolean; ended: object | null };
        return { status: came.status, bytes: said({ ...there, answers: all, ended: there.ended ?? { at: now(), why: 'answered', says: null, quotes: null, cites: null } }) };
      }
      desk.heard.push(call);
      return desk.loses.has(call.do) ? null : { status: 200, bytes: said(own) };
    }) as Takes,
  };
  const no = (refused: string) => ({ ok: false, refused, at: null, why: null, files: [], holder: null });
  const byMark = (mark: string) => [...answers.values()].flat().find((one) => one.mark === mark);
  async function does(call: Call): Promise<object | null> {
    if (call.do === 'show') return {};
    if (call.do === 'find') return { ok: true, more: false, found: [...answers.values()].flatMap((all) => all.slice(-1)).filter(({ question }) => question.shown.context.includes(call.words) && (call.before === null || Number(question.item) < call.before)).map(({ mark, person, at, question }) => ({ item: Number(question.item), project: question.project, kind: question.kind, short: question.shown.short, text: question.shown.text, since: question.since, asks: null, was: null, answered: { mark, person, at, choice: '30 days', words: null } })) };
    if (!['use', 'done', 'reply', 'say', 'alarm', 'over', 'release'].includes(call.do) || !('id' in call)) return null;
    const [before, sum] = [known.get(call.id), sumOf(JSON.stringify(call))];
    if (before) return before.sum === sum ? before.reply : no('other-call');
    const reply = first(call);
    known.set(call.id, { sum, reply });
    return reply;
  }
  function first(call: Call): object {
    if (call.do === 'alarm') return { ok: true, calls: 'now' };
    if (call.do === 'over') return { ok: true, was: true };
    if (call.do === 'say' || !('mark' in call)) return { ok: true };
    const one = byMark(call.mark);
    if (!one) return no('gone');
    if (call.do === 'reply') one.replies = [...one.replies, { at: now(), words: call.words }];
    if (call.do === 'done') { if (!one.use) return no('no-consent'); one.use = { ...one.use, done: { at: now(), known: call.known, on: 'Studio' } }; }
    if (call.do !== 'use') return { ok: true };
    if (one.use) return no('used');
    if (one.ended || sumOf(canonical(one.proof.text)) !== call.answer) return no('ended');
    one.use = { at: now(), on: 'Studio', what: call.what, late: false, done: null };
    return { ok: true };
  }
  return desk;
}
