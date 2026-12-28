import { desk, type Desk, type Settings } from '../src/apps/desk.ts';
import type { Push } from '../src/calls/offers.ts';
import { answering } from '../src/doors/http.ts';
import { DOORS } from '../src/doors/list.ts';
import { join } from '../src/page/start.js';
import { opensWith, readDesk, writePeople, type Person } from '../src/people/offers.ts';
import { textOf } from '../src/shared/both/bytes.js';
import { readingText } from '../src/shared/both/text.js';
import { later } from '../src/shared/domain/moment.ts';
import { sumOf } from '../src/shared/domain/sum.ts';
import { common } from '../src/words/sentences/common.js';
import { news, trouble } from '../src/words/sentences/home.js';
import type { Chance } from '../src/shared/ports/chance.ts';
import type { Clock } from '../src/shared/ports/clock.ts';
import { reading, type Device, type Drawn } from './page.ts';
import { invented as pushTo, makeServices, type Services } from './ports/calls/push.ts';
import { invented as engineRoomOf } from './ports/computers/engine-room.ts';
import { invented as chance } from './ports/shared/chance.ts';
import { invented as clock, type HeldClock } from './ports/shared/clock.ts';
import { invented as fileStore } from './ports/shared/file-store.ts';
import { invented as journal } from './ports/shared/journal.ts';
import { contentOf, leadOf, makeComputer, withFiles, type InventedComputer, type Question } from './things/computer.ts';
import { makeDisk, type Disk } from './things/disk.ts';
import { makeRoom, type InventedRoom, type Written } from './things/engine-room.ts';
import type { Item } from './things/given.ts';
import { printOf, QUESTION, writeQuestions } from '../src/questions/offers.ts';
import { keyWindow, pairFor, publicOf, ring, signedWith, type Ring } from './things/computer-keys.ts';

export { DOORS, keyWindow, pairFor };
export type HouseOf = {
  /** The whole address of the page, and the name to which the keys of a version before belong. */
  page: string; site: string;
  /** The name of the desk. */
  name?: string;
  /** What is kept apart on this desk, one area when nothing is said. */
  apart?: Settings['areas'];
  /** What some of its computers may do beside asking. */
  rights?: Settings['rights'] | undefined;
  /** Which of them may carry out the consents of another area. */
  confirms?: Settings['confirms'];
  people: readonly Person[];
  /** What Engine Room says of the computers. Without it nothing knows them. */
  engineRoom?: Written | null;
  /** The projects, each with the computer on which its agents work, and what they have asked already. */
  projects: readonly { key: string; name: string; computer: string; /** The area of its computer, the first one when nothing is said. */ area?: string; asks: readonly Item[] }[];
};
type Heard = Parameters<ReturnType<typeof answering>>[0];
type Reply = { status: number; bytes: Uint8Array; headers: Record<string, string> };

/** A version up to 0.1.8 knows its doors of the page by other words than the doors of this one. */
function asBefore(one: Desk): Desk {
  const saying = <Says>(who: string, does: (asked: Parameters<Desk['look']>[0]) => Says) => (asked: Parameters<Desk['look']>[0]) => does({ ...asked, who });
  return { ...one, /** It asked who calls by the key of the device, and nothing at the head of a call. */ opens: () => true, look: saying('person', one.look), handIn: saying('person', one.handIn), bring: saying('person', one.bring), piece: saying('person', one.piece), ticket: saying('person', one.ticket), machines: saying('runs-the-page', one.machines) };
}

