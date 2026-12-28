import type { Answer, Entry, Given, Item, Said, Sent, Words } from './given.ts';

const TEN_SECONDS = 10_000;

export type AnsweringDesk = ReturnType<typeof makeAnsweringDesk>;

/** An invented desk, as one person sees it, with the invented projects behind it. It takes what the page hands in, and a test says what becomes of it. */
export function makeAnsweringDesk(given: Given, clock: () => number) {
  /** Questions that were answered, for the case that the answer is taken back. */
  const aside = new Map<string, Item>();
  /** Answers that a later one took the place of, by the name of the later one. */
  const replaced = new Map<string, Answer>();
  const now = () => new Date(clock()).toISOString();
  const entry = (id: string): Entry => {
    const found = given.log.findLast((one) => one.id === id || (one.kind === 'answer' && one.item === id));
    if (!found) throw new Error(`the talk holds no ${id}`);
    return found;
  };
  const answer = (id: string): Answer => { const one = entry(id); if (one.kind !== 'answer') throw new Error(`${id} is no answer`); return one; };
  const drop = (id: string) => { const at = given.log.findIndex((one) => one.id === id); if (at >= 0) given.log.splice(at, 1); };
  const waiting = (row: string): Item => { const one = given.waits.find(({ item }) => item === row); if (!one) throw new Error(`nothing waits as ${row}`); return one; };
  const away = (row: string) => { const at = given.waits.findIndex((one) => one.item === row); const [item] = at < 0 ? [] : given.waits.splice(at, 1); if (item) aside.set(row, item); return item ?? null; };
  const back = (row: string) => { const item = aside.get(row); if (!item) return; aside.delete(row); given.waits.unshift(item); };

  /** Of whom nobody has read an answer yet, by the project: why it lies here. */
  const held = new Map<string, NonNullable<Answer['held']>>();
  const there = (): Said => ({ at: now(), thread: true, lost: false, too_late: false });
  const knowsNot = ({ project }: Answer) => given.unknownKey?.project === null || given.unknownKey?.project === project;
  const byThisOne = () => { const own = given.keys.find(({ here }) => here); return own ? { by: own.id, at: now(), whose: null } : null; };
  const arrive = (one: Answer) => {
    if (one.state !== 'kept') return;
    one.until = null;
    const lies = held.get(one.project);
    if (lies) { Object.assign(one, { state: 'begun', held: lies }); return; }
    one.state = 'arrived'; one.said = there();
    if (given.unknownKey && knowsNot(one)) { one.signed = false; one.not_signed = { why: 'unknown-key', on: given.unknownKey.computers.find(({ has }) => !has)?.name ?? null, since: now(), at: now() }; }
    const { doubt } = given;
    if (doubt) { one.signed = false; one.not_signed = { why: doubt.why, on: doubt.on, since: doubt.since, at: now() }; }
  };

  const desk = {
    given,
    /** Everything that the page handed in, in its order. */
    sent: [] as Sent[],
    waiting, answer, held,
    waits: (...rows: string[]) => { given.waits.splice(0, given.waits.length, ...given.waits.filter(({ item }) => rows.includes(item))); },
    ask: (item: Item) => { given.waits.unshift(item); },
    /** The time has passed for whatever was held here for ten seconds. */
    pass() { for (const one of given.log) if (one.kind === 'answer' && one.state === 'kept' && one.until !== null && Date.parse(one.until) <= clock()) arrive(one); },
    /** What became of an answer in the thread of its agent. */
    says(id: string, said: Partial<Said>, more: Partial<Answer> = {}) { const one = answer(id); Object.assign(one, { state: 'arrived', until: null, code: null }, more); one.said = { ...one.said ?? there(), ...said }; },
    /** Its agent says something beside an answer. */
    replies(id: string, words: string) { const one = answer(id); one.replies.push({ at: now(), words }); back(one.item); },
    /** The answer did not count, or did not get in. */
    refuses(id: string, code: string, said: Partial<Said> | null = null, after: string | null = null) { Object.assign(answer(id), { state: 'refused', code, after, until: null, said: said && { at: now(), ...said } }); },
    /** It was given on another page than the computers know, so it does not count and its question waits again. */
    asksAnew(id: string, doubt: NonNullable<Answer['not_signed']>) { const one = answer(id); Object.assign(one, { state: 'refused', code: 'page-differed', signed: false, not_signed: doubt }); back(one.item); },
    is(id: string, state: string, code: string | null = null) { Object.assign(answer(id), { state, code, until: null }); },
    /** The question no longer waits. */
    ends(row: string, ended: Omit<Given['ended'][number], 'item' | 'at'> & { at?: string }) { const item = away(row); if (item) given.ended.push({ item: item.item, print: item.print, at: now(), ...ended }); },
    changes(row: string, change: (shown: Item['shown']) => void, taken: Item | null = null) { const item = taken ?? waiting(row); change(item.shown); item.print = `${item.print}+`; },
    /** Another device of this person had answered, and its key was removed while the desk still held the answer. Its question waits again. */
    cutOff(row: string, { pick, words = null, at, removed, device }: { pick: number; words?: string | null; at: string; removed: string; device: string }) {
      const item = waiting(row);
      given.log.push({ kind: 'answer', id: `${row} of ${device}`, project: item.project, item: item.item, question: item, pick, words, files: [], about: null, at, state: 'refused', until: null, code: 'key-ended', said: null, held: null, signed: true, not_signed: null, replies: [], before: null, key: { name: null, device, at: removed } });
    },
    delivered(id: string, state: 'got' | 'waits', held: Words['held'] = null) { Object.assign(entry(id) as Words, { state, held, arrived: state === 'got' ? now() : null }); },
    lastWords: (): Words => { const one = given.log.findLast((found): found is Words => found.kind === 'mine'); if (!one) throw new Error('no words were sent'); return one; },
    tells(text: string) { given.log.push({ kind: 'coordinator', id: `told ${given.log.length}`, at: now(), text }); },
    /** The next computer that counts a key no more. */
    confirms(id: string) {
      const key = given.keys.find((one) => one.id === id);
      const [first] = key?.ended?.left.splice(0, 1) ?? [];
      if (!key?.ended || !first) throw new Error(`${id} has not ended`);
      key.ended.confirmed.push(first);
      if (key.ended.left.length) return;
      given.keys.splice(given.keys.indexOf(key), 1);
      given.removed.push({ id, name: key.name, device: key.device, confirmed: key.ended.confirmed });
    },

    /** What the page hands in. */
    take(what: Sent) {
      desk.sent.push({ ...what });
      const { id = '' } = what;
      const { log } = given;
      switch (what.do) {
        case 'answer': {
          /** The same once more, from a page that did not hear whether it arrived. */
          if (log.some((one) => one.id === id)) break;
          const row = what.item as string;
          const pick = what.pick ?? null;
          const old = what.instead ? log.find((one): one is Answer => one.id === what.instead && one.kind === 'answer') ?? null : null;
          const item = old?.question ?? given.waits.find((one) => one.item === row) ?? (given.ended.some((one) => one.item === row && one.why === 'answered-before') ? aside.get(row) : undefined);
          if (!item) throw new Error(`the page answers ${row}, which does not wait`);
          if (old) { drop(old.id); replaced.set(id, old); }
          away(row);
          log.push({ kind: 'answer', id, project: item.project, item: item.item, question: item, pick, words: what.words ?? null, files: what.files ?? [], about: what.about ?? null, at: now(), state: 'kept', until: new Date(clock() + TEN_SECONDS).toISOString(), code: null, said: null, held: null, signed: true, not_signed: null, replies: [], before: old && { pick: old.pick, words: old.words, at: old.at, signed: old.signed }, key: null });
          break;
        }
        case 'take-back': {
          const one = answer(id);
          if (one.state === 'arrived') {
            /** Its agent has it, so it can be taken back only while it orders an act that nobody has begun. */
            if (one.pick === null || one.question.shown.permanent === false || one.said?.begun || one.said?.done) one.said = { ...one.said ?? there(), too_late: true }; else one.state = 'taken-back';
            break;
          }
          const old = replaced.get(id);
          drop(id); drop(id);
          if (old) log.push(old); else back(one.item);
          break;
        }
        case 'put-off': { const item = waiting(what.item as string); item.now.later = { person: null, until: what.until as string }; given.log.push({ kind: 'put-off', id: `${item.item} put off`, at: now(), item: item.item, title: item.shown.text, until: what.until as string }); break; }
        case 'bring-back': { const row = what.item as string; waiting(row).now.later = null; drop(`${row} put off`); break; }
        case 'say': if (!log.some((one) => one.id === id)) log.push({ kind: 'mine', id, at: now(), text: what.text as string, files: what.files ?? [], state: 'on-way', arrived: null }); break;
        case 'opened': { const at = given.news.findIndex((one) => one.id === id); const alarm = given.alarms.find((one) => one.id === id); if (at >= 0) given.news.splice(at, 1); else if (alarm) alarm.opened = now(); else { const one = answer(id); drop(id); back(one.item); } break; }
        case 'end-key': {
          const key = given.keys.find((one) => one.id === id);
          if (!key) break;
          if (key.device === 'counter') { given.keys.splice(given.keys.indexOf(key), 1); break; }
          if (!given.keys.some((one) => one !== key && one.device !== 'counter' && one.ended === null && one.why === null && one.waits !== true)) throw new Error('last-key');
          for (const one of given.keys) if (one.vouched?.by === id) one.vouched.whose = { name: key.name, device: key.device };
          key.ended = { at: now(), left: given.you.runs ? [{ on: 'Attic', project: null }, { on: 'Studio', project: null }] : [{ on: null, project: 'Returns portal' }], confirmed: [] };
          break;
        }
        case 'was-me': { const key = given.keys.find((one) => one.id === id); if (key?.vouched) key.vouched.whose = null; break; }
        case 'let-in': { const key = given.keys.find((one) => one.id === id); if (key) Object.assign(key, { waits: false, keeper: 'Google', since: now(), vouched: byThisOne() }); break; }
        case 'not-mine': given.keys.splice(given.keys.findIndex((one) => one.id === id), 1); break;
        case 'vouch': given.keys.push({ id: what.key as string, name: null, device: 'usb', keeper: null, copies: false, why: null, here: false, since: now(), used: null, vouched: byThisOne(), ended: null }); given.log.splice(0, given.log.length, ...given.log.filter(({ kind }) => kind !== 'second-key')); break;
        case 'no-second-key': given.log.splice(0, given.log.length, ...given.log.filter(({ kind }) => kind !== 'second-key')); break;
        case 'wait-for-device': case 'stop-waiting': case 'enter': break;
        default: throw new Error(`the desk knows no ${what.do}`);
      }
    },
  };
  return desk;
}
