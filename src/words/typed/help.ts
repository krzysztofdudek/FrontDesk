type Line = readonly [string, string];
/** Every command, in the order in which an agent needs them. */
const COMMANDS: readonly Line[] = [
  ['help', 'this text'],
  ['help agents', 'when to ask a person here, and how, in a few sentences'],
  ['template <kind>', 'the fields of a question, to fill in: decision, consent or steps'],
  ['ask <file | ->', 'asks, and prints the number at once; --project <name> when no lead asks, and --check to try without asking'],
  ['change <number> <file | ->', 'puts another wording in the place of the one that waits'],
  ['withdraw <number>', 'takes a question back: --why "...", and --quotes "..." when the owner settled it in a chat'],
  ['close <number> --cites <number>', 'closes a question that was answered before, at the one that you cite; for the coordinator alone'],
  ['list', 'what waits of your project or thread, and how; --all for every project, --json for a script'],
  ['answers --since <when> --json', 'every answer of this area that came or ended since then, with its signature, for a program that checks it by itself'],
  ['wait <number>', 'ends when the question is answered or withdrawn, and says what show says; for a session outside T3'],
  ['show <number>', 'a question with the answers to it, and whether the signature is theirs; --proof prints the signed answer alone'],
  ['use <number> --for "..."', 'just before the one act that it orders. A text: --text <file | ->, and --file <path> for each file that goes with it. A choice: --pick <letter>. A consent of another area: --place and --to as well, exactly as it was asked. --words-read once it has printed what stands beside the answer'],
  ['done <number>', 'the act was done, said on the computer that heard YES; --unknown when nobody can tell'],
  ['reply <number> "..."', 'answers them beside their answer; it calls nobody'],
  ['find <words>', 'older questions with their answers; --before <number> goes on'],
  ['files <number> <folder>', 'brings the files of a question and of its answers'],
  ['say <file | ->', 'puts a text into the conversation; for the coordinator alone'],
  ['alarm <name> --since <when>', 'something is broken, and is no question: the text comes in by itself, its first line is what they read. The same name calls once. --night calls at night too, --from "..." says who tells it when it is not your thread'],
  ['alarm <name> --over', 'it is no longer broken; it calls nobody'],
  ['release <letter>', 'lets a letter such as 141/2 go out again; only after you have seen in the thread that it is not there'],
  ['trust <20 digits>', 'lets the first key of a person count on this computer: --person "..."; --key <file> when the desk has not told of it'],
  ['first-key', 'on the computer of the desk: eight digits by which the first key of whoever runs the page comes in, and until when; --again takes all their keys away first'],
  ['distrust <20 digits>', 'says whose key that is; with their own words, --quotes "...", it ends on this computer for good, the last one too'],
  ['status', 'where the questions of this computer go, and what is wrong when they go nowhere'],
  ['doubts', 'which answers this computer does not take for theirs, since when and what to do; it ends with 0 only when there is nothing. --settled <letter> --why "..." takes one off the list, once somebody has found out what it was'],
  ['setup --desk <address> --name <name>', 'sets this computer up for the first time: which desk is its own, and its key; it says what comes next. For whoever installs Front Desk'],
  ['setup <folder> --person <name>', 'then, on the computer of the desk, the settings of the desk; --computer <name>=<key>@<area> for each other computer, as that one printed it, --port <port>'],
  ['go-back <copies> <folder>', 'on a new computer, after that of the desk is lost: makes the desk out of the last good copy; --name <name of the computer of the desk>, and --keys <digits> or --keys none for the keys that stay. Without --keys it only says what lies there. For whoever installs Front Desk'],
  ['key', 'makes the key of this computer when it has none, and prints what the desk has to know of it'],
  ['hook', 'what the plugin asks when a session, a helper or the end of a turn comes: start, child or end, and then claude, codex or copilot'],
];
const width = Math.max(...COMMANDS.map(([name]) => name.length)) + 2;
export const HELP = `front-desk: questions to a person, on their page instead of in the chat.

${COMMANDS.map(([name, does]) => `  front-desk ${name.padEnd(width)}${does}`).join('\n')}

How it ends, for a script:
  0   yes, or done
  1   no
  2   mend what you typed; nothing was sent
  3   there is no desk, it is silent, or it does not know this computer: ask in the chat
  4   nobody knows whether it arrived or was done: type the same again, it never counts twice
  5   this computer is not set up right: ask in the chat, and tell the owner what it says
  70  a fault of this program`;
export const notKnown = (name: string) => `There is no "front-desk ${name}". What there is: front-desk help`;
export const tooMuch = (name: string, word: string) => `"front-desk ${name}" takes no "${word}". Nothing was done. How it is typed: front-desk help`;
export const NO_HOOK = 'It is typed as: front-desk hook, then start, child or end, then claude, codex or copilot. The plugin does it; nobody else has to.';
