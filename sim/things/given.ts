/** What the desk gives a page, as far as the first six screens need it. The doors will give the same shapes. All moments are in UTC. */

export type File = { name: string; sha256: string; bytes: number; type: string; says: string | null; goes_out: boolean };
export type Option = { choice: string; leads: string; recommended: string | null; preview: [string, string][] };
export type Shown = {
  kind: string; short: string; text: string; context: string; details: string | null; options: Option[];
  agree: { text: string; place: string; to: string } | null; steps: { text: string; open: string | null; copy: string | null }[]; does: string | null; files: File[]; links: string[];
  weight: number; stands: string | null; stands_short: string | null; meanwhile: string | null; without: string | null;
  /** Only `false` says that an answer can be taken back, and `permanent_says` is why it cannot. */
  permanent: boolean; permanent_says: string | null; by: string | null; was: string | null;
};
export type Item = {
  desk: string; area: string; item: string; project: string; kind: string; print: string; asks: string | null; since: string; for: string | null; shown: Shown;
  now: { later: { person: string | null; until: string } | null; gone?: string[]; /** The desk went back to a copy that held it. */ copied?: boolean };
};
/** What became of an answer that lies in the thread of its agent, or, for one that did not count, who was first. */
export type Said = { at: string; thread?: boolean; begun?: string; /** The area whose computer began it, when that is another one. */ by_area?: string; done?: string; too_late?: boolean; lost?: boolean; person?: string; pick?: number | null };
export type Doubt = { why: string; on: string | null; since: string; until: string | null };
export type Answer = {
  kind: 'answer'; id: string; project: string; item: string; question: Item; pick: number | null; words: string | null; files: { name: string }[]; about: number | null; at: string;
  state: string; until: string | null; code: string | null; said: Said | null; held: { why: string; on: string | null; since: string } | null; signed: boolean; not_signed: { why: string; on: string | null; since: string | null; at: string | null } | null; replies: { at: string; words: string }[]; over?: 'settled' | 'closed';
  before: { pick: number | null; words: string | null; at: string; signed: boolean } | null; key: { name: string | null; device: string; at: string } | null;
};
export type Words = { kind: 'mine'; id: string; at: string; text: string; files: { name: string }[]; state: string; arrived: string | null; /** Why nobody has fetched them yet, once that lasts. */ held?: { why: string; on?: string | null; since: string } | null };
export type Entry = Answer | Words
  | { kind: 'coordinator'; id: string; at: string; text: string } | { kind: 'typed'; id: string; at: string; text: string; files: { name: string }[] } | { kind: 'working' | 'second-key'; id: string; at: string }
  | { kind: 'put-off'; id: string; at: string; item: string; title: string; until: string };
/** A computer that checks answers: by its name for whoever runs the page, else by its project. */
export type Place = { on: string | null; project: string | null };
export type Key = {
  id: string; name: string | null; device: string; computer?: string; here: boolean; since: string; used: string | null; waits?: boolean;
  /** `null` where nobody knows who keeps it, and `copies` is false for a key that lies on one device alone. */
  keeper: string | null; copies: boolean;
  /** Why it does not count yet, in the word of the computers, such as `waits-for-digits`. `null` for one that counts. */
  why: string | null;
  /** How often its digits may still be typed. The desk counts it, for every device. */
  tries?: number;
  /** Which key let it in, and when. `whose` is the name of that one once it has ended, until the person has said that they know this one. */
  vouched: { by: string; at: string; whose: { name: string | null; device: string } | null } | null;
  /** Where its end is still missing, and since when it could have arrived there. */
  ended: { at: string; left: Place[]; confirmed: Place[] } | null;
};
export type Given = {
  at: string; you: { name: string; runs: boolean; coordinator: boolean; /** The area of the page. */ area: string }; runs: string; address: string; first: boolean;
  projects: string[]; /** The other areas whose questions this person sees. */ areas: string[];
  waits: Item[]; odd: { why: string; project: string | null; at: string }[]; ended: { item: string; print?: string; why: string; person?: string; device?: string | null; pick?: number | null; quotes?: string | null; says?: string | null; answered?: string | null; at: string }[];
  log: Entry[]; news: { id: string; code: string; title?: string; entry?: string; at?: string; person?: string; weak?: boolean; key?: { name: string | null; device: string } }[];
  doubt: Doubt | null; keys: Key[]; calls: { key: string; has: string | null; lost: string | null } | null;
  /** Something that is broken or was, the newest first. `opened`: when the person read it as it stands now. */
  alarms: { id: string; area: string; own: boolean; from: string; since: string; at: string; text: string; over: string | null; opened: string | null }[];
  /** The name of a desk that cannot read its talk, or null. */
  noTalk: string | null;
  files: { left: number; short: boolean };
  /** Whether anything here knows how the computers stand. */
  computers: boolean;
  agents?: Agents | null; agent?: Talked | null;
  /** What agents sent on a consent of this person. */
  sent?: SentText[];
  /** Keys that every computer has confirmed as ended, with those computers. */
  removed: { id: string; name: string | null; device: string; confirmed: Place[] }[];
  /** A project that does not know a first key yet. Only whoever runs the page is told the computers. */
  unknownKey: { project: string | null; digits: string; computers: { name: string; has: boolean }[] } | null;
};
/** One text that went out, or may have, on a consent of this person. */
export type SentText = {
  id: string; item: string; project: string; area: string; title: string; to: string; place: string; text: string;
  files: { name: string; sha256: string; bytes: number; type: string; says: string | null; gone: boolean }[]; agreed: string; begun: string; done: string | null; lost: boolean;
};
/** The threads with which the page may talk, and the one that is open on it. */
export type AgentRow = { on: string; thread: string; title: string; lead: boolean; works: string | null; talked: string | null; answered: string | null; closed: boolean; twin: boolean; coordinator?: boolean; old?: boolean; area?: string };
export type Agents = { read: string | null; silent: { on: string; since: string }[]; computers?: { on: string; environment: string; listed: boolean }[]; groups: { name: string | null; rows: AgentRow[] }[] };
export type Way = { state: string; since: string; on: string };
export type TalkFile = { name: string; sha256?: string; bytes?: number; type?: string; says?: string | null };
export type TalkEntry =
  | { kind: 'mine'; id: string; at: string; text: string; by: string; way: Way | null; files?: TalkFile[] }
  | { kind: 'answer' | 'before' | 'later'; id: string; at: string; text: string; isCut: boolean; to: string | null; files?: TalkFile[] }
  | { kind: 'working' | 'nothing' | 'stopped'; at: string } | { kind: 'asks'; item: string };
export type Talked = { on: string; thread: string; title: string; state: string; movedTo: { on: string; thread: string } | null; replaced: string | null; older?: { on: string; thread: string } | null; coordinator?: boolean; reopens?: boolean; area?: string; asOf: string | null; entries: TalkEntry[] };

/** Everything that the page can hand in. */
export type Sent = { do: string; id?: string; item?: string; print?: string; pick?: number | null; words?: string | null; files?: { name: string }[]; about?: number | null; instead?: string | null; to?: { on: string; thread: string }; question?: Item; until?: string; text?: string; key?: string };
