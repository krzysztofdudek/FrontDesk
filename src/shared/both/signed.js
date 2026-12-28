import { codeOf } from './answers.js';

/** The texts that a person's key signs. `docs/signed-answer.md` holds their exact form, and the checker holds it once more, by itself. */

const refused = (why) => { throw new RangeError(`cannot be signed: ${why}`); };
/** One spelling for each value (RFC 8785, cut down to what is signed here), so that two programs make the same bytes of it. */
export function canonical(value) {
  if (value === null || typeof value === 'boolean') return String(value);
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 && !Object.is(value, -0) ? String(value) : refused(value);
  if (typeof value === 'string') return value.isWellFormed() ? JSON.stringify(value) : refused('a broken letter');
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value !== 'object') return refused(typeof value);
  return `{${Object.keys(value).sort().map((name) => `${canonical(name)}:${canonical(value[name])}`).join(',')}}`;
}

/** Whole seconds in UTC. */
export const momentOf = (ms) => `${new Date(ms).toISOString().slice(0, 19)}Z`;
const orNull = (text) => (text === undefined || text === '' ? null : text);
const fileOf = ({ sha256, bytes, type, name, says }) => ({ sha256, bytes, type: type || 'application/octet-stream', name, says: orNull(says) });

/** An answer, by the print of what stood on the screen. `area` is null only in what a person hands to the desk itself. `agreed` is the sum of all that goes out once a consent is given, and null with every other answer. */
export const answerText = ({ desk, area, item, kind, print, pick, agreed, words, files, person, key, at }) => ({ form: 'front-desk says 1', desk, area: area ?? null, item, kind, print, pick: pick ?? null, agreed: agreed ?? null, words: orNull(words), files: files.map(fileOf), person, key, at });
/** All that goes out once a consent is given: `files` holds the sums of those that leave with the text. Its SHA-256 is the `agreed` of that answer. */
export const sentText = ({ text, place, to, files }) => canonical({ form: 'front-desk sends 1', text, place, to, files: [...files].sort() });
/** All that this pick lets go out, as `sentText` spells it, or null when it lets nothing go. */
export function agreesTo(question, pick) {
  const { agree, files } = question.shown;
  return codeOf(question, pick) === 'approve' && agree ? sentText({ ...agree, files: files.filter(({ goes_out }) => goes_out === true).map(({ sha256 }) => sha256) }) : null;
}
/** One finger lets a key of this tab answer for a while. */
export const openingText = ({ person, key, session, from, until }) => ({ form: 'front-desk opens 1', person, key, session, from, until });
/** A key that counts lets another one in. */
export const vouchText = ({ person, key, sum, site, pages, by, at }) => ({ form: 'front-desk key 1', person, key, public: sum, site, pages, by, at });
/** A key that counts ends one, on every computer at once. */
export const endText = ({ person, key, by, at }) => ({ form: 'front-desk end 1', person, key, by, at });

/**
 * What a person hands to the desk itself has the form of an answer too, for a desk that no other can be named after. So one checker reads
 * everything that a person signs, and a signature for the desk fits no question. `what` is what it is for, and the words and files
 * are all of it, so its print is that of no question.
 */
export const DESK = 'front-desk';
const NO_QUESTION = `1:${'0'.repeat(64)}`;
export const deskText = ({ what, words, files = [], person, key, at }) => answerText({ desk: DESK, item: what, kind: what, print: NO_QUESTION, pick: null, words, files, person, key, at });
/** The device alone signs what it asks for, so that nobody else reads with it. This is no person's word. */
export const readingText = ({ device, door, body, at }) => canonical({ form: 'front-desk reads 1', device, door, body, at });

/** What the print of a question covers: whatever a person is shown of it, and where it belongs. */
export const printText = ({ desk, area, item, project, kind, since, shown }) => canonical([desk, area, item, project, kind, since, shown]);
/** The print, by the SHA-256 of that text in hex. */
export const printOf = (sum) => `1:${sum}`;

/** What a new key signs as it is made, so that nobody hands in one that was made for something else. */
export const joiningText = ({ device, at }) => canonical({ form: 'front-desk joins 1', device, at });
/** What the digits of a new device are made from. It names no person: nobody knows yet whose the device is, and whoever lets it in signs that. */
export const comparingText = ({ key, sum, site, pages }) => canonical({ form: 'front-desk digits 1', key, public: sum, site, pages });
/** The 20 digits of a text, from its SHA-256 in hex. */
export const digitsFrom = (sum) => String(BigInt(`0x${sum}`) % 10n ** 20n).padStart(20, '0');
