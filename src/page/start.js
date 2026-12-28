import { aboutWords, alarmWords, draw, titleOf } from './draw/page.js';
import * as clockHere from './device/clock.js';
import * as filesHere from './device/files.js';
import { openLine } from './device/line.js';
import * as networkHere from './device/network.js';
import * as noticesHere from './device/notices.js';
import { iconOf } from './state/icon.js';
import { deviceHere, hostHere, openScreen, placesHere, standsWhole } from './device/screen.js';
import * as storageHere from './device/storage.js';
import * as keyboard from './state/keyboard.js';
import { isWatched } from './state/computers.js';
import { begin, next } from './state/page.js';
import { joined, partsNamed } from './state/parts.js';
import { isSentPlace } from './state/sent.js';
import { fileIn, seen } from './state/seen.js';
import { WHOLE_MOST } from './state/seen-ask.js';
import { toKeep } from './state/kept.js';
import { printOf, printText } from '../shared/both/text.js';
import { own } from '../shared/both/own.js';

const [LOOKS_MS, TICKS_MS] = [2000, 1000];
/** The desk takes and gives a file in pieces of this size. */
const PIECE = 8_000_000;
/** So long a notification waits for the desk before it opens what this page has. */
const CALLED_MS = 3000;
/** Words of the desk that mean "later": it lacks a file, or it could not write. The same goes there once more. */
const [LACKS, NO_ROOM] = ['no-file', ['no-room', 'no-disk']];
/** The person has no use for the reply to these. */
const UNHEARD = ['opened'];

