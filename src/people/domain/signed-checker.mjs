// Checks a signed answer, a key that another key vouches for, and the end of a key, with nothing but Node's own crypto: no file, no network, no clock.
// `docs/signed-answer.md` holds the form.
import { createHash, createPublicKey, verify } from 'node:crypto';

const refuse = (word) => { throw Object.assign(new Error(word), { word }); };
const need = (yes, word = 'unreadable') => { if (!yes) refuse(word); };
const sha = (x) => createHash('sha256').update(x).digest();

export function canonical(v) {
  if (v === null || typeof v === 'boolean') return String(v);
  if (typeof v === 'number') { need(Number.isSafeInteger(v) && v >= 0 && !Object.is(v, -0)); return String(v); }
  if (typeof v === 'string') { need(v.isWellFormed()); return JSON.stringify(v); }
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  need(typeof v === 'object');
  return `{${Object.keys(v).sort().map((k) => `${canonical(k)}:${canonical(v[k])}`).join(',')}}`;
}

const text = (v) => typeof v === 'string' && v !== '' && v.isWellFormed();
const orNull = (is) => (v) => v === null || is(v);
const whole = (from) => (v) => Number.isSafeInteger(v) && v >= from;
const matches = (re) => (v) => typeof v === 'string' && re.test(v);
const moment = (v) => matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v.replace('Z', '.000Z');
const bytes = (v) => typeof v === 'string' && v !== '' && Buffer.from(v, 'base64url').toString('base64url') === v;
const raw = (v) => Buffer.from(v, 'base64url');
const list = (is) => (v) => Array.isArray(v) && v.every(is);
const closed = (shape, may = {}) => (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
  && Object.entries(shape).every(([k, is]) => Object.hasOwn(v, k) && is(v[k]))
  && Object.keys(v).every((k) => Object.hasOwn(shape, k) || (Object.hasOwn(may, k) && may[k](v[k])));

// One part of a DER, spelled as an encoder spells it: what it holds, and what follows it.
function part(b, tag) {
  need(b.length > 1 && b[0] === tag);
  const more = b[1] > 127 ? b[1] - 128 : 0, from = 2 + more;
  need(more < 5 && b.length >= from && b[1] !== 128);
  const size = more ? b.readUIntBE(2, more) : b[1];
  need((!more || (size > 127 && b[2] !== 0)) && b.length >= from + size);
  return [b.subarray(from, from + size), b.subarray(from + size)];
}
const [EC, P256, RSA] = ['2a8648ce3d0201', '2a8648ce3d030107', '2a864886f70d010101'];
const POINT = Buffer.from(`305930130607${EC}0608${P256}034200`, 'hex');
const keyFrom = (der) => { try { return createPublicKey({ key: der, format: 'der', type: 'spki' }); } catch { return refuse('unreadable'); } };
const pointKey = (point) => { need(point.length === 65 && point[0] === 4); return keyFrom(Buffer.concat([POINT, point])); };

// The key of an entry. Its kind is read from the DER, so the word never depends on what this version of Node knows.
function publicKey(entry) {
  const der = raw(entry.public), [all, after] = part(der, 0x30), [kind, bits] = part(all, 0x30), [id, how] = part(kind, 6);
  need(after.length === 0 && part(bits, 3)[1].length === 0);
  if (id.toString('hex') === EC) {
    const [curve, more] = part(how, 6);
    need(more.length === 0);
    need(curve.toString('hex') === P256, 'refused-algorithm');
    need(der.subarray(0, 26).equals(POINT));
    return pointKey(der.subarray(26));
  }
  need(id.toString('hex') === RSA, 'refused-algorithm');
  const k = keyFrom(der);
  need(k.export({ format: 'der', type: 'spki' }).equals(der));
  need(k.asymmetricKeyDetails.modulusLength >= 2048, 'refused-algorithm');
  return k;
}

const sessionKey = (v) => { try { return bytes(v) && Boolean(pointKey(raw(v))); } catch { return refuse('unreadable'); } };
const asBrowser = (address, name) => (v) => { try { return text(v) && new URL(address(v))[name] === v; } catch { return refuse('unreadable'); } };
const site = asBrowser((v) => `https://${v}`, 'hostname'), page = asBrowser((v) => v, 'origin');
const pages = (v) => list(page)(v) && v.length > 0;

const print = matches(/^1:[0-9a-f]{64}$/), sum = matches(/^[0-9a-f]{64}$/);
const file = closed({ sha256: sum, bytes: whole(0), type: text, name: text, says: orNull(text) });
const isAnswer = closed({ form: (v) => v === 'front-desk says 1', desk: text, area: orNull(text), item: text, kind: text, print, pick: orNull(whole(1)), agreed: orNull(sum), words: orNull(text), files: list(file), person: text, key: bytes, at: moment });
const isSent = closed({ text, place: text, to: text, files: list(sum) });
const isSigned = closed({
  key: bytes,
  proof: closed({ authenticatorData: (v) => bytes(v) && raw(v).length >= 37, clientDataJSON: bytes, signature: bytes }),
  session: orNull(closed({ public: sessionKey, from: moment, until: moment, signature: (v) => bytes(v) && raw(v).length === 64 })),
});
const isVouched = closed({ form: (v) => v === 'front-desk key 1', person: text, key: bytes, public: sum, site, pages, by: bytes, at: moment, signed: isSigned });
const isEnd = closed({ form: (v) => v === 'front-desk end 1', person: text, key: bytes, by: bytes, at: moment, signed: isSigned });
const isWord = closed({ words: text, at: moment, on: text });
// `until` alone ends a key. So an entry with any `ended` can be read, and only who writes or shows it asks that the two fit.
const isEntry = closed({ id: bytes, public: bytes, site, pages, from: moment, until: orNull(text) }, { vouched: isVouched, ended: () => true });
const isKey = (v) => isEntry(v) && (v.until !== null || !Object.hasOwn(v, 'ended'));

function find(people, person, name) {
  const named = people.people.filter((p) => p.name === person);
  need(named.length < 2);
  need(people.people.flatMap((p) => p.keys).filter((k) => k.id === name).length < 2);
  const key = named[0]?.keys.find((k) => k.id === name);
  need(key, 'unknown-key');
  return key;
}

function keyOf(people, person, name) {
  const key = find(people, person, name);
  need(isEntry(key));
  return key;
}

// What the passkey gave, over exactly this text. The answer is the page it was given on.
function passkey(proof, key, said) {
  const k = publicKey(key), data = raw(proof.clientDataJSON), a = raw(proof.authenticatorData);
  let c;
  try { c = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)); } catch { refuse('unreadable'); }
  need(c !== null && typeof c === 'object' && !Array.isArray(c));
  need(c.type === 'webauthn.get', 'wrong-kind');
  need(c.challenge === sha(said).toString('base64url'), 'other-text');
  need(key.pages.includes(c.origin), 'wrong-page');
  need(c.crossOrigin === undefined || c.crossOrigin === false, 'wrong-page');
  need(a.subarray(0, 32).equals(sha(key.site)), 'wrong-site');
  need((a[32] & 1) !== 0, 'not-verified');
  need((a[32] & 4) !== 0, 'not-verified');
  need(verify('sha256', Buffer.concat([a, sha(data)]), k, raw(proof.signature)), 'wrong-signature');
  return c.origin;
}

