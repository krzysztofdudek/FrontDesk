import { also, closed, list, moment, only, orNull, spelled, text, whole, yesOrNo } from '../../shared/domain/closed.ts';

export const FORM = 1;

const form = only(FORM);
const id = spelled(/^[\w-]{16,64}$/);
const name = text(500);
const WHY = ['changed', 'gone', 'answered', 'page-only', 'too-late', 'no-room', 'no-search', 'bad-call'] as const;
export type Why = (typeof WHY)[number];

export const WAITING = closed({ form, known: orNull(text(200)) });
export const ANSWER = also(closed({ form, id, item: whole(0), print: text(200), pick: orNull(whole(1, 100)), words: orNull(spelled(/^[\s\S]{0,5000000}$/)) }), (one) => one.pick === null && (one.words === null || one.words.trim() === '') ? 'words' : null);
export const TAKE_BACK = closed({ form, take_back: id });
export const AGENTS = closed({ form, find: yesOrNo });

export const REFUSED = closed({ form, ok: only(false), why: only(...WHY) });
export const ANSWERED = closed({ form, ok: only(true), until: orNull(moment) });
export const SAME = closed({ form, same: only(true) });
const OPTION = closed({ pick: whole(1), choice: text(2000), leads: text(20_000), recommended: orNull(text(20_000)) });
const WAIT = closed({
  item: whole(0), print: name, area: orNull(name), from: name, kind: name, title: text(100_000), short: name, stopped: yesOrNo,
  since: moment, by: orNull(moment), how: only('pick', 'page'), options: list(OPTION, 100), link: text(2000),
});
export const WAITS = closed({ form, state: text(200), count: whole(0), waits: list(WAIT, 10_000) });
const ROW = closed({ environment: name, thread: name, computer: name, title: name, lead: yesOrNo, works: yesOrNo, asks: yesOrNo, talked: orNull(moment), closed: yesOrNo, silent: yesOrNo }, { area: orNull(name) });
export const LISTED = closed({ form, groups: list(closed({ id: orNull(name), name: orNull(name), rows: list(ROW, 10_000) }), 10_000) });