/** One desk with everything behind it invented: the disk, the projects, the coordinator. The desk and its doors are the real ones. */
const HOME: Settings['areas'] = [{ name: 'Home', first: 141, coordinator: null }];
function makeHouse({ page, site, name = 'attic', apart = HOME, rights, confirms, people, projects: described, engineRoom: written = null }: HouseOf, own: HeldClock, services: Services) {
  const disk = makeDisk();
  /** Where the desk lies that runs at the address of the page. `settles`: it goes by the `desk.json` in its folder, as the shipped one does. */
  let on: { disk: Disk; folder: string; files: string; settles: boolean } = { disk, folder: 'desk', files: 'files', settles: false };
  const engineRoom: InventedRoom | null = written && makeRoom(written);
  const computers: Map<string, InventedComputer> = new Map([...new Set(described.map(({ computer }) => computer))].map((one) => [one, makeComputer(one, async (address, what) => house.ask({ address: `/${address}`, ...await request(address.replace('/', '-'), what, own.now(), await pairFor(`the computer ${one}`)) }))]));
  const projects = Object.fromEntries(described.map(({ key, name: called, computer }) => [key, makeProject(key, called, computers.get(computer)!)])) as Record<string, Project>;
  /** How many questions wait, as the first computer hears it. */
  async function counted() { const [first] = computers.values(); const came = await first?.call('list', { project: null, thread: null, after: null }); return came?.ok ? (came['questions'] as unknown[]).length : 0; }
  /** The thread of the coordinator, on the computer that the settings name for it. */
  const theirs = computers.get(apart[0]?.coordinator?.on ?? '')?.lead ?? leadOf('nobody');
  const coordinator = Object.assign(theirs, {
    /** They answer in a turn in which the person wrote. */
    tells(text: string) { theirs.saysThere('answered', text, own.now()); hurry(); },
    /** The person types this to them in their own thread. */
    typed(text: string, files: readonly string[] = []) { theirs.saysThere('typed', text, own.now(), files); hurry(); },
  });
  /** The carriers come often while an answer is on its way, and otherwise only so often that nobody takes them for silent. */
  let [quickly, coming] = [-Infinity, 0];
  function comes() {
    const mine = coming += 1;
    own.after(own.passed() < quickly ? COMES.quick : COMES.quiet, async () => { if (mine !== coming) return; for (const one of computers.values()) await one.round(own.now()); if (mine === coming) comes(); });
  }
  function hurry() { quickly = own.passed() + COMES.hurried; comes(); }
  const areaOf = (one: string) => described.find(({ computer }) => computer === one)?.area ?? apart[0]?.name ?? '';
  const before = askedBefore(name, areaOf, described);
  if (before.length) disk.files.set('desk/questions.jsonl', before.map((line) => `${line}\n`).join(''));
  for (const { name: file } of described.flatMap(({ asks }) => asks.flatMap(({ shown }) => shown.files))) { const content = contentOf(file); disk.files.set(`files/${sumOf(content)}.0`, new TextDecoder().decode(content)); }
  /** The key by which the devices know who calls. Nobody has its other half. */
  let callKey = CALL_KEY;
  let starts = 0;
  let program = desk;
  let named = false;
  let [running, doors]: [Desk, ReturnType<typeof answering>] = [undefined, undefined] as never;
  const house = {
    page, site, projects, coordinator, counted, engineRoom, hurry,
    /** The computer of this name, whose key the desk knows. */
    computers,
    computer(one: string): InventedComputer { const found = computers.get(one); if (!found) throw new Error(`there is no computer ${one}`); return found; },
    /** From the next start on the desk calls with another key. */
    newCallKey() { callKey = `${CALL_KEY.slice(0, -1)}A`; },
    get disk() { return on.disk; },
    clock: own,
    /** From the next start on the desk at this address is the one in this folder of another computer, with a key of its own for its calls. Without a word it is the first one again, as it was left. */
    standsOn(other?: { disk: Disk; folder: string }) {
      on = other ? { ...other, files: `${other.folder}/files`, settles: true } : { disk, folder: 'desk', files: 'files', settles: false };
      callKey = other ? `${CALL_KEY.slice(0, -1)}A` : CALL_KEY;
    },
    /** Every request that came, by its door, with the device that asked. */
    heard: [] as { door: string; to: string | undefined; asked: Uint8Array; reply: Reply }[],
    get desk() { return running; },
    /** The next request that comes to this door is held until somebody lets it go. */
    holds: new Map<string, { reached: () => void; go: Promise<void> }>(),
    hold(door: string) { const [reached, gate] = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]; house.holds.set(door, { reached: reached.resolve, go: gate.promise }); return { reached: reached.promise, go: gate.resolve }; },
    /** What failed behind the desk in a way that no answer foresees. */
    failed: [] as unknown[],
    /** How it stood with the disk, by what the desk said of it. */
    room: [] as string[],
    /** Why nobody could read the talk, once for each start. */
    noTalk: [] as string[],
    /** The place of each area of which the desk said that its next number is taken, once for each start. */
    taken: [] as number[],
    /** What came of each call to a device, in the words that go into the log. */
    called: [] as string[],
    /** The answers of this door are lost on the way, though the desk does its work. */
    loses: new Set<string>(),
    /** Somebody changes on the way what this door says. */
    changed: new Map<string, (said: any) => void>(),
    /** From the next start on so many bytes of one person's words may wait, as many as the desk allows by itself when nothing stands here. */
    words: undefined as number | undefined,
    /** And so many bytes of their files. */
    ownFiles: undefined as number | undefined,
    /** From the next start on the settings name these people, in place of those of the house. */
    settled: undefined as Settings['people'] | undefined,
    /** The name of the computer on which the desk runs, as far as it knows one. */
    here: 'Attic' as string | null,
    /** The addresses of the devices that find no page, or null where the settings hold no such list. */
    /** Each change of why the page stays shut. */
    shut: [] as (string | null)[],
    noPageFor: [] as readonly string[] | null,
    /** The computer sleeps. */
    silent: false,
    /** From the next start on this program serves the desk, such as that of the version before. */
    /** `takesPeople`: that version takes the person of the page from the settings, as this one does. 0.1.8 reads them from its own files. */
    runs(other = desk, takesPeople = false) { program = other; named = takesPeople; },
    /** Starts the program, also after it was cut. */
    async start() {
      const mine = starts += 1;
      const known = await Promise.all([...computers.keys()].map(async (name) => ({ name, area: areaOf(name), key: (await keyFrom(await pairFor(`the computer ${name}`))).public })));
      const { disk, folder } = on;
      if (disk.isCut()) disk.mend();
      const written = on.settles ? readDesk(disk.files.get(`${folder}/desk.json`) ?? '') : null;
      if (written?.ok === false) throw new Error(`no desk starts there: ${written.field} is ${written.why}`);
      /** What an earlier start had waiting is gone with it. */
      const time: Clock = { ...own, after: (ms, what) => own.after(ms, async () => { if (mine === starts) await disk.orCut(what()); }) };
      running = program({ clock: time, chance: chance(7), people: journal(disk, `${folder}/people.jsonl`), questions: journal(disk, `${folder}/questions.jsonl`), answers: journal(disk, `${folder}/answers.jsonl`), talk: journal(disk, `${folder}/talk.jsonl`), files: fileStore(disk, on.files), calls: fileStore(disk, folder) },
        { calls: { push: pushTo(services), key: callKey, says: { ...common, ...news, ...trouble } }, copies: { says: { ...common, ...trouble }, here: house.here }, engineRoom: engineRoom && engineRoomOf(engineRoom, own.now), noTalk: (why) => { house.noTalk.push(why); }, taken: (area) => { house.taken.push(area); }, pageIs: (why) => { house.shut.push(why); }, room: (is) => { house.room.push(is); }, called: (is) => { house.called.push(is); }, failed: (error) => { house.failed.push(error); } }, { name, areas: apart, computers: known, rights, confirms, site, pages: [page], words: house.words, ownFiles: house.ownFiles, people: house.settled ?? people, noPageFor: house.noPageFor, ...written && opensWith(written.value), ...program === desk || named ? {} : { site, people: undefined } } as unknown as Settings);
      doors = answering({ desk: program === desk || named ? running : asBefore(running), page: { at: () => null } });
      await running.start();
      hurry();
      await own.pass(0);
    },
    async ask(heard: Heard): Promise<Reply | null> {
      const door = heard.address.slice(1);
      const held = house.holds.get(door);
      if (held) { house.holds.delete(door); held.reached(); await held.go; }
      if (house.silent || on.disk.isCut() || starts === 0) return null;
      /** A browser writes where it comes from; a call that says nothing else comes from the page of this house. */
      const came = await on.disk.orCut(doors({ ...heard, headers: { origin: page, ...heard.headers } }));
      if (came === 'cut') return null;
      const change = house.changed.get(door);
      if (change && came.status === 200) { const said = JSON.parse(new TextDecoder().decode(came.body)); change(said); came.body = new TextEncoder().encode(JSON.stringify(said)); }
      const reply = { status: came.status, bytes: came.body, headers: Object.fromEntries(came.headers) };
      if (door === 'hand-in') hurry();
      house.heard.push({ door, to: heard.headers['front-desk-device'], asked: heard.body, reply });
      return house.loses.has(door) ? null : reply;
    },
  };
  /** A key that a person has had for long: every desk and every project counts it. */
  async function lets(person: string, held: Ring, kind: string) {
    const window = keyWindow(held, page);
    const { made } = await window.makeKey('long ago', { site, name: person, keys: [] });
    if (!made) throw new Error('no key was made');
    keys.push({ person, made, kind, copies: held.keeper !== 'none', keeper: held.keeper === 'none' ? null : held.keeper });
    return made.id;
  }
  const keys: { person: string; made: { id: string; public: string }; kind: string; copies: boolean; keeper: string | null }[] = [];
  function writePeopleDown(all = keys) {
    const at = later(SINCE, 0);
    const lines = [...people.map((person) => writePeople({ kind: 'person', at, person })), ...all.map(({ person, made, kind, copies, keeper }) => writePeople({ kind: 'key', at, person, entry: { id: made.id, public: made.public, site, pages: [page], from: SINCE, until: null }, about: { device: kind, name: null, keeper, copies }, waits: false }))];
    disk.files.set('desk/people.jsonl', lines.map((line) => `${line}\n`).join(''));
    for (const { made } of all) for (const one of computers.values()) one.counts.set(made.id, null);
  }
  /** `desk.json` as whoever installed this desk would have written it, with the keys that were there at its first start. The invented desk itself does not read it. */
  async function writeSettings(copies: string | null): Promise<void> {
    const known = await Promise.all([...computers.keys()].map(async (one) => ({ name: one, key: (await keyFrom(await pairFor(`the computer ${one}`))).public, area: areaOf(one) })));
    disk.files.set('desk/desk.json', JSON.stringify({
      form: 1, desk: name, address: page, network: site, port: 4600, areas: apart, ...apart.length > 1 ? { no_page_for: [] } : {}, computers: known, confirms, answers: rights?.answers, alarms: rights?.alarms, ...copies === null ? {} : { copies },
      people: people.map((one) => ({ name: one.name, runs_the_page: one.runsThePage, projects: one.projects, areas: one.areas, keys: keys.filter(({ person }) => person === one.name).map(({ made, kind, copies: goes, keeper }) => ({ id: made.id, public: made.public, from: SINCE, device: kind, keeper, copies: goes })) })),
    }, null, 2));
  }
  return Object.assign(house, { lets, keys, writePeopleDown, writeSettings });
}
/** Since when the people here have their keys. */
const SINCE = '2026-10-01T08:00:00Z';
const COMES = { quick: 2000, quiet: 45_000, hurried: 15_000 };

