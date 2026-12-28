import { aboutWords, alarmWords, draw, titleOf } from './draw/page.js';
import * as clockHere from './device/clock.js';
import * as filesHere from './device/files.js';
import { openLine } from './device/line.js';
import * as networkHere from './device/network.js';
import * as noticesHere from './device/notices.js';
import { iconOf } from './state/icon.js';
import { makeKey, canMake, signWithFinger } from './device/passkey.js';
import { deviceHere, hostHere, openScreen, placesHere, standsWhole } from './device/screen.js';
import { keyFrom, makePair } from './device/session.js';
import * as storageHere from './device/storage.js';
import { answerOf } from './state/answering.js';
import * as keyboard from './state/keyboard.js';
import { isWatched } from './state/computers.js';
import { mayBring, waitsForNew } from './state/first-key.js';
import { begin, next } from './state/page.js';
import { joined, partsNamed } from './state/parts.js';
import { fileIn, seen } from './state/seen.js';
import { WHOLE_MOST } from './state/seen-ask.js';
import { keepsNothing, OPENS_SESSION, SESSION_MS } from './state/step.js';
import { toKeep } from './state/kept.js';
import { isMoment } from './state/shape.js';
import { bytesOf } from '../shared/both/bytes.js';
import { agreesTo, answerText, canonical, comparingText, deskText, digitsFrom, endText, joiningText, momentOf, openingText, printOf, printText, vouchText } from '../shared/both/signed.js';
import { own } from '../shared/both/own.js';

const [LOOKS_MS, TICKS_MS, SECOND] = [2000, 1000, 1000];
/** So many seconds an hour here may lie ahead of the desk before the desk refuses what bears it. */
const LEADS_MOST = 60;
/** The desk takes and gives a file in pieces of this size. */
const PIECE = 8_000_000;
/** So long a new device goes on waiting for its digits to be typed. */
const JOINS_MS = 10 * 60_000;
/** So long a notification waits for the desk before it opens what this page has. */
const CALLED_MS = 3000;
/** Words of the desk that mean "later": it lacks a file, or it could not write. The same goes there once more. */
const [LACKS, NO_ROOM] = ['no-file', ['no-room', 'no-disk']];
/** The person has no use for the reply to these. */
const UNHEARD = ['compare', 'opened'];

