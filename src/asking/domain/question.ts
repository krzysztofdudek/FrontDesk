/** Which file goes along, as the agent names it. */
export type Beside = { path: string; says: unknown; goes_out: unknown };
/** The text to agree to lies in a file of its own, letter for letter, and is named by its path. */
export type Written = {
  /** The question in the form of the desk, but for its files. Whatever was written wrongly still stands in it, for the form names it. */
  question: Record<string, unknown>;
  files: readonly Beside[];
  /** Where the text lies that somebody is to agree to, or null. */
  agree: string | null;
  /** Whose question it is and who is to answer, when the file says so. */
  project: unknown; person: unknown;
};
export type NotWritten = { at: string; why: 'missing' | 'unknown' | 'kind' };

/** What an agent may leave out, with what then stands there. */
const LEFT_OUT = {
  options: [], agree: null, steps: [], does: null, links: [], weight: 0, stands: null, stands_short: null,
  meanwhile: null, without: null, permanent_says: null, by: null, was: null,
};
/** A decision says itself whether it can be undone, and when not, why. A consent never can, and at steps nothing hangs on a finger. */
function permanentIn(own: Readonly<Record<string, unknown>>): object {
  const { kind, permanent: said } = own;
  if (typeof said === 'string') return { permanent: true, permanent_says: said };
  return Object.hasOwn(own, 'permanent') ? { permanent: said } : kind === 'consent' ? { permanent: true } : kind === 'steps' ? { permanent: false } : {};
}
const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null && !Array.isArray(one);
const each = (all: unknown, left: object) => Array.isArray(all) ? all.map((one) => isObject(one) ? { ...left, ...one } : one) : all;

/** Fills in what the agent left out, and takes out what is not part of the question itself. */
export function completed(said: unknown): Written | NotWritten {
  if (!isObject(said)) return { at: '', why: 'kind' };
  const { files = [], project = null, for: person = null, agree = null, to, place, ...own } = said;
  if (agree !== null && (typeof agree !== 'string' || agree === '')) return { at: 'agree', why: 'kind' };
  const consents = agree !== null || to !== undefined || place !== undefined;
  if (!Array.isArray(files)) return { at: 'files', why: 'kind' };
  if ((own['was'] ?? null) !== null) return { at: 'was', why: 'unknown' };
  const beside: Beside[] = [];
  for (const [n, one] of files.entries()) {
    if (!isObject(one)) return { at: `files[${n}]`, why: 'kind' };
    const { path, says = null, goes_out = false, ...more } = one;
    const odd = Object.keys(more)[0];
    if (odd !== undefined) return { at: `files[${n}].${odd}`, why: 'unknown' };
    if (typeof path !== 'string' || path === '') return { at: `files[${n}].path`, why: path === undefined ? 'missing' : 'kind' };
    beside.push({ path, says, goes_out });
  }
  const question = { ...LEFT_OUT, ...own['kind'] === 'steps' ? { details: null } : {}, ...own, ...permanentIn(own) };
  return { files: beside, project, person, agree, question: { ...question, ...consents ? { agree: { ...place === undefined ? {} : { place }, ...to === undefined ? {} : { to } } } : {}, options: each(question.options, { recommended: null, preview: [] }), steps: each(question.steps, { open: null, copy: null }) } };
}

const TYPES: Readonly<Record<string, string>> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf',
  txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', json: 'application/json', html: 'text/html', zip: 'application/zip', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
export const nameOf = (path: string) => path.split(/[/\\]/).at(-1) ?? path;
export const typeOf = (path: string) => TYPES[/\.([^.]+)$/.exec(path)?.[1]?.toLowerCase() ?? ''] ?? 'application/octet-stream';