/** The thread of a project, or that of whoever else asks there. */
const threadOf = (key: string, name: string, asks: string | null) => asks === null ? { id: `thread-${key}`, title: `${name} • Lead` } : { id: `thread-${asks}`, title: asks };
/** An invented project whose agents ask the desk from their computer. */
function makeProject(key: string, name: string, computer: InventedComputer) {
  const called = (came: { ok: boolean; refused?: string; at?: string | null } | null) => { if (!came?.ok) throw new Error(`the desk refused: ${came?.refused ?? 'nobody heard it'} ${came?.at ?? ''}`); };
  const shownOf = async (item: string) => { const came = await computer.call('show', { item: Number(item) }); called(came); return { ...came!['question'] as Item, thread: came!['thread'] as { id: string; title: string } | null }; };
  return {
    key, name, computer,
    /** Its agent asks this now, and gets a number for it. */
    async ask({ shown, asks, for: person }: Item): Promise<string> {
      const came = await computer.ask(shown as Question, { project: name, thread: threadOf(key, name, asks), for: person });
      called(came);
      return `${came!.item}`;
    },
    /** A new wording takes the place of the one before. */
    async changes(item: string, change: (shown: Item['shown']) => void): Promise<void> {
      const { shown, print, thread } = await shownOf(item);
      change(shown);
      called(await computer.call('change', { item: Number(item), print, thread, question: shown as Question }));
    },
    /** Its agent takes the question back, with the words of the person when it was settled in a chat. */
    async ends(item: string, quotes: string | null = null): Promise<void> { called(await computer.call('withdraw', { item: Number(item), thread: (await shownOf(item)).thread, why: 'Nobody needs it any more.', quotes, crossing: null })); },
    /** The answers that lie in its thread. */
    get answers() { return computer.answers(name); },
  };
}
type Project = ReturnType<typeof makeProject>;
/** What was asked before the desk is opened for the first time, as it lies in its journal. */
function askedBefore(desk: string, areaOf: (computer: string) => string, described: HouseOf['projects']) {
  const all = described.flatMap(({ key, name, computer, asks }) => asks.map(({ now: _, print: __, asks: by, ...one }) => ({ computer, thread: threadOf(key, name, by), asked: { ...one, desk, area: areaOf(computer), asks: by, project: name, kind: one.kind as Question['kind'], shown: withFiles(one.shown as Question) } })));
  return all.toSorted((one, other) => Number(one.asked.item) - Number(other.asked.item)).map(({ computer, thread, asked }) => {
    const wrong = QUESTION(asked.shown);
    if (wrong) throw new Error(`no agent could ask ${asked.item}: ${wrong.at} is ${wrong.why}`);
    return writeQuestions({ kind: 'asked', at: asked.since, once: { on: computer, id: `asked-long-ago-${asked.item}`, sum: '' }, question: { ...asked, print: printOf(asked) }, thread, tells: false });
  });
}
const CALL_KEY = textOf(new Uint8Array(65).fill(4));

