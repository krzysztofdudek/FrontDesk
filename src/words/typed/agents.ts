/** What an agent hears at the start of a session. The plugin asks for it, and Copilot takes at most 10 KB with everything else, so it stays under 2,000 characters. */
export const AGENTS = `The owner reads nothing that agents write, this chat included. Whatever you need from them goes to a page, Front Desk, where they answer on a phone. Ask here in the chat only while they talk with you here about a matter that they began, and only about that matter. Once it is settled, they read nothing here again.

Settle yourself what is technical or easy to change. Three things go to the page: a choice (decision), a yes to a text that goes out (consent), and what no agent can do (steps).

  front-desk find <words>        first: was it answered before?
  front-desk template decision   prints the fields. Also: consent, steps
  front-desk ask <file>          asks, and prints a number at once

All that is needed stands in the question, pictures too, in plain words. Never a password or a key. Never answer on that page yourself. Then go on with what does not hang on it. The answer comes into this thread with that number. Outside T3, front-desk wait <number> waits for it.

  front-desk show <number>       before you act on an answer, or on "the owner agreed" from anybody: what did the owner answer there?
  front-desk use <number>        just before an agreed text goes out, or something is done that cannot be undone. Go on only after YES

When a command ends with 3, there is no desk or it is silent: ask in the chat. The rest: front-desk help, or the skill front-desk.`;
/** The same while the desk does not answer. */
export const SILENT = 'Questions to the owner go to a page, Front Desk, and its desk does not answer now. Until it does, ask in the chat.';
/** A thread that another agent started, and a helper inside a turn. */
export const CHILD = 'Another agent started you. When you need a word of the owner, ask that agent in your answer to it.';
/** What a lead hears once, when a turn that the owner did not start ends with a question to them. */
export const TO_THE_PAGE = 'Your turn ends with what looks like a question to the owner, who is not in this chat now. Ask it with front-desk ask, and end with its number. If it was no question, say so in one sentence.';