/** Joins what the page knows, how it looks and what a browser offers. Whatever it needs is handed in, so that it runs without a browser too. */
export async function join({ openScreen: screenWith, network, storage, clock, files, keys, pairs, notices, device, places = device, host }) {
  const { sumOf } = files;
  /** Everything that has begun and not ended. A failure is never swallowed here. */
  const underway = new Set();
  function work(does) { underway.add(does); does.finally(() => { underway.delete(does); screen.busy(underway.size > 0); }); screen.busy(true); return does; }

  async function deviceKey() {
    const kept = await storage.get('device');
    if (kept) return pairs.keyFrom(kept);
    const pair = await pairs.makePair();
    await storage.put('device', pair);
    return pairs.keyFrom(pair);
  }
  const [ownKey, kept = {}, known = null] = await Promise.all([deviceKey(), storage.get('kept'), storage.get('me')]);
  /** Who uses this browser, with which key. `digits` stand here until somebody has let that key in. */
  let me = known;
  const reaches = { ask: network.ask, device: ownKey, now: clock.now, sum: sumOf };
  const home = openLine('', reaches);
  /** What the desk said last, its sum, and the talk in the parts in which it came. */
  const NOTHING_YET = { sum: null, look: null, parts: new Map() };
  let last = NOTHING_YET;
  const waits = () => me?.digits && clock.now() < me.until;
  const doorAtFirst = () => me === null ? { kind: 'stranger' } : !me.digits ? null : waits() ? { kind: 'device', digits: me.digits } : { kind: 'stranger' };
  let state = begin({ ...kept, device: places, host, address: host, zone: clock.zone(), at: clock.now(), door: doorAtFirst(), homeFirst: notices.standing() === 'iphone' });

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
    for (const one of state.sending) if (!proofs.has(one.id)) proofs.set(one.id, work(proved(textFor(one)).then(async (proof) => { if (proof) ready.set(one.id, proof); await keep(); return proof; })));
    for (const want of wants) WANTS[want.want]?.(want);
    shown();
    numbers(event);
    if (['drafts', 'saw', 'sending', 'stopping', 'offered'].some((name) => state[name] !== before[name])) work(keep());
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
    await storage.put('kept', { ...now, proofs: Object.fromEntries(now.sending.flatMap(({ id }) => ready.has(id) ? [[id, ready.get(id)]] : [])) });
    for (const sum of keptFiles) if (!sums.has(sum)) { await storage.drop(`file ${sum}`); keptFiles.delete(sum); }
  }

  /** The key of this device was removed, so nothing that somebody wrote on it stays. That it was once known here stays, or it could not hear why nothing opens. */
  async function forgetsAll() {
    [session, signed, made] = [null, null, null];
    for (const all of [ready, proofs, blobs, parts]) all.clear();
    await setMe({ gone: true });
  }

  /* What a person signs. */
  const ready = new Map(Object.entries(kept.proofs ?? {}));
  const proofs = new Map([...ready].map(([id, proof]) => [id, Promise.resolve(proof)]));
  /** The key of this tab that the next finger opens. It lies here before anybody touches anything. */
  let [spare, session, signed, second] = [await pairs.makePair().then(pairs.keyFrom), null, null, 0];
  /** No two texts have the same second, for by it the desk knows an answer again. A last second far ahead of the desk came from a clock that was wrong, and holds nothing up. */
  function moment() {
    const hour = Math.floor(home.hour() / SECOND);
    second = second - hour > LEADS_MOST ? hour : Math.max(hour, second + 1);
    return momentOf(second * SECOND);
  }
  /** The finger is asked anew for the next answer. */
  function endsSession() { session = null; tell({ what: 'session-ended' }); }
  /** One that begins ahead of the desk was opened by a clock that was wrong, and the desk would refuse whatever it signs. */
  const looksAtSession = () => { if (session !== null && Date.parse(session.from) - home.hour() > LEADS_MOST * SECOND) endsSession(); };
  const by = () => ({ person: me?.person ?? '', key: me?.key ?? '', at: moment() });
  const textFor = (one) => one.kind === 'mine' ? deskText({ what: 'say', words: one.text, files: one.files, ...by() }) : answerText({ ...one, desk: one.question.desk, area: one.question.area, kind: one.question.kind, agreed: agreesTo(one.question, one.pick) === null ? null : signed?.text.agreed, ...by() });
  const same = (one, other) => canonical({ ...one, at: other.at }) === canonical(other);
  /** The signature of the finger when it was given for this very text, or else that of the session, or null. */
  async function proved(text) {
    const finger = signed && same(text, signed.text) ? signed : null;
    if (finger) signed = null;
    return finger ?? bySession(text);
  }
  async function bySession(text) {
    if (session === null || text.at < session.from || text.at > session.until) return null;
    const { signer, key, proof, ...opened } = session;
    return { text, signed: { key, proof, session: { ...opened, signature: await signer.signatureOf(canonical(text)) } } };
  }

  /** Asks for the finger over this text. Nothing is fetched before it, or Safari refuses. */
  async function confirmed(text) {
    const came = await keys.signWithFinger(canonical(text), { site: home.facts?.site, keys: [text.by ?? text.key] });
    return came.signed ? { text, signed: { ...came.signed, session: null } } : null;
  }
  async function opensSession() {
    const [signer, from] = [spare, moment()];
    const until = momentOf(Date.parse(from) + SESSION_MS);
    const came = await confirmed(openingText({ person: me.person, key: me.key, session: signer.public, from, until }));
    if (!came) return false;
    session = { signer, key: came.signed.key, proof: came.signed.proof, public: signer.public, from, until };
    spare = await pairs.makePair().then(pairs.keyFrom);
    return true;
  }
  /** The finger says it over the name of this device. No session can say it. */
  let entering = null;
  async function signsIn() {
    entering = await confirmed(deskText({ what: 'enter', words: ownKey.public, ...by() }));
    return entering !== null && 'alone';
  }
  /** A browser that has lost its memory does not know whose key it holds. The key says who it is, the desk whose, and then the person confirms. */
  async function comesIn() {
    const isFirst = !me?.key;
    if (isFirst) {
      const { signed: first } = await keys.signWithFinger('', { site: home.facts?.site, keys: [] });
      const came = first ? await home.say('enter', { key: first.key }) : null;
      if (!came?.person) return false;
      await setMe({ person: came.person, key: first.key });
    }
    return await signsIn() || (isFirst && 'once more');
  }
  const setMe = (one) => { me = one; return storage.put('me', one); };
  const digitsIn = async ({ id, entry: { public: whole, site, pages } }) => digitsFrom(await sumOf(comparingText({ key: id, sum: await sumOf(bytesOf(whole)), site, pages })));
  const newKey = (id) => state.given.keys.find((key) => key.id === id);
  const vouches = async (id, { public: whole, site, pages }) => { const { key, ...rest } = by(); return vouchText({ ...rest, key: id, sum: await sumOf(bytesOf(whole)), site, pages, by: key }); };
  /** The key that was made last, with what the desk asks about it. */
  let made = null;
  async function makes(then) {
    const at = moment();
    const mine = state.given?.keys.map(({ id }) => id) ?? [];
    const came = await keys.makeKey(joiningText({ device: ownKey.public, at }), { site: home.facts?.site, name: state.door?.person ?? me?.person ?? 'Front Desk', keys: then.do === 'first-key' ? [] : mine });
    made = came.made ? { made: came.made, device: ownKey.public, kind: device, at } : null;
    return made !== null;
  }
  const FINGERS = {
    answer: async ({ row: { item }, ...then }) => { const sent = agreesTo(item, then.pick); return answerText({ ...item, ...then, agreed: sent === null ? null : await sumOf(sent), files: then.files, ...by() }); },
    'end-key': ({ id }) => { const { key, ...rest } = by(); return endText({ ...rest, key: id, by: key }); },
    'let-in': ({ id }) => vouches(id, newKey(id).entry),
    vouch: () => vouches(made.made.id, { public: made.made.public, ...home.facts }),
  };
  async function touched({ why, for: then }) {
    if (['keyFor', 'secondKept'].includes(why)) return makes(then);
    if (why === 'enter') return comesIn();
    if (OPENS_SESSION.includes(why)) return opensSession();
    signed = await confirmed(await FINGERS[then.do](then));
    return signed !== null;
  }
  const fingerSigned = () => { const { text, signed: under } = signed; signed = null; return { ...text, signed: under }; };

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
  /** What the finger of a moment ago signed is taken at once, before anybody can ask for another one. */
  const BODIES = {
    answer: ({ do: what, id, about, instead }) => {
      const { question } = state.sending.find((one) => one.id === id);
      return proofs.get(id).then((proof) => proof && { do: what, id, about, instead, question: { ...question, now: undefined }, proof });
    },
    say: ({ do: what, id }) => proofs.get(id).then((proof) => proof && { do: what, id, proof }),
    'end-key': async () => ({ do: 'end-key', end: fingerSigned() }),
    'let-in': async ({ id }) => ({ do: 'let-in', id, vouched: fingerSigned() }),
    vouch: async () => ({ do: 'vouch', vouched: fingerSigned(), ...made }),
  };
  async function handIn({ what }) {
    const { id } = what;
    if (what.do === 'enter') return home.inTurn(enters);
    const body = await (BODIES[what.do]?.(what) ?? what);
    /** No session of this page fits the hour of the text. */
    if (!body) { endsSession(); return tell({ what: 'refused', id, code: 'wrong-hour' }); }
    if (!await brought(what.files ?? [])) return tell({ what: 'no-room', id });
    return home.inTurn(async () => {
      const came = await home.say('hand-in', body);
      if (came === null || came.refused === LACKS) return lost(id);
      if (NO_ROOM.includes(came.refused)) return tell({ what: 'no-room', id });
      looksAtSession();
      if (isMoment(came.after)) second = Math.max(second, Math.floor(Date.parse(came.after) / SECOND));
      if (!('done' in came) && !UNHEARD.includes(what.do)) tell({ what: 'refused', id, code: came.refused ?? 'gone', after: isMoment(came.after) && body.proof?.text.at < came.after ? came.after : null });
      return looks();
    });
  }
  /** Nobody answered. The page says so of what was on its way, and of the desk. */
  function lost(id) {
    if (id !== undefined) tell({ what: 'cut', id });
    const there = network.isThere();
    if (there !== state.network) tell({ what: 'network', there });
    return there && tell({ what: 'silent' });
  }
  /** The desk learns which key has opened this browser. */
  async function enters() {
    const proof = entering;
    entering = null;
    const came = proof && await home.say('enter', { proof });
    if (came && 'done' in came) return looks();
    /** The clock of this device may have been set anew, and a stranger hears no reason. */
    await home.health();
    return tell({ what: 'refused' });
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
  async function keepsPlace() {
    const { key, has, lost } = state.given?.calls ?? {};
    if (!key || switching) return;
    if (place.key !== key || notices.standing() !== state.notice?.is) await hasPlace(key, await notices.placeOf(key));
    const { sum, zone, device: at } = place;
    if (switching || sum === null || [has, lost, placed].includes(sum)) return;
    placed = sum;
    await givesPlace({ do: 'call-me', device: at, zone });
  }
  async function switches(on, key) {
    switching = true;
    /** The question of the browser comes first. Whatever ran before it would take the touch away. */
    const given = on ? await notices.switchOn(key) : await notices.switchOff();
    await hasPlace(key, given ?? null);
    switching = false;
    if (on && !given) return notices.standing() === 'ready' && tell({ what: 'not-switched', why: 'notConfirmed' });
    placed = place.sum;
    await givesPlace(on ? { do: 'call-me', device: given, zone: place.zone } : { do: 'do-not-call' });
    if (on && state.given?.calls?.has !== place.sum) tell({ what: 'not-switched', why: 'notSent' });
    return undefined;
  }
  /** The page may have slept, so the desk is asked first. */
  async function touchedAt(item) {
    await Promise.race([look(), new Promise((resolve) => { clock.after(CALLED_MS, async () => { resolve(); }); })]);
    tell({ what: 'called', item });
  }

  /* What a desk says. */
  /** What is drawn is what is signed, so a question whose print is another one is not shown. */
  async function whole(look) {
    if (!Array.isArray(look.waits)) return look;
    const good = await Promise.all(look.waits.map(async (one) => { try { return printOf(await sumOf(printText(one))) === one.print; } catch { return false; } }));
    const odd = look.waits.filter((_one, n) => !good[n]).map((one) => ({ why: 'print', project: one?.project ?? null, at: one?.since ?? look.at }));
    return { ...look, waits: look.waits.filter((_one, n) => good[n]), odd: [...look.odd ?? [], ...odd] };
  }
  async function looks() {
    const came = await home.say('look', { sum: last.sum, parts: partsNamed(last.parts) });
    if (came === null) return lost();
    looksAtSession();
    if (state.network !== true) tell({ what: 'network', there: true });
    if (came.nothing) {
      if (!waits() && state.door?.kind !== 'stranger') tell({ what: 'door', door: { kind: 'stranger' } });
      return tellsDigits();
    }
    if (came.door) { if (keepsNothing(came.door)) await forgetsAll(); return tell({ what: 'door', door: came.door }); }
    if (came.look) {
      const all = joined(came, last.parts);
      /** A desk that leaves out what nobody has here says nothing that can be shown. */
      if (all === null) { const isFirst = last === NOTHING_YET; last = NOTHING_YET; return isFirst ? lost() : looks(); }
      last = { sum: came.sum, look: await whole(all.look), parts: all.parts };
    }
    const given = { ...last.look, at: came.at };
    if (me.digits || state.door) { await setMe({ person: me.person ?? given.you.name, key: me.key }); tell({ what: 'door', door: null }); }
    tell({ what: 'given', given });
    work(keepsPlace());
    return undefined;
  }
  /** Whether the desk waits for the eight digits of a first key, as it said last. */
  function tellsDigits(asked = false) {
    const until = home.facts?.digits ?? null;
    tell({ what: 'digits-wait', asked, until, ends: Date.parse(until) + clock.now() - home.hour() });
  }
  async function asksDigits(asked = false) {
    const before = home.facts;
    await home.health();
    if (home.facts !== before) tellsDigits(asked); else if (asked) tell({ what: 'refused' });
  }
  /** The key goes to the desk with the digits, for nobody else can vouch for it. */
  async function bringsFirst(digits) {
    const came = await home.inTurn(() => home.say('first-key', { digits, key: made }));
    if (!came?.person) return tell({ what: 'digits-came', came });
    await setMe({ person: came.person, key: made.made.id });
    await home.inTurn(looks);
    return state.door && tell({ what: 'digits-came', came: null });
  }
  /** What somebody wants of the computers may take long, so it goes beside everything else. */
  const machines = openLine('', reaches);
  let watching = null;
  async function watches(what = {}) {
    const came = await machines.inTurn(() => machines.say('computers', what));
    if (came === null) return tell({ what: 'computers-cut', of: what });
    return tell({ what: 'computers', of: what, given: came.nothing ? null : came });
  }
  let looking = null;
  /** Asks the desk what it has. A slow one is not asked twice at once. */
  function look() {
    if (state.door?.kind === 'device' && !waits()) tell({ what: 'door', door: { kind: 'stranger' } });
    if (isWatched(state)) watching ??= work(watches().finally(() => { watching = null; }));
    if (me !== null && (state.door === null || waits())) looking ??= work(home.inTurn(looks).finally(() => { looking = null; }));
    else if (waitsForNew(state)) looking ??= work(asksDigits().finally(() => { looking = null; }));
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
    finger: (want) => work(touched(want).catch((error) => ({ broke: error.name })).then((came) => tell({ what: 'finger', given: came === true || came === 'alone', alone: came === 'alone', again: came === 'once more', broke: came.broke ?? null }))),
    'new-key': async ({ for: what, digits }) => {
      if (what === 'second') return tell({ what: 'key-made', key: made.made.id });
      if (what === 'first') return work(bringsFirst(digits));
      return work(home.say('ask-to-join', made).then(async (came) => {
        if (came?.done !== null) return tell({ what: 'key-made', key: null });
        const { id, public: whole } = made.made;
        const shows = await digitsIn({ id, entry: { public: whole, ...home.facts } });
        await setMe({ key: id, digits: shows, until: clock.now() + JOINS_MS });
        return tell({ what: 'key-made', key: id, digits: shows });
      }));
    },
    'first-digits': ({ digits }) => work(home.inTurn(() => home.say('first-key', { digits })).then((came) => tell({ what: 'digits-came', came }))),
    'ask-digits': () => work(asksDigits(true)),
    compare: ({ digits }) => work((async () => {
      const all = await Promise.all(state.given.keys.filter(({ waits: isNew }) => isNew).map(async (key) => ({ id: key.id, shows: await digitsIn(key) })));
      work(handIn({ what: { do: 'compare', digits } }));
      tell({ what: 'digits', key: all.find(({ shows: them }) => them === digits)?.id ?? null });
    })()),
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
  /** The digits may have been printed while nobody looked at the page. */
  const looksAgain = () => { look(); if (mayBring(state) && !waitsForNew(state)) work(asksDigits()); };
  clock.onSight(() => { tell({ what: 'woke' }); looksAgain(); });
  network.onNetwork((there) => { tell({ what: 'network', there }); if (there) looksAgain(); });
  rounds(TICKS_MS, () => tell({ what: 'tick' }));
  rounds(LOOKS_MS, look);
  notices.onTouched((item) => { work(touchedAt(item)); });
  if (state.door) work(keys.canMake().then((is) => is === 'yes' || tell({ what: 'makes', is })));
  const [first, item] = [work(home.health().then(() => { tellsDigits(); return look(); })), notices.openedBy()];
  if (item !== null) first.then(() => tell({ what: 'called', item }));
  return {
    tell,
    get state() { return state; },
    /** Resolves when nothing that has begun is still going on. */
    async settled() { while (underway.size) await Promise.allSettled(underway); },
  };
}

/** The page starts by itself only in a browser, and only when its style came to its end. */
if (standsWhole()) join({ openScreen, network: networkHere, storage: storageHere, clock: clockHere, files: filesHere, keys: { makeKey, canMake, signWithFinger }, pairs: { makePair, keyFrom }, notices: noticesHere, device: deviceHere(), places: placesHere(), host: hostHere() });