// A form of the right name with a number this checker does not know: a newer program wrote it, and nothing else is looked at.
function known(form, name) {
  const [, of, number] = /^front-desk (says|key|end) ([1-9][0-9]*)$/.exec(typeof form === 'string' ? form : '') ?? [];
  need(of !== name || number === '1', 'unknown-form');
}

// What the two dates of a key say of an hour. The page reckons from the last word of the desk, so it may lag or lead by a minute.
function dated(at, { from, until }) {
  const past = (one, other) => Date.parse(one) - Date.parse(other) > 60_000;
  if (past(from, at)) return 'before-key';
  if (until === null) return 'good';
  return moment(until) && !past(at, until) ? 'key-ended' : 'after-end';
}

function answer(said, signed, people) {
  known(said?.form, 'says');
  need(isAnswer(said) && isSigned(signed));
  need(said.pick !== null || said.words !== null || said.files.length > 0);
  need(said.agreed === null || said.pick !== null);
  need(said.kind !== 'consent' || (said.agreed !== null) === (said.pick === 1));
  need(said.key === signed.key, 'mismatch');
  need((said.agreed === null && (said.kind !== 'consent' || said.pick === null)) || signed.session === null, 'finger-needed');
  const key = keyOf(people, said.person, signed.key), s = signed.session, exact = canonical(said);
  if (s === null) return { word: dated(said.at, key), strength: 'finger', page: passkey(signed.proof, key, exact) };
  const page = passkey(signed.proof, key, canonical({ form: 'front-desk opens 1', person: said.person, key: signed.key, session: s.public, from: s.from, until: s.until }));
  need(Date.parse(s.until) - Date.parse(s.from) <= 2 * 3600_000, 'session-too-long');
  need(Date.parse(said.at) >= Date.parse(s.from), 'outside-session');
  need(Date.parse(said.at) <= Date.parse(s.until), 'outside-session');
  need(verify('sha256', Buffer.from(exact), { key: pointKey(raw(s.public)), dsaEncoding: 'ieee-p1363' }, raw(s.signature)), 'wrong-session-signature');
  return { word: dated(said.at, key), strength: 'session', page };
}

