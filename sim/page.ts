import { aboutWords, alarmWords, draw, titleOf } from '../src/page/draw/page.js';
import { begin, next } from '../src/page/state/page.js';
import { seen } from '../src/page/state/seen.js';
import { makeAnsweringDesk } from './things/answering-desk.ts';
import { makeMachines } from './things/answering-machines.ts';
import type { Written } from './things/engine-room.ts';
import type { Given } from './things/given.ts';

/** One thing on the screen, as the page describes it. */
export type Drawn = { tag: string; look: string; children: (Drawn | string)[]; act?: string; value?: string | null; off?: boolean; label?: string; placeholder?: string; field?: string; text?: string; href?: string | null; src?: string | null; ends?: boolean; inert?: boolean; key?: string; [other: string]: unknown };
export type Device = 'phone' | 'tablet' | 'computer';
/** Who looks, on what, and what the desk holds for them. */
export type Setting = { device: Device; zone: string; at: string; given: Given; door?: object | null; homeFirst?: boolean; hadLead?: boolean; /** What Engine Room says of the computers. */ written?: Written | null };

/** Stands inside a line; any other element begins a new one. */
const INLINE = ['b', 'bdi', 'i', 'em', 'u', 'q', 'span'];
/** Whatever lies under something else is left out. */
export function inside(one: Drawn, out: Drawn[] = []): Drawn[] {
  if (one.inert) return out;
  out.push(one);
  for (const child of one.children) if (typeof child !== 'string') inside(child, out);
  return out;
}