/** Joins what the page knows, how it looks and what a browser offers. Whatever it needs is handed in, so that it runs without a browser too. */
export async function join({ openScreen: screenWith, network, storage, clock, files, notices, device, places = device, host }) {
  const { sumOf } = files;
  /** Everything that has begun and not ended. A failure is never swallowed here. */
  const underway = new Set();
  function work(does) { underway.add(does); does.finally(() => { underway.delete(does); screen.busy(underway.size > 0); }); screen.busy(true); return does; }

  /** What an earlier version kept of a device, a person and their proofs is neither read nor taken away. */
  const kept = await storage.get('kept') ?? {};
  const home = openLine('', network);
  /** What the desk said last, its sum, and the talk in the parts in which it came. */
  const NOTHING_YET = { sum: null, look: null, parts: new Map() };
  let last = NOTHING_YET;
  let state = begin({ ...kept, device: places, address: host, zone: clock.zone(), at: clock.now(), homeFirst: notices.standing() === 'iphone' });

  function shown() { const now = seen(state); screen.show(draw(now), titleOf(now)); }
  /** A call may have set another number meanwhile, so it is set anew each time that the desk speaks. */
  let numbered = null;
  function numbers({ what }) {
    const icon = iconOf(state);
    const now = icon && JSON.stringify(icon);
    if (now === null || (now === numbered && what !== 'given')) return;
    numbered = now;
    work(notices.numbers(icon));
  }
  /** One event, and everything that follows from it. Says whether anything did. */
  function tell(event) {
    const before = state;
    const { state: after, wants } = next(state, { at: clock.now(), ...event });
    state = after;
    for (const want of wants) WANTS[want.want]?.(want);
    shown();
    numbers(event);
    if (state.agent !== before.agent && state.agent) work(look());
    if (isSentPlace(state) && !isSentPlace(before)) work(look());
    if (['hadAgents', 'drafts', 'saw', 'sending', 'stopping', 'offered', 'stayed'].some((name) => state[name] !== before[name])) work(keep());
    return wants.length > 0 || Object.keys(after).some((name) => name !== 'at' && after[name] !== before[name]);
  }

  /* What this browser keeps. */
  let [writing, waiting] = [Promise.resolve(), null];
  /** Whoever calls this waits until everything of now is kept. */
  const keep = () => { waiting ??= writing = writing.then(() => { waiting = null; return written(); }); return waiting; };
  /** The files that go out with what this device still holds, by their sums. */
  const blobs = new Map();
  const keptFiles = new Set(Object.values(kept.sending ?? []).flatMap((one) => one.files.map(({ sha256 }) => sha256)));
  async function written() {
    const now = toKeep(state);
    const sums = new Set(now.sending.flatMap((one) => one.files.map(({ sha256 }) => sha256)));
    for (const sum of sums) if (!keptFiles.has(sum) && blobs.has(sum)) { await storage.put(`file ${sum}`, blobs.get(sum)); keptFiles.add(sum); }
    /** The proofs that 0.1.8 kept there stay, so that it can go on with what waits, after a way back. */
    await storage.put('kept', { ...now, ...kept.proofs ? { proofs: kept.proofs } : {} });
    for (const sum of keptFiles) if (!sums.has(sum)) { await storage.drop(`file ${sum}`); keptFiles.delete(sum); }
  }

  /* What goes to the desk. */
  /** Whether the desk had room for them. */
  async function brought(all) {
    for (const { sha256 } of all) {
      const blob = blobs.get(sha256) ?? await storage.get(`file ${sha256}`);
      for (let part = 0; blob && part * PIECE < blob.size; part += 1) {
        const [head, piece] = [`${JSON.stringify({ sha256, part })}\n`, blob.slice(part * PIECE, (part + 1) * PIECE)];
        const came = await home.say('bring', new Uint8Array(await new Blob([head, piece]).arrayBuffer()));
        if (NO_ROOM.includes(came?.refused)) return false;
      }
    }
    return true;
  }
  async function handIn({ what }) {
    const { id } = what;
    /** The question goes as it was drawn, but for what only the desk says of it now. */
    const body = what.do === 'answer' ? { ...what, question: { ...what.question, now: undefined } } : what;
    if (!await brought(what.files ?? [])) return tell({ what: 'no-room', id });
    return home.inTurn(async () => {
      const came = await home.say('hand-in', body);
      if (came === null || came.nothing || came.refused === LACKS) return lost(id);
      if (NO_ROOM.includes(came.refused)) return tell({ what: 'no-room', id });
      if (!('done' in came) && !UNHEARD.includes(what.do)) tell({ what: 'refused', id, code: came.refused ?? 'gone' });
      const after = await looks();
      if ('done' in came && what.to) tell({ what: 'taken', id });
      if ('done' in came && what.do === 'take-back') tell({ what: 'took-back', id: what.id });
      return after;
    });
  }
  /** Nobody answered. The page says so of what was on its way, and of the desk. */
  function lost(id) {
    if (id !== undefined) tell({ what: 'cut', id });
    const there = network.isThere();
    if (there !== state.network) tell({ what: 'network', there });
    return there && tell({ what: 'silent' });
  }

  /* Being called. */
  /** The place where this browser is called, as the desk has to have it, and its sum. */
  let place = { key: null, device: null, sum: null };
  let [placed, switching] = [null, false];
  async function hasPlace(key, one) {
    const zone = clock.zone();
    place = { key, zone, device: one, sum: one && await sumOf(`${one.endpoint}\n${zone}`) };
    tell({ what: 'notice', is: notices.standing(), sum: place.sum, service: one ? new URL(one.endpoint).hostname : null });
  }
  const givesPlace = (what) => home.inTurn(async () => { const came = await home.say('hand-in', what); if (came === null) placed = null; return came && 'done' in came ? looks() : undefined; });
  /** A browser may give out a new place by itself, so the desk gets it at every opening when it has another one. One that a service refused stays away until the person switches it on anew. */
  async function keepsPlace(asked) {
    const { key, has, lost } = state.given?.calls ?? {};
    if (!key || switching) return undefined;
    if (place.key !== key || notices.standing() !== state.notice?.is) await hasPlace(key, await notices.placeOf(key));
    const { sum, zone, device: at } = place;
    if (switching || sum === null) return undefined;
    /** The desk says what it has of a place only when the look names it, and by that the page knows what to do. */
    if (sum !== asked) return home.inTurn(looks);
    if ([has, lost, placed].includes(sum)) return undefined;
    placed = sum;
    return givesPlace({ do: 'call-me', device: at, zone });
  }
  async function switches(on, key) {
    switching = true;
    /** By this the desk knows which place to forget, for the browser gives it up first. */
    const before = state.given?.calls?.has ?? place.sum;
    /** The question of the browser comes first. Whatever ran before it would take the touch away. */
    const given = on ? await notices.switchOn(key) : await notices.switchOff();
    await hasPlace(key, given ?? null);
    switching = false;
    if (on && !given) return notices.standing() === 'ready' && tell({ what: 'not-switched', why: 'notConfirmed' });
    placed = place.sum;
    await givesPlace(on ? { do: 'call-me', device: given, zone: place.zone } : { do: 'do-not-call', place: before });
    if (on && state.given?.calls?.has !== place.sum) tell({ what: 'not-switched', why: 'notSent' });
    return undefined;
  }
  /** The name of the notification that was just touched, and the name about which the desk has answered. */
  let [sought, answeredAbout] = [null, null];
  /** The page may have slept, so the desk is asked first. */
  async function touchedAt(item) {
    [sought, answeredAbout] = [item, null];
    /** A look that is under way does not name it, so another follows. */
    await Promise.race([Promise.resolve(looking).then(look), new Promise((resolve) => { clock.after(CALLED_MS, async () => { resolve(); }); })]);
    tell({ what: 'called', item, unheard: answeredAbout !== item });
    sought = null;
  }

  /* What a desk says. */
  /** An answer is for exactly what was drawn, so a question whose print is another one is not shown. */
  async function whole(all) {
    const isWhole = async (one) => { try { return printOf(await sumOf(printText(one))) === one.print; } catch { return false; } };
    const look = all.over && !await isWhole(all.over) ? { ...all, over: null } : all;
    if (!Array.isArray(look.waits)) return look;
    const good = await Promise.all(look.waits.map(isWhole));
    const odd = look.waits.filter((_one, n) => !good[n]).map((one) => ({ why: 'print', project: one?.project ?? null, at: one?.since ?? look.at }));
    return { ...look, waits: look.waits.filter((_one, n) => good[n]), odd: [...look.odd ?? [], ...odd] };
  }
  async function looks() {
    const asked = place.sum;
    /** A question that no longer waits is told by its name alone, so the page names the one that it is after or has open. A notification of a talk names no question. */
    const about = sought ?? (state.called?.startsWith('talk ') ? null : state.called) ?? state.open?.id ?? null;
    /** The talk of before with the coordinator names no thread, and the desk marks what stands there as read. */
    const old = state.place === 'coordinator' ? state.given?.agents?.groups.flatMap(({ rows }) => rows).find((row) => row.old === true) : null;
    const talk = state.place === 'home' || (state.device === 'computer' && isSentPlace(state)) ? state.agent : old ? { on: old.on, thread: '' } : null;
    const came = await home.say('look', { sum: last.sum, parts: partsNamed(last.parts), ...asked === null ? {} : { place: asked }, ...about === null ? {} : { about }, ...talk ? { talk } : {}, ...isSentPlace(state) ? { sent: true } : {} });
    if (came === null || came.nothing || came.door) return lost();
    if (state.network !== true) tell({ what: 'network', there: true });
    if (came.look) {
      const all = joined(came, last.parts);
      /** A desk that leaves out what nobody has here says nothing that can be shown. */
      if (all === null) { const isFirst = last === NOTHING_YET; last = NOTHING_YET; return isFirst ? lost() : looks(); }
      last = { sum: came.sum, look: await whole(all.look), parts: all.parts };
    }
    const given = { ...last.look, at: came.at };
    answeredAbout = about;
    tell({ what: 'given', given, about });
    work(keepsPlace(asked));
    return undefined;
  }
  /** What somebody wants of the computers may take long, so it goes beside everything else. */
  const machines = openLine('', network);
  let watching = null;
  async function watches(what = {}) {
    const came = await machines.inTurn(() => machines.say('computers', what));
    if (came === null) return tell({ what: 'computers-cut', of: what });
    return tell({ what: 'computers', of: what, given: came.nothing ? null : came });
  }
  let looking = null;
  /** Asks the desk what it has. A slow one is not asked twice at once. */
  function look() {
    if (isWatched(state)) watching ??= work(watches().finally(() => { watching = null; }));
    looking ??= work(home.inTurn(looks).finally(() => { looking = null; }));
    return looking;
  }

  /* Files. */
  const parts = new Map();
  /** Bytes that are not those of the question are none. */
  async function piecesOf(file, from, to, goesOn = () => true) {
    const pieces = [];
    for (let at = from; at < to; at += PIECE) {
      const came = goesOn() ? await home.bytes('piece', new TextEncoder().encode(JSON.stringify({ sha256: file.sha256, from: at, bytes: Math.min(PIECE, to - at) }))) : null;
      if (!came?.bytes) return null;
      pieces.push(came.bytes);
    }
    return new Blob(pieces);
  }
  async function wholeOf(file) {
    const blob = parts.has(file.sha256) ? new Blob(parts.get(file.sha256)) : await piecesOf(file, 0, file.bytes);
    return blob && await sumOf(blob) === file.sha256 ? blob : null;
  }
  async function shows(address, kind) {
    const file = fileIn(state, address.split('/').at(-1));
    if (!file) return;
    if (kind === 'iframe') { const came = await home.say('ticket', { sha256: file.sha256 }); if (came?.done) screen.give(address, `/clicked/${came.done.ticket}`); return; }
    const blob = await wholeOf(file);
    if (blob) screen.give(address, files.addressOf(blob, file.type));
  }
  async function part({ file: sum, part: n }) {
    const file = fileIn(state, sum);
    const goesOn = () => own(state.fetched, sum)?.is === 'coming';
    const blob = file && await piecesOf(file, n * WHOLE_MOST, Math.min(file.bytes, (n + 1) * WHOLE_MOST), goesOn);
    if (blob) parts.set(sum, [...(parts.get(sum) ?? []).slice(0, n), blob]);
    tell({ what: 'part', file: sum, part: n, parts: Math.ceil((file?.bytes ?? 0) / WHOLE_MOST), there: blob !== null });
  }

  const WANTS = {
    send: (want) => work(handIn(want)),
    file: ({ field }) => files.pick().then((all) => work(Promise.all(all.map(async (blob) => {
      const sha256 = await sumOf(blob);
      blobs.set(sha256, blob);
      tell({ what: 'file', field, file: { name: blob.name, sha256, bytes: blob.size, type: blob.type, says: null } });
    })))),
    part: (want) => work(part(want)),
    open: ({ file: sum }) => work((async () => { const file = fileIn(state, sum); const blob = file && await wholeOf(file); if (blob) files.open(blob, file.name); else tell({ what: 'refused' }); })()),
    notice: ({ on }) => { if (!switching) work(switches(on, state.given.calls.key)); },
    about: ({ title, words, before }) => tell({ what: 'write', field: 'say', text: aboutWords({ title, words, before }) }),
    'tell-alarm': (want) => tell({ what: 'write', field: 'say', text: alarmWords(want, { at: clock.now(), zone: clock.zone() }) }),
    computers: ({ what }) => work(watches(what)),
    copy: ({ text }) => work(files.copy(text)),
    focus: ({ field }) => screen.focus(field), blur: () => screen.blur(), 'read-on': ({ what }) => screen.readOn(what), show: ({ id }) => screen.goTo(id),
  };

  const rounds = (ms, does) => clock.after(ms, async () => { if (clock.inSight()) await does(); rounds(ms, does); });
  const screen = screenWith(tell, (address, kind) => work(shows(address, kind)), keyboard);
  shown();
  clock.onSight(() => { tell({ what: 'woke' }); look(); });
  network.onNetwork((there) => { tell({ what: 'network', there }); if (there) look(); });
  rounds(TICKS_MS, () => tell({ what: 'tick' }));
  rounds(LOOKS_MS, look);
  notices.onTouched((item) => { work(touchedAt(item)); });
  const item = notices.openedBy();
  if (item !== null) tell({ what: 'called', item });
  look();
  return {
    tell,
    get state() { return state; },
    /** Resolves when nothing that has begun is still going on. */
    async settled() { while (underway.size) await Promise.allSettled(underway); },
  };
}

/** The page starts by itself only in a browser, and only when its style came to its end. */
if (standsWhole()) join({ openScreen, network: networkHere, storage: storageHere, clock: clockHere, files: filesHere, notices: noticesHere, device: deviceHere(), places: placesHere(), host: hostHere() });
