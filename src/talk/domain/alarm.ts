/** Something that is wrong, as an agent or a program said it on this computer. The same name from there means the same thing until it is over. `at`: when it was said first. */
export type Alarm = { on: string; name: string; area: string; from: string; since: string; text: string; night: boolean; at: string; over: string | null };
export type Said = Omit<Alarm, 'at' | 'over'>;
export type AlarmLine =
  | ({ kind: 'alarm'; at: string } & Said)
  | { kind: 'over'; at: string; on: string; name: string };

/** What is wrong under this name on this computer now, or null. */
export const standing = (alarms: readonly Alarm[], { on, name }: Pick<Alarm, 'on' | 'name'>): Alarm | null => alarms.findLast((one) => one.on === on && one.name === name && one.over === null) ?? null;
/** Newer words take the place of those before, and it stays the same alarm. */
export function afterAlarm(alarms: readonly Alarm[], line: AlarmLine): readonly Alarm[] {
  const before = standing(alarms, line);
  if (line.kind === 'over') return alarms.map((one) => one === before ? { ...one, over: line.at } : one);
  const { kind: _, ...said } = line;
  return before ? alarms.map((one) => one === before ? { ...said, at: one.at, over: null } : one) : [...alarms, { ...said, over: null }];
}
/** Its name for the page. Once it is over, whoever has read it has something new to read. */
export const idOf = ({ on, name, at }: Alarm) => ['alarm', on, name, at].join(' ');
export const newsOf = (one: Alarm) => one.over === null ? idOf(one) : [idOf(one), 'over'].join(' ');