// An id stands in one entry only. The entry itself may be written anew: the same person and public key, and ended as it was.
function free(person, entry, people) {
  const own = people.people.flatMap((p) => p.keys.filter((k) => k.id === entry.id).map((k) => p.name === person && k.public === entry.public && (k.until === null || k.until === entry.until)));
  need(own.length < 2 && (own.length === 0 || own[0] === true), 'id-taken');
}

function newKey(person, entry, people) {
  known(entry?.vouched?.form, 'key');
  need(isKey(entry));
  publicKey(entry);
  free(person, entry, people);
  need(entry.vouched, 'not-vouched');
  const { signed, ...said } = entry.vouched;
  need(said.person === person, 'mismatch');
  need(said.key === entry.id, 'mismatch');
  need(said.public === sha(raw(entry.public)).toString('hex'), 'mismatch');
  need(said.site === entry.site, 'mismatch');
  need(canonical(said.pages) === canonical(entry.pages), 'mismatch');
  need(said.by === signed.key, 'mismatch');
  need(said.by !== entry.id, 'unknown-key');
  need(signed.session === null, 'finger-needed');
  return { word: 'good', strength: 'finger', page: passkey(signed.proof, keyOf(people, person, said.by), canonical(said)) };
}

// The end of a key, before it is written. `people` is the whole list, `counting` the same with only the keys that count.
function end(person, wanted, people, counting) {
  known(wanted?.form, 'end');
  need(isEnd(wanted));
  const { signed, ...said } = wanted;
  need(said.person === person, 'mismatch');
  need(said.by === signed.key, 'mismatch');
  const { until } = find(people, person, said.key);
  need(orNull(text)(until));
  need(until === null, 'already-ended');
  need(signed.session === null, 'finger-needed');
  const by = keyOf(counting, person, said.by);
  need(counting.people.some((p) => p.name === person && p.keys.some((k) => k.id !== said.key)), 'last-key');
  return { word: 'good', strength: 'finger', page: passkey(signed.proof, by, canonical(said)) };
}

// Who ended a key, read from its entry afterwards. It only describes: whatever it says, the key stays ended.
function endedBy(person, entry, people) {
  need(isKey(entry));
  known(entry.ended?.form, 'end');
  need(Object.hasOwn(entry, 'ended') && !isWord(entry.ended), 'not-signed');
  need(isEnd(entry.ended));
  const { signed, ...said } = entry.ended;
  need(said.person === person, 'mismatch');
  need(said.key === entry.id, 'mismatch');
  need(said.by === signed.key, 'mismatch');
  need(signed.session === null, 'finger-needed');
  return { word: 'good', strength: 'finger', page: passkey(signed.proof, keyOf(people, person, said.by), canonical(said)) };
}

// The sum that stands in `agreed`, over all that goes out. The files may come in any order.
function sumOfSent(sent) {
  need(isSent(sent));
  return { word: 'good', agreed: sha(canonical({ form: 'front-desk sends 1', ...sent, files: [...sent.files].sort() })).toString('hex') };
}

// The 20 digits by which a person compares a key. They name nobody: whoever types them says whose the key is.
function digitsOf(person, entry, people) {
  need(isKey(entry));
  publicKey(entry);
  free(person, entry, people);
  const said = canonical({ form: 'front-desk digits 1', key: entry.id, public: sha(raw(entry.public)).toString('hex'), site: entry.site, pages: entry.pages });
  const all = String(BigInt(`0x${sha(said).toString('hex')}`) % 10n ** 20n).padStart(20, '0');
  return { word: 'good', digits: all.match(/.{4}/g).join(' ') };
}

const wording = (f) => (...a) => { try { return f(...a); } catch (e) { if (e.word) return { word: e.word }; throw e; } };
export const checkAnswer = wording(answer);
export const checkKey = wording(newKey);
export const checkEnd = wording(end);
export const checkEnded = wording(endedBy);
export const digits = wording(digitsOf);
export const agreedOf = wording(sumOfSent);