/** A person needs longer than this between two touches. */
const TOUCH_MS = 800;

/** The key of a computer, or of a browser of a version before. */
export async function keyFrom(pair: CryptoKeyPair) {
  return { public: publicOf(pair), signatureOf: async (said: string) => textOf(signedWith(pair, new TextEncoder().encode(said))) };
}
/** A request as a program would send it that knows this page well and wants more than the page does. */
export async function request(door: string, what: unknown, at: string, pair?: CryptoKeyPair): Promise<Omit<Heard, 'address'>> {
  const body = what instanceof Uint8Array ? what : new TextEncoder().encode(typeof what === 'string' ? what : JSON.stringify(what));
  if (!pair) return { method: 'POST', headers: {}, body };
  const key = await keyFrom(pair);
  return { method: 'POST', headers: { 'front-desk-device': key.public, 'front-desk-at': at, 'front-desk-signature': await key.signatureOf(readingText({ device: key.public, door, body: sumOf(body), at })) }, body };
}

/** A service that wakes phones, as Apple names it for each device. Nothing here ever asks it. */
const SERVICE = ['web', 'push', 'apple', 'com'].join('.');

/** One browser with the real page in it. What it keeps lasts longer than the page. */
function makeBrowser({ person, name, device, zone, held, origin, clock: own, ask, services }: { person: string | null; services: Services; name: string; device: Device; zone: string; held: Ring; origin: string; clock: HeldClock; ask: (address: string, heard: Omit<Heard, 'address'>) => Promise<Reply | null> }) {
  const memory = new Map<string, unknown>();
  let [there, seen, running]: [boolean, boolean, Awaited<ReturnType<typeof join>> | null] = [true, true, null];
  /** The clock of this device is so far ahead. */
  let wrong = 0;
  let here = zone;
  let [drawn, title, tell, onNetwork, onSight]: [Drawn, string, (event: object) => boolean, (there: boolean) => void, () => void] = [{ tag: 'div', look: '', children: [] }, '', () => false, () => {}, () => {}];
  let opening = 0;
  let copied: string | null = null;
  const picked: Blob[][] = [];
  const opened: { name: string; blob: Blob }[] = [];
  const window = keyWindow(held, origin);
  /** What this browser can do about notifications, and what the person says when it asks. `place` is where the services find it. */
  const notices = { can: 'ready', says: 'granted' as 'granted' | 'denied' | 'default', place: null as { endpoint: string; keys: { p256dh: string; auth: string }; key: string } | null, asked: 0, /** The number on the icon, as the last call or the page has set it. */ number: 0, /** What the page has said last of what still stands. */ stands: [] as readonly string[] };
  let [places, touches, address]: [number, (item: string) => void, string | null] = [0, () => {}, null];
  async function givesOut(key: string) {
    const pair = await pairFor(`${name}, place ${places += 1}`);
    notices.place = { key, endpoint: `https://${SERVICE}/${name.replaceAll(' ', '-')}/${places}`, keys: { p256dh: publicOf(pair), auth: textOf(new Uint8Array(16).fill(places)) } };
    return notices.place;
  }
  async function open() {
    const mine = opening += 1;
    const isOpen = () => mine === opening;
    running = await join({
      device, host: new URL(origin).host,
      openScreen: (tells: typeof tell) => { tell = tells; return { show(one: Drawn, name: string) { if (isOpen()) [drawn, title] = [one, name]; }, focus() {}, blur() {}, busy() {}, readOn() { page.scrollToEnd(); }, goTo() {}, give() {} }; },
      network: {
        async ask(address: string, { headers = {}, body = null }: { headers?: Record<string, string>; body?: Uint8Array | null } = {}) {
          if (!there || !isOpen()) return null;
          const foreign = address.startsWith('https:') && !address.startsWith(`${origin}/`);
          const reply = await ask(foreign ? address : `${origin}${address}`, { method: body === null ? 'GET' : 'POST', headers: foreign ? { ...headers, origin } : headers, body: body ?? new Uint8Array() });
          /** A browser keeps what another page said to itself, unless that one lets this page in. */
          return !there || !isOpen() || (foreign && reply?.headers['access-control-allow-origin'] !== origin) ? null : reply;
        },
        isThere: () => there, onNetwork: (tells: typeof onNetwork) => { onNetwork = tells; },
      },
      storage: { async get(name: string) { return memory.get(name); }, async put(name: string, value: unknown) { if (isOpen()) memory.set(name, value); }, async drop(name: string) { memory.delete(name); }, },
      clock: { now: () => Date.parse(own.now()) + wrong, zone: () => here, after: (ms: number, what: () => Promise<void>) => own.after(ms, async () => { if (isOpen()) await what(); }), inSight: () => seen, onSight: (tells: typeof onSight) => { onSight = tells; } },
      files: {
        async sumOf(what: string | Blob | Uint8Array) { return sumOf(what instanceof Blob ? new Uint8Array(await what.arrayBuffer()) : what); },
        pick: () => { const next = picked.shift(); return next ? Promise.resolve(next) : new Promise(() => {}); },
        async copy(text: string) { copied = text; }, addressOf: () => 'blob:here', open: (blob: Blob, name: string) => { opened.push({ blob, name }); },
      },
      notices: {
        standing: () => notices.can,
        async placeOf(key: string) { return notices.can !== 'ready' || !notices.place ? null : notices.place.key === key ? notices.place : givesOut(key); },
        async switchOn(key: string) { notices.asked += 1; if (notices.says === 'denied') notices.can = 'blocked'; return notices.says === 'granted' ? givesOut(key) : null; },
        async switchOff() { notices.place = null; },
        async numbers({ waits, stands }: { waits: number; stands: readonly string[] }) { Object.assign(notices, { number: waits, stands }); },
        openedBy() { const item = address; address = null; return item; },
        onTouched: (tells: typeof touches) => { touches = tells; },
      },
    } as never);
    await page.settled();
  }
  const page = {
    ...reading(() => drawn), window, memory, held, opened, notices,
    /** What came to this browser, as its worker reads it. */
    get calls(): { title: string; text: string; item: string | null; waits: number; over: string[] }[] { return [...services.came].filter(([at]) => at.startsWith(`https://${SERVICE}/${name.replaceAll(' ', '-')}/`)).flatMap(([, all]) => all.map(({ text }) => JSON.parse(text))); },
    /** Somebody touches a notification, with the page open or closed. */
    async touchCall(item: string, isOpen = true) { if (isOpen) { seen = true; touches(item); await page.settled(); } else { address = item; seen = true; await open(); } },
    get state(): any { return running?.state; },
    get title() { return title; },
    get copied() { return copied; },
    settled: async () => { await running?.settled(); },
    event: async (event: object) => { tell(event); await page.settled(); },
    /** Touches it, long after the touch before, and waits until everything that it began has ended. */
    async press(words: string | Drawn) { await own.pass(TOUCH_MS); await page.settled(); await page.pressNow(words); },
    async pressNow(words: string | Drawn) { const touch = page.touch(words); window.isTouched = true; if (touch) await page.event(touch); },
    async write(field: string, text: string) { if (!page.all().some((one) => one.field === field)) throw new Error(`there is no field ${field}`); await page.event({ what: 'write', field, text }); },
    async answer(text: string) { await page.write(page.state.open.id, text); },
    /** Chooses files for this field. */
    async files(field: string, ...all: { name: string; type: string; text: string }[]) {
      picked.push(all.map(({ name, type, text }) => Object.assign(new Blob([text], { type }), { name })));
      await page.event({ what: 'press', act: 'add', value: field });
      for (let n = 0; n < 50; n += 1) await null;
      await page.settled();
    },
    /** The person has read on to the end. */
    scrollToEnd() { const { open: one } = page.state; if (one?.item) { tell({ what: 'end', id: one.id, print: one.item.print }); tell({ what: 'below', id: one.id, screens: 0, answers: 0 }); } },
    /** Goes to a question over the list, as a person does. */
    async go(row: string) {
      if (page.state.open?.id === row && !page.state.list) return;
      const opens = () => page.buttons().find((one) => one.act === 'open' && one.value === row);
      if (!opens()) { if (page.has('open')) await page.press('open'); if (page.state.open?.id === row) return; }
      if (!opens()) await page.press('list');
      const found = opens();
      if (!found) throw new Error(`${row} stands in no list`);
      await page.press(found);
    },
    /** Whose browser a test says this is. The desk never hears it. */
    person,
    /** Hands something to a door past the page. */
    async asks(door: string, what: unknown, { at = own.now(), of = origin }: { at?: string; of?: string } = {}): Promise<{ status: number; said: any } | null> {
      const reply = await ask(`${of}/${door}`, await request(door, what, at));
      if (!reply) return null;
      const text = new TextDecoder().decode(reply.bytes);
      return { status: reply.status, said: reply.headers['content-type'] === 'application/json' ? JSON.parse(text) : text };
    },
    /** Opens a room of the page. */
    async room(name: string) {
      const goes = (to: string) => page.buttons().find((one) => one.act === 'go' && one.value === to);
      if (page.state.place === name) return;
      if (device === 'phone' && page.state.place === 'home' && (page.state.open || page.state.list)) await page.press('close');
      if (!goes(name)) await page.press(goes('more') ?? 'More');
      if (page.state.place !== name) await page.press(goes(name) ?? name);
    },
    async network(is: boolean) { there = is; onNetwork(is); await page.settled(); },
    async sight(is: boolean) { seen = is; if (is) onSight(); await page.settled(); },
    /** Somebody loads the page anew. */
    async reload() { await open(); },
    close() { opening += 1; },
    clockIs(ms: number) { wrong = ms; },
    /** The person travels, and the device takes the hour of that place. */
    travels(to: string) { here = to; },
  };
  return Object.assign(page, { open });
}
export type Browser = ReturnType<typeof makeBrowser>;

