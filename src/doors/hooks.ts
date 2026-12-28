/** The programs that run agents, and the moments at which they ask the plugin. */
export const HOSTS = ['claude', 'codex', 'copilot'] as const;
export const MOMENTS = ['start', 'child', 'end'] as const;
type Host = (typeof HOSTS)[number];
type Moment = (typeof MOMENTS)[number];

const EVENTS = { start: 'SessionStart', child: 'SubagentStart' } as const;

/** What such a program takes as an answer, on one line. Without a text it is empty, which says that all is well. */
export function answerTo(host: Host, moment: Moment, text: string): string {
  if (text === '') return '{}';
  if (moment === 'end') return JSON.stringify({ decision: 'block', reason: text });
  return JSON.stringify(host === 'copilot' ? { additionalContext: text } : { hookSpecificOutput: { hookEventName: EVENTS[moment], additionalContext: text } });
}

/** Whether this start comes after the memory of the agent was cut short. Claude Code and Codex say so; Copilot says nothing of it. */
export function isAfterCompaction(event: string): boolean {
  try { return (JSON.parse(event) as { source?: unknown } | null)?.source === 'compact'; } catch (error) { if (error instanceof SyntaxError) return false; throw error; }
}

/** What the turn ends with, by what the program that runs the agent says of it. Null: Copilot does not say it. A turn that was sent back once is left alone, and so is an event that nobody can read. */
export function lastWords(event: string): string | null | 'say nothing' {
  let said: unknown;
  try { said = JSON.parse(event); } catch { return 'say nothing'; }
  if (typeof said !== 'object' || said === null) return 'say nothing';
  const { stop_hook_active: again, last_assistant_message: last } = said as { stop_hook_active?: unknown; last_assistant_message?: unknown };
  if (again === false) return typeof last === 'string' ? last : null;
  return 'say nothing';
}