/** What a person reads, line by line, with the names that only a screen reader says; with `under`, also what lies under something else. */
export function linesOf(drawn: Drawn, under = false): string[] {
  const lines = [''];
  const read = (one: Drawn | string): void => {
    if (typeof one === 'string') { lines[lines.length - 1] += one; return; }
    if (one.tag === 'icon' || one.tag === 'img' || (one.inert && !under)) return;
    const line = !INLINE.includes(one.tag);
    if (line) lines.push(...[one.placeholder, one.label].filter((said) => said !== undefined), '');
    if (one.text) lines[lines.length - 1] += one.text;
    one.children.forEach(read);
    if (line) lines.push('');
  };
  read(drawn);
  return lines.map((one) => one.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** So much text fits on a screen without scrolling. A picture and a file count like text of their height. */
const FITS = 800;
const heightOf = (one: Drawn): number => one.children.reduce<number>((sum, child) => sum + (typeof child === 'string' ? child.length : heightOf(child)), one.tag === 'img' ? 300 : one.tag === 'iframe' ? 300 : one.look.startsWith('row') ? 80 : 0);
/** A person needs longer than this between two touches. */
const TOUCH_MS = 800;

const saysOf = (one: Drawn): string => [one.label ?? '', ...linesOf({ ...one, tag: 'div', label: undefined, placeholder: undefined })].join(' ').trim();
/** What a person finds on a page, whoever runs it. */
export function reading(drawn: () => Drawn) {
  const all = () => inside(drawn());
  const reads = {
    all,
    lines: (): string[] => linesOf(drawn()),
    everything: (): string[] => linesOf(drawn(), true),
    says: (words: string): boolean => linesOf(drawn()).some((line) => line.includes(words)),
    buttons: (): Drawn[] => all().filter(({ tag }) => tag === 'button' || tag === 'a'),
    /** The one button with these words, or with this act. */
    button(words: string): Drawn {
      const found = reads.buttons().filter((one) => one.act === words || saysOf(one) === words || one.label === words || linesOf({ ...one, tag: 'div', label: undefined }).includes(words));
      if (!found.length) throw new Error(`no button says ${JSON.stringify(words)} among ${JSON.stringify(reads.buttons().map(saysOf))}`);
      return found[0] as Drawn;
    },
    has: (words: string): boolean => { try { reads.button(words); return true; } catch { return false; } },
    /** What a touch on it tells the page. One that rests cannot be touched. */
    touch(words: string | Drawn) { const one = typeof words === 'string' ? reads.button(words) : words; if (one.off === true) throw new Error(`the button ${saysOf(one)} does not work now`); return one.act ? { what: 'press', act: one.act, value: one.value ?? null } : null; },
  };
  return reads;
}

/** The page of one person on one device, with everything behind it invented: the desk, the glass, the finger and the clipboard. Nothing happens here by itself. */
export function openPage({ device, zone, at, given, door = null, homeFirst = false, hadLead = false, written = null }: Setting) {
  let now = Date.parse(at);
  let state = begin({ device, zone, at: now, address: given.address, door, homeFirst, hadLead } as never) as any;
  const desk = makeAnsweringDesk(given, () => now);
  const machines = written && makeMachines(written, () => new Date(now).toISOString());
  /** The way to the computers is slow, or cut. */
  let way: 'open' | 'slow' | 'cut' = 'open';
  const wanted: any[] = [];
  let [copied, atEnd]: [string | null, string | null] = [null, null];

  /** No move changes a state in its place, so the same state looks the same. */
  let [drawnOf, last]: [unknown, Drawn | null] = [null, null];
  const drawn = (): Drawn => { if (drawnOf !== state || !last) [drawnOf, last] = [state, draw(seen(state)) as Drawn]; return last; };
  const all = (): Drawn[] => inside(drawn());
  const hour = () => new Date(now + deskAhead).toISOString();
  /** As it comes over the line. The same words come as the same thing, for no move changes what came. */
  const lines = new Map<object, { line: string; came: object }>();
  const sent = (given: object) => {
    const line = JSON.stringify(given);
    const before = lines.get(given);
    if (before?.line === line) return before.came;
    const came = JSON.parse(line);
    lines.set(given, { line, came });
    return came;
  };
  const give = () => {
    if (!state.network || silent) return;
    event({ what: 'given', given: { ...sent(desk.given), at: hour() } });
  };
  let silent = false;
  let deskAhead = 0;
  let unheard = false;
  let measuring = false;
  /** The height of a question stays as it is until something of that question changes. */
  let measured = { what: '', height: 0 };

  /** What the glass tells: whether the question fits, how much is below, and that its end was seen. */
  function glass() {
    const { open } = state;
    if (measuring || !open?.item || state.list) return;
    measuring = true;
    const what = [open.id, open.item.print, open.end?.why, state.folds.details, device].join('\n');
    if (measured.what !== what) { const scroll = all().find(({ look }) => look === 'scr'); measured = { what, height: scroll ? heightOf(scroll) : 0 }; }
    const { height } = measured;
    const long = height > FITS;
    if (state.fits[open.id] === undefined) event({ what: 'measured', id: open.id, fits: long ? 'long' : 'whole' });
    if (!long && open.item.kind === 'consent') event({ what: 'end', id: open.id, print: open.item.print });
    const screens = long && atEnd !== `${open.id} ${open.item.print}` ? Math.ceil(height / FITS) - 1 || 1 : 0;
    if (state.below.id !== open.id || state.below.screens !== screens) event({ what: 'below', id: open.id, screens, answers: 0 });
    measuring = false;
  }

  const watches = (what: object) => {
    if (way === 'slow') return;
    event(way === 'cut' || !state.network || silent ? { what: 'computers-cut', of: what } : { what: 'computers', of: what, given: machines && desk.given.computers ? JSON.parse(JSON.stringify(machines.take(what))) : null });
  };
  const DOES: Record<string, (want: any) => void> = {
    send: ({ what }) => { const own = desk.given.keys.find(({ here }) => here)?.id; desk.take(what); if (unheard) return; if (what.do === 'end-key' && what.id === own) return event({ what: 'door', door: { kind: 'stranger' } }); give(); },
    about: ({ title, words, before }) => event({ what: 'write', field: 'say', text: aboutWords({ title, words, before }) }),
    'tell-alarm': (want) => event({ what: 'write', field: 'say', text: alarmWords(want, { at: now, zone: state.zone }) }),
    computers: ({ what }) => watches(what),
    copy: ({ text }) => { copied = text; },
    'read-on': ({ what }) => { if (what === 'text') page.scrollToEnd(); },
  };
  function event(one: Record<string, unknown>) {
    const { state: after, wants } = next(state, { at: now, ...one } as never) as any;
    state = after;
    for (const want of wants) { wanted.push(want); DOES[want.want]?.(want); }
    glass();
  }

  const page = {
    ...reading(drawn), desk, machines, wanted, drawn, event, give,
    get state() { return state; },
    get copied() { return copied; },
    title: (): string => titleOf(seen(state)),
    /** Touches it, long after the touch before. */
    press(words: string) { page.after(TOUCH_MS); page.pressNow(words); },
    pressNow(words: string | Drawn) { const touch = page.touch(words); if (touch) event(touch); },
    /** Writes into the field, as somebody who types into it. */
    write(field: string, text: string) { if (!all().some((one) => one.field === field)) throw new Error(`there is no field ${field}`); event({ what: 'write', field, text }); },
    /** The field of the question that stands open. */
    answer(text: string) { page.write(state.open.id, text); },
    key(key: string, more: { field?: string | null; onButton?: boolean; shift?: boolean } = {}) { page.after(TOUCH_MS); event({ what: 'key', key, ...more }); },
    finger(given: boolean = true) { event({ what: 'finger', given }); },
    file(field: string, name: string, bytes = 1000) { event({ what: 'file', field, file: { name, sha256: name, bytes } }); },
    /** The person has read on to the end. */
    scrollToEnd() { if (!state.open?.item) return; atEnd = `${state.open.id} ${state.open.item.print}`; if (state.open.item.kind === 'consent') event({ what: 'end', id: state.open.id, print: state.open.item.print }); event({ what: 'below', id: state.open.id, screens: 0, answers: 0 }); },
    /** Lets time pass, for the page and for the desk. */
    after(ms: number) { now += ms; event({ what: 'tick' }); },
    pass(ms: number) { now += ms; desk.pass(); event({ what: 'tick' }); give(); },
    /** The desk takes a call, and its answer is lost on the way. */
    loses(does: () => void) { unheard = true; does(); unheard = false; const call = desk.sent.at(-1); event({ what: 'cut', id: call?.id }); },
    silence() { silent = true; event({ what: 'silent' }); },
    /** The clock of the desk stands so far before the one of this device. */
    deskIsAhead(ms: number) { deskAhead = ms; },
    /** The way to the computers from now on. */
    wayTo(is: typeof way) { way = is; },
    /** The page asks once more how the computers stand. */
    watches() { watches({}); },
    speaks() { silent = false; give(); },
    network(there: boolean) { event({ what: 'network', there }); if (there) give(); },
  };
  return page;
}
export type Page = ReturnType<typeof openPage>;
