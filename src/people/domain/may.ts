import { isFor } from '../../shared/both/answers.js';

/** Who asks, and what they may see. This file alone says it, and whatever leaves the server is made for one of these. */
declare const made: unique symbol;
export type Seer = {
  readonly [made]: true;
  /** Null for somebody whom nobody knows. */
  readonly name: string | null;
  readonly runsThePage: boolean;
  readonly projects: readonly string[];
  /** What is kept apart and open to this person. The first one is that of the page: the talk belongs to it, and to whoever runs the page alone. */
  readonly areas: readonly string[];
  /** Whoever opens the page. It is the person who runs it, and whatever stands under another name, from when others had a page, is theirs too. */
  readonly whole: boolean;
  /** The computer that asks, by the name that the settings give it. It is nobody's device, and no person stands behind it. */
  readonly computer: string | null;
  /** The one area of a computer, from the settings and never from the call. */
  readonly area: string | null;
  /** What the settings let this computer do beside asking. */
  readonly rights: ReadonlySet<Right>;
  /** The other areas whose consents the settings let this computer carry out. */
  readonly confirms: readonly string[];
};
/** What only some computers may, each by its own list in the settings: hear the answers of its area for another program, send an alarm, and copy the whole desk, of every area. */
export const RIGHTS = ['answers', 'alarms', 'copies'] as const;
export type Right = (typeof RIGHTS)[number];
/** A computer as the settings name it. */
export type Computer = { name: string; area: string; rights: ReadonlySet<Right>; confirms: readonly string[] };
export type Person = { name: string; runsThePage: boolean; projects: readonly string[]; areas: readonly string[] };

const NONE: ReadonlySet<Right> = new Set();
const seer = (one: Omit<Seer, typeof made>) => one as Seer;
/** Only an exact `true` lets anybody see or do more, and only a list names a project or an area. */
export const seerOf = ({ name, runsThePage, projects, areas }: Person): Seer =>
  seer({ name, runsThePage: runsThePage === true, projects: Array.isArray(projects) ? projects : [], areas: Array.isArray(areas) ? areas : [], whole: false, computer: null, area: null, rights: NONE, confirms: [] });
/** The one person of the page: whoever runs it, looking from no device that is known. Nobody when the settings name no such person. */
export function runnerSeer(people: Iterable<Person>): Seer {
  const runner = [...people].find(({ runsThePage }) => runsThePage === true);
  return runner ? seer({ ...seerOf(runner), whole: true }) : stranger();
}
/** Whether what stands under this name is theirs: to read, to take back, and to change. */
export const isOwn = (who: Seer, person: string): boolean => who.whole === true || who.name === person;
/** The name under which "not now" stands for a question: whom it waits for, where the page is one person's. */
export const whoseOf = (who: Seer, { for: whose }: { for?: string | null }): string => (who.whole === true ? whose ?? who.name : who.name) ?? '';
export const stranger = (): Seer => seer({ name: null, runsThePage: false, projects: [], areas: [], whole: false, computer: null, area: null, rights: NONE, confirms: [] });
/** A computer that the settings name asks for the agents that work there. */
export const computerSeer = ({ name, area, rights, confirms }: Computer): Seer => seer({ name: null, runsThePage: false, projects: [], areas: [], whole: false, computer: name, area, rights, confirms });
/** The desk itself, by its own name, when it has something to say of itself. It sends an alarm to whoever runs the page, and nothing else is open to it. */
export const deskSeer = (name: string, area: string): Seer => computerSeer({ name, area, rights: new Set<Right>(['alarms']), confirms: [] });
export const isComputer = (who: Seer): who is Seer & { computer: string } => who.computer !== null;
/** Whether something of this area is there for a computer. Of another area it learns nothing, not even that there is something. */
export const isOfArea = (who: Seer, area: string): who is Seer & { computer: string } => isComputer(who) && who.area !== null && who.area === area;

/** Whether the settings let this computer do that. Whatever they do not name is not allowed. */
export const hasRight = (who: Seer, right: Right): who is Seer & { computer: string } => isComputer(who) && who.rights.has(right) === true;
/** Whether this computer may carry out a consent of this area, which is not its own. */
export const mayConfirm = (who: Seer, area: string): who is Seer & { computer: string } => isComputer(who) && who.area !== area && who.confirms.includes(area) === true;

/** Two areas may each have a project of one name, so a person sees a question only where both are open to them. */
export const maySee = (who: Seer, { area, project }: { area: string; project: string }) => who.name !== null && who.areas.includes(area) && (who.runsThePage || who.projects.includes(project));
/** Whether a question is there for whoever asks: for a computer by its area, for a person by what is open to them. */
export const isThereFor = (who: Seer, { area, project }: { area: string; project: string }) => isComputer(who) ? isOfArea(who, area) : maySee(who, { area, project });
export const mayAnswer = (who: Seer, { area, project, kind, for: whose }: { area: string; project: string; kind: string; for?: string | null }) => maySee(who, { area, project }) && (who.whole === true || isFor({ kind, for: whose }, who.name));
