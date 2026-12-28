import { also, closed, list, orNull, only, sum, whole, type Of } from './closed.ts';

/** What a copy of the whole desk consists of, in the order in which the desk reads it, so that whatever a line names is there. */
export const COPIED = ['talk', 'answers', 'questions', 'people', 'settings'] as const;
export type CopiedPart = (typeof COPIED)[number];
/** `lines`: how many a journal has. The settings are no journal. */
const PART = also(closed({ of: only(...COPIED), bytes: whole(0), lines: orNull(whole(0)), sha256: sum }), ({ of, lines }) => (of === 'settings') !== (lines === null) ? 'lines' : null);
const PARTS = list(PART, COPIED.length, COPIED.length);
/** What the desk says of itself and what stands beside the copy are the same: each part once and in this order, and each file that they name. */
export const WHOLE_COPY = {
  parts: ((one, at = '') => {
    const wrong = PARTS(one, at);
    const other = wrong ? -1 : (one as Of<typeof PARTS>).findIndex(({ of }, n) => of !== COPIED[n]);
    return other < 0 ? wrong : { at: `${at}[${other}].of`, why: 'kind' };
  }) as typeof PARTS,
  files: list(closed({ sha256: sum, bytes: whole(1, 500_000_000) }), 50_000),
};
