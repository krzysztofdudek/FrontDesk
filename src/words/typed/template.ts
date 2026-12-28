/** The fields of a question as an agent fills them in. Every text says what belongs there. */
const FIRST = {
  text: 'one sentence that ends with a question mark',
  short: 'the matter in at most 45 characters, for the notification',
  context: 'all that is needed to decide, in plain words and in the language of the owner. A part under a heading (## ...) opens at a touch',
} as const;
const LAST = {
  weight: '0: nothing waits for the answer. 1 or 2: something waits. 3: work has stopped',
  stands: 'what waits, in one sentence. Leave it out at weight 0',
  stands_short: 'the same in at most 25 characters, for the notification',
  meanwhile: 'what you do until then. Start now what needs no yes',
  without: 'what happens without an answer',
} as const;
const DETAILS = 'for an expert: tools, limits, numbers, what you turned down and why';
export const TEMPLATES = {
  decision: {
    kind: 'decision', ...FIRST,
    options: [
      { choice: 'in a few words', leads: 'what happens then', recommended: 'only at the one you advise: why' },
      { choice: 'two to four in all', leads: 'what happens then', preview: [['Bill', '1 page']] },
    ],
    permanent: 'false when it can be undone, or else why it cannot, in one sentence',
    details: DETAILS, ...LAST,
  },
  consent: {
    kind: 'consent', ...FIRST,
    agree: 'the path of the text, letter for letter as it goes out', to: 'who gets it, by name', place: 'where it goes, and in whose name',
    does: 'what happens after the yes', details: DETAILS, ...LAST,
  },
  steps: {
    kind: 'steps', ...FIRST, text: 'what has to be done, in one sentence',
    steps: [{ text: 'one thing that only they can do' }, { text: 'the next one', open: 'the https address that they open for it' }, { text: 'and one more', copy: 'what they paste there' }],
    does: 'what happens after that', ...LAST,
  },
} as const;
const FILES = '"files" ([{ "path", "says" }]: what you speak of must be here)';
/** What is left out of the template, for it is seldom there. */
const MORE = {
  decision: `Only when it is so: "by" (the hour), "links", ${FILES}.`,
  consent: `Only when it is so: "permanent" (why it cannot be called back), "by" (the hour), "links", ${FILES}. A file with "goes_out": true goes out with the text.`,
  steps: `Only when it is so: "by" (the hour), "links", "details", ${FILES}.`,
} as const;
const ALL = 'Seldom: "project" (when no lead asks) and "for" (who is to answer, when it is not whoever runs the page).';
export type Kind = keyof typeof TEMPLATES;
export const KINDS = ['decision', 'consent', 'steps'] as const satisfies readonly Kind[];

/** What a field that holds no text means. */
const PLAIN: Readonly<Record<string, string>> = {
  kind: 'decision, consent or steps',
  options: 'two to four answers, and only at a decision',
  steps: 'one to twenty steps, and only at steps',
  agree: 'the path of the text, and only at a consent',
  permanent: 'false when it can be undone, or else one sentence that says why it cannot. A consent never can, and steps always can',
  project: 'the project that asks. A lead leaves it out',
  for: 'the name of the person who has to answer',
  by: 'the moment after which an answer is of no use, such as 2031-03-10T16:00:00.000Z',
  links: 'whole https addresses that help them, at most 12',
  files: 'at most 24 files',
  'files.path': 'the path of a picture or a file on this computer',
  'files.says': 'one sentence: what they see on it',
  'files.goes_out': 'true when the file goes out with the text of a consent, and only there',
  'options.preview': 'pairs of short texts that show what would change, such as [["Bill", "1 page"]]',
};
/** What belongs in this field, by its place such as options[1].leads. Empty when nobody can say. */
export function belongs(at: string): string {
  const way = at.replace(/\[\d+\]/g, '').split('.');
  const known = PLAIN[way.join('.')];
  if (known !== undefined) return known;
  for (const kind of KINDS) {
    const found = way.reduce<unknown>((one, name) => { const inner: unknown = Array.isArray(one) ? one[0] : one; return typeof inner === 'object' && inner !== null ? new Map(Object.entries(inner)).get(name) : undefined; }, TEMPLATES[kind]);
    const said: unknown = Array.isArray(found) ? found[0] : found;
    if (typeof said === 'string') return said;
  }
  return '';
}
export const templateOf = (kind: Kind) => `${JSON.stringify(TEMPLATES[kind], null, 2)}\n\n${MORE[kind]}\n${ALL}`;
export const noTemplate = 'There are three: front-desk template decision, front-desk template consent and front-desk template steps.';
