import { codeOf } from './answers.js';

/** The exact texts of which sums and prints are made, so that two programs make the same bytes. `docs/signed-answer.md` holds the form of an answer. */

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
/** A computer signs what it asks for. This is no person's word. */
export const readingText = ({ device, door, body, at }) => canonical({ form: 'front-desk reads 1', device, door, body, at });

/** What the print of a question covers: whatever a person is shown of it, and where it belongs. */
export const printText = ({ desk, area, item, project, kind, since, shown }) => canonical([desk, area, item, project, kind, since, shown]);
/** The print, by the SHA-256 of that text in hex. */
export const printOf = (sum) => `1:${sum}`;