/** The real desk and the real page, with an invented house around them. Nothing happens here by itself. */
export async function openHouse(description: HouseOf, { start, zone }: { start: string; zone: string }) {
  const own = clock(start);
  const { page: origin } = description;
  const services = makeServices();
  const home = makeHouse(description, own, services);
  const ask = (address: string, heard: Omit<Heard, 'address'>) => address.startsWith(`${origin}/`) ? home.ask({ ...heard, address: address.slice(origin.length) }) : Promise.resolve(null);
  const rings = new Map<string, Ring>();
  const browsers: Browser[] = [];
  const house = {
    ...home, own: home, services,
    /** Every browser and the desk go on. */
    async pass(ms: number) { await own.pass(ms); await house.settled(); },
    async settled() { for (const one of browsers) await one.settled(); },
    /** A browser of a person with the page open. The page can stand at another address, and ask by another way. */
    async browser(person: string | null, device: Device = 'phone', { keys = rings.get(person ?? '') ?? ring(`browser ${browsers.length + 1}`), at = origin, by = ask }: { keys?: Ring; at?: string; by?: typeof ask } = {}) {
      const browser = makeBrowser({ person, name: `browser ${browsers.length + 1}`, device, zone, held: keys, origin: at, clock: own, ask: by, services });
      browsers.push(browser);
      await browser.open();
      return browser;
    },
    ask, rings,
  };
  for (const { name } of description.people) {
    const held = ring(name);
    rings.set(name, held);
    await home.lets(name, held, 'phone');
  }
  home.writePeopleDown();
  await home.start();
  return house;
}
export type OpenHouse = Awaited<ReturnType<typeof openHouse>>;
