# Front Desk: architecture

For whoever builds Front Desk. [The design](<design.md>) says what a person sees. This page says how the program is built, and which rules in `.lawcheck/` keep it so. What has no code yet says **(not built yet)**.

The names are those of the design. Hanna Wilk answers. Front Desk runs on Attic, her computer that is always on. Her agents work on Attic and on Studio. Returns portal is one of her projects. Halden is an area kept apart on the same desk, with a computer of its own, Mill.

## 1. What runs where

```
 Hanna's phone            Attic                                 Studio, and every computer with agents
   the page  --https-->  the network's own program
                           |  (certificate, renewed by itself,
                           |   writes from where a call comes)
                           v 127.0.0.1                             an agent types: front-desk ask
                         the desk  <------ signed calls ---------  the command
                           |  |                                    the carrier --> the thread of that agent
                           |  runs: Engine Room
                         files under one folder
```

| Piece | Where | What it does |
|---|---|---|
| **The page** | the browser | draws, keeps drafts, sends what somebody pressed |
| **The desk** | one computer | says for whom the page opens, keeps questions, answers and the talk, and calls people |
| **The command** `front-desk` | every computer where agents work | asks, takes back, finds, and says whether an answer lets an agent act |
| **The carrier** | the same | brings an answer into the thread that asked, once |
| **The plugin** | the program that runs the agents | tells an agent at the start of a session that there is a page |
| **The copier** | the one computer that the settings name for it | fetches the whole desk once a day, and makes a desk out of such a copy (part 9) |

Attic has all but the copier, with desk and carrier as one service. Studio runs its copier beside the carrier.

It is TypeScript that Node 24 runs without a build, and plain JavaScript for the page. A browser gets the file of the repository, byte for byte. There is no package from outside.

**The computers believe the desk.** What the desk gives out as an answer is one, and no computer asks for a proof. So all that keeps an answer Hanna's own stands before the desk: who is in the network, and the two refusals of part 6. What a computer still checks is that the answer belongs to the very words that were asked, and that it has not ordered its one act yet.

## 2. A question, and its answer

### Asking

1. An agent fills in the fields that `front-desk template <kind>` prints. There are three kinds: a decision with two to four options, a consent to an exact text, and steps that only the person can do.
2. `front-desk ask <file>` checks the fields, signs the call with the computer's key and prints a number at once; `--check` only tries it.
3. The desk checks the same fields with the same file, `src/questions/forms/wire.ts`. A field missing or one more is refused by its name.
4. The desk writes the question into its journal, with its number and its print, and calls the person when work stands still.
5. The command works the print out again from the reply and writes it into `asked.jsonl` with number and thread. A print that does not fit is a fault, said aloud.

**Nothing is asked twice.** Every call that changes something carries an `id` that the computer made up. When the answer to a call was lost, the same call goes again and gets the first answer. The question whether the desk is up, which anybody may ask and which changes nothing, goes twice too where nothing comes, each try with its own five seconds, but once for what an agent hears at the start of a session. The same open question of the same thread gets its old number, and a thread that another agent started is told to ask that agent. `change` goes on only when the desk shows the number that was typed, of this desk: else the change would be written down under another one, and the old answer would go on counting.

**What may stand in a question.** The code refuses what holds for everybody: a limit that is passed (400 characters for what a choice leads to, 200,000 for a text to agree to), a password or a key, a character that nobody sees or that turns the direction of a text. What depends on a language or a house stands in `wording.json` beside `computer.json`: patterns, each with the sentence that the agent hears. A bad file is said aloud, and the question goes out.

**A question changes in its place.** `change` puts a new wording under the same number, with a new print, and calls the person again. An answer to the old wording that arrives later is refused. `withdraw` takes a question back, and is refused when an answer is already here. With `quotes` it holds the words by which the person settled the matter in a chat.

**Only the asker may do either:** the same computer, from the same thread or the one that took its place. The coordinator may close a question that was answered before, and the asker gets a letter that says why. The person can still answer it.

### Answering

1. The page gets the question through a view and draws from that object.
2. Hanna presses an answer. The page sends the question as it was drawn, with its print, the pick, the words, the files, and a name of its own for this answer. It says nothing of who, when or for how much: a field for that is refused.
3. The desk asks first whether the page opens for this call (part 6). Then it works out the print of the question that came and looks whether that one still holds, whether the pick is one that this question has, and that words beside a final answer pick nothing.
4. **The desk builds the text of the answer** in `src/shared/both/text.js`: with the name of whoever runs the page, its own hour, `"key": "none"`, and for a consent the sum of all that goes out, which it makes itself. It writes that down as `kept`. For ten seconds "Take back" ends it there. After a restart that same moment counts. Then it is a letter.

**The desk knows an answer again** by the name that the page gave it. A phone that never heard the reply sends the same one and gets the first reply. The same name with another question or another print is refused as `bad-call`. While one is `kept`, a second is refused. A later one is a new letter that says which it replaces.

**No hour says which answer is the later one.** The place in the journal does, for a clock may be set back. Only a changed print or a question that is gone makes an answer old, so one that waited on a phone without a network counts when it arrives.

**One person answers.** Whatever comes from the page is the word of whoever runs it. An answer, a mark "read" or a file under another name, from the time when others had a page of their own, is found by the name that stands in it, and she can take that answer back and change it. A question that waits for somebody else waits for her.

### The letter

These travel as letters: an answer (`141/2` is the second to question 141); the news that one was taken back, or that a question was put off or closed; and for the coordinator words (`W12`) and the news of a question, `Q141`. `src/shared/domain/letter.ts` alone says how far one has come:

| State | When | What the person reads |
|---|---|---|
| `waits` | the ten seconds are over | after a while: nobody has read it, and why |
| `begun`, with the thread | the carrier is about to write it into the thread | the same |
| `ended` | it stands in the thread | "In the thread of Returns portal since 10:33" |
| `read` (not built yet) | the thread began to work on it | nothing |
| `lost` | no thread is open for it | "Nobody has read your answer yet", with a way to the coordinator |

1. The carrier asks the desk for letters to the threads of its computer. A letter goes to the thread that asked. When that one is closed it goes to the newest open thread with the same title in the same project of T3, but only when the title ends as `lasting` in `computer.json` says. Any other closed thread is `lost`.
2. It holds the answer against what was asked (below), and tells the desk `begun`. Whoever says it second is refused and hears who has the letter.
3. It writes the mark and the sum of the text into `asked.jsonl`, and the thread into `brought.jsonl`, so that a desk that lost its folder cannot bring the same words again, under another mark or into the next thread of the coordinator. For a letter of version 0.1.0, which wrote down no thread, it looks into all threads. Then it writes the letter into the thread. The first line holds the mark, `[front-desk 141/2]`. Then come the question, the answer word for word, and what to do next.
4. It tells the desk `ended`.

**A letter comes once.** Whoever finds one `begun` looks for it in that thread first, by its mark and by the text in it: a desk that lost its folder counts from the first mark again, and an old `W1` in the thread is another letter. Only when it is still missing after two minutes does the carrier write it again. `front-desk release` lets one go that nobody can settle, after somebody has looked.

**One letter at a time, answers before words,** and none into a thread that waits for an input.

**An answer still waiting can be taken back,** and no letter goes. After `begun` the thread gets that news.

**Without such threads** an agent types `front-desk wait 141`. It ends with the same letter, and says `begun` and `ended` like a carrier. So do `show` and `use` there, for a question that was asked outside every thread: whoever typed them has read the answer. In a thread they say nothing of it, for the carrier brings the letter.

### Acting

| The agent types | What this computer does |
|---|---|
| `show 141` | fetches the answer, holds it against what was asked (below), and says yes or no with the reason. What words of the talk count for, part 14 says. The technical details stand under the question, and like its text only when it reads as it was asked |
| `find <words>` | hands on what the desk finds in this area: questions, each with the answer that holds, its mark before it. It judges nothing |
| `use 141 --pick A`, or for a consent `--text` and a `--file` for each file | the same, and has the desk use the answer up. No, when another choice was picked, when anything else is about to go out, or when words or files stand beside the pick: it prints them, and only then `--words-read` counts, for this very answer |
| `done 141`, or `--unknown` | says that the act is done, or that nobody can tell. Refused before anybody has begun. Only the computer that took the answer can say "done"; the asker can say `--unknown` for it |
| `use 144 --text … --place … --to … --file …` | the same, for a consent of another area (part 5) |

**The check:**

1. The text has its form, and desk and area are those in `computer.json`.
2. The print of the question in the letter is worked out again and is the one in the text.
3. On the computer that asked, the question is the one that was asked there, and no later answer to it is known.
4. A consent carries the sum of all that goes out. `use` makes that sum anew from what is about to go out.
5. The answer is not one of a copy to which the desk went back (part 9).

An answer that was signed by a version up to 0.1.8 is checked in the same way. Nobody looks at its signature any more, and one that a computer did not take then for that reason counts now.

**One consent orders one act,** on whichever computer. `use` checks first, then writes the use down here with the `id` of its call, then has the desk write it, and only then says yes. A lock lets one at a time through. From then on nobody can take the answer back, and a second one hears no and who has it, even when the desk has forgotten the first. A yes that was lost comes again when the same thread types the same, unless the person has tried to stop it meanwhile. A yes that was heard never comes again.

**The command ends with** 0 for yes and 1 for no. With 3 there is no desk or a silent one, so the agent asks in the chat. With 4 nobody knows whether the call arrived, so it types the same again. `front-desk help` has the rest. Nothing but 0 is a yes.

## 3. The parts of the program

An area owns all its layers. The path of a file says its type.

| Area | What it knows | May use, beside `shared` |
|---|---|---|
| `words` | the English sentences, what stands in braces | |
| `people` | who runs the page, the computers and their keys, **who may see what**, for whom the page opens | |
| `served` | the list of all files that the page consists of, with their headers | |
| `questions` | a question and what became of it; the form of all that goes between a desk and a computer | `people` |
| `answers` | the ten seconds, the letter of an answer, using it up, "not now" | `questions`, `people` |
| `talk` | words to and from the coordinator, alarms | `people` |
| `computers` | what Engine Room says, pause and rent | `people` |
| `calls` | whom to call, when, with which sentence | `people`, `words` |
| `asking` | the computer that asks and acts: which desk is its own, its threads, what it asked and saw | `people`, `questions` |
| `copies` | of what a copy of the desk consists, when it is whole, which ones stay, what going back to one writes | `people`, `questions` |

Five things are put together in `src/apps/`:

| Program | From |
|---|---|
| the desk | all areas but `asking` |
| the page's files | `served`, `words` |
| the carrier | `asking`, `people`, `questions` |
| the command | the same, and `copies` |
| the copier | `copies`, `asking`, `people`, `questions`, `answers`, `talk` |

The copier alone opens a folder with everything in it away from the desk. So the carrier still holds no `answers` and no `talk`. `front-desk go-back` and the service of the named computer start it, and nothing else does.

The layers of an area are `domain/`, `forms/`, `ports/`, `acts/`, `views/`, `adapters/` and `offers.ts`. `src/careful/` holds the one way to start a program, to change a file, to ask another computer and to listen. `src/shared/domain/place.ts` alone says where the files of a computer lie (part 9), and a sentence with a path in it is given that path (`place-in-one-file`).

The port `threads` reads the database of T3, the program in which the agents have their threads. A carrier that cannot read it says so, on the page and in `front-desk status`, and no letter counts as sent.

**What the command says** stands in `src/words/typed/`; the page serves the folder `src/words/sentences/` whole.

### The plugin

It holds no text and no rule. One script calls `front-desk hook <moment> <program>` and hands on what that prints.

| Moment | What the agent hears |
|---|---|
| a session starts | under 2,000 characters: when to ask on the page, how, and what to check before acting |
| a helper, or a thread that another agent started, begins | ask whoever started you |
| a turn ends | when a lead's turn that nobody typed ends with a question to the person: ask it on the page. Once for each turn. A talk that the person began stays in the chat |

After seven seconds the script lets go, before the ten that each program gives a hook, and ends the command with all that it started: the command runs as a process group of its own and says its number first, which Bash 3.2 can do. A command that answered is not touched. Without the command or `computer.json` there is silence. A command that says nothing in that time is told in one sentence, which says to type `front-desk status` and to ask on the page when it ends with 0. A broken hook lets the turn end.

Its skill `front-desk` says how to write a question that can be answered on a phone. Claude Code, Codex and Copilot come first, then Cursor and Antigravity (not built yet).

A part of the skill says how a question of Whycheck comes to the page, and its answer into the repository (design, part 10). The text at the start of a session says nothing of it: the words in `AGENTS.md` of that repository send the agent to the skill.

## 4. The page

| Folder | What it holds |
|---|---|
| `src/page/state/` | what is shown and allowed, as data. An event goes in; the next state and what the page wants come out |
| `src/page/state/ordinary/` | answering what can be taken back. One file in it, `read-words.js`, reads a letter or a choice out of words |
| `src/page/state/final/` | what cannot be undone, and consents |
| `src/page/state/question.js` | the one file that uses both folders. A question that does not say that it can be taken back goes to `final/` |
| `src/page/draw/` | describes the screen as plain objects: a tag, its attributes, its children |
| `src/page/device/` | one file for each thing a browser offers |
| `src/page/start.js` | joins the three. `first.js`, which says that the page did not load, and `worker.js` run alone |

**What an agent wrote is only text.** A drawing is an object, and `screen.js` turns a child that is a text into a text node. It sets no attribute by a name that came. `draw/prose.js` alone makes headings, lists, tables and bold. An address passes only as `https`, and opens outside. A page to click is a file in a frame with `sandbox`, answered with a policy that lets it load nothing, and never let into the origin of this page.

The page's own policy says the same to the browser, and that no other page may show this one in a frame. It loads from and speaks to its own desk alone. It ends with `require-trusted-types-for 'script'; trusted-types worker`. Only `notices.js` may make a policy, and that gives back `/worker.js` alone, for Chrome starts no worker without one.

**The worker** only shows what a call brought and opens the page. A message that it cannot read still shows that something waits.

**A question that is read must not move.** Nothing on the page opens or presses by itself.

**Of a long talk only what changed goes to the page.** The desk sends the talk in parts of about sixteen entries. The page names those that it has, each by its sum, and the desk leaves them out. When one is missing after all, the page asks once for everything.

**What was pressed is kept before it is sent.** The page writes the answer with its name into the memory of the device, sends it, and takes it out when the desk has replied. Without a network it waits there and goes out with the next opening. The entry has the shape that the page of 0.1.8 reads, but for the proof, so that one can go on with it after a way back.

**A question that is over is asked for by its name.** The page's ordinary look carries `about`, the name of the question that was touched or stands open. When that one no longer waits and the person may see it, the desk answers with `over`, the question as it read, and puts its end among `ended`, however long ago it was.

**The page knows no person and no key.** It names the device only by the place where it is called. What 0.1.8 kept there of a device and a key stays where it is, and nobody reads it.

**A phone keeps what it was installed with:** the addresses of the manifest, the icons and the worker, and the manifest's `id` (`installed-for-good`).

**Letters and pictures** are known by name (`pictures-and-fonts`), because no rule can read them. `node test/icons.mjs` draws the icons from `docs/icon.svg`.

## 5. Who may see what

`src/people/domain/may.ts` is the only file that says it. Out of a person or a computer it makes a `Seer`, and nobody else can make one.

- **Whatever leaves the server is made by a view,** and a view takes a `Seer` first (`view-is-for-somebody`). Whatever reads the book of questions or answers takes one too (`book-is-read-for-somebody`).
- **What somebody may not see is not there.** No count includes it, and asking for it gets the answer of something that never was.
- **Every door stands in `src/doors/list.ts`,** with who may ask: `page`, for which part 6 says whether it opens; `computer`, by its key; and `anybody`, for `/health` alone, which says the hour and nothing else.

**A computer** signs each call with its own key, over the door, the moment and the bytes. The desk knows it by the public half in its settings and takes nothing that is over five minutes old. It can never answer. Four things only a computer may do that the settings name for each of them:

- send an alarm;
- take a consent of another area, and fetch all answers of its own;
- fetch the copy of the whole desk.

**The copy goes past every wall between the areas,** so it has a wall of its own. `"copies": "Studio"` in `desk.json` gives one computer the right `copies`. A name that is not among the computers, a list, or the field in the settings of a computer alone: the service does not start. Each view in `src/copies/views/` is one choice, `hasRight(who, 'copies') ? … : null`, and takes what reads the journals, not what was read. So nobody else gets a byte or makes the desk read one (`view-is-for-somebody`). Any other computer hears `not-yours`, and a piece is not there for it.

### Areas on one desk

An area is work kept apart. **It comes from the computer that asks:** the settings name one beside each computer's key. No call names an area, and a key without one is refused. The area stands in the question, in its print and in the text of the answer.

| Who | sees of an area |
|---|---|
| a computer of it | its questions, answers, files and letters |
| the computer named under `copies` | everything, of every area, in the copy. In every other call it sees its own area alone |
| a computer of another | nothing. Where the settings allow it, `use` can take one consent |
| the coordinator of an area | the news of its questions |
| whoever opens the page | the areas in the settings for whoever runs it, as a rule all. The first is the page's own, with the talk. A question of any other says whose it is, and a notification of it only that |
| whoever runs the desk's computer | everything: there is one store |

**A gap must not tell either.** Each area counts its questions in a row of its own, from a number in the settings. **No number is given out twice:** `nextFor` in `src/questions/domain/book.ts` looks whether another area has the next one. If so, `ask` refuses with `full`, the word for a row that has reached the next one, so the computer learns nothing of the other area. The desk says it in its log at the start, with the line of `desk.json`. A file counts as here only for whoever may see it or brought it, or its sum alone would fetch it.

**What is written into a repository is outside this wall:** whoever has the repository reads it, of whatever area. So an answer goes into one only where one area alone works. No computer can find that out, for it hears nothing of another area. Whoever knows them all says it in the repository.

**`use` from another area is told** the text, the place, the recipient and the files, letter for letter. When one is missing or does not fit, the answer is that of a number that never was. When all fit, a no has its reason: refused, taken back or begun; the words of a refusal stay. A yes comes with the whole text of the answer, with the person's words and the names of added files. What is in those, only the asker can say. The computer checks it before it takes this very answer. The settings name only a computer on which that area may be read.

**What this does not stop.** The page shows the questions of every area, and whoever opens it answers in all of them. So between the areas the keys of the computers hold the wall for every call, and the list of part 6 alone holds it for the page.

### What is missing

**Missing, unknown or misspelt means closed.** A settings field is named so that `true` opens, and nothing else does. In the code a field that closes, such as `removed`, is asked in one shape only, `=== false` (`missing-means-closed`).

| Missing | What follows |
|---|---|
| the list of who must not see the page, on a desk with several areas | the page opens for nobody |
| the address of a device, while that list names one | this call finds no page |
| the `Origin` of a call that asks or changes something | the same |
| an entry of that list that can be read | the service does not start, and says which line |
| the list of projects of whoever runs the page | the page shows nothing |
| a consent that names nobody | it waits for the person who runs the page, and is refused when the area is not open to them |
| whether a question can be undone | its answer orders one act, once, and words pick nothing. Only `permanent === false` takes it out |
| the area of a computer in the desk's settings | its calls are refused |
| `copies` in `desk.json` or in `computer.json` | no computer gets a copy, or this one fetches none |
| `coordinator` in `computer.json` | this computer takes no words and brings no talk |
| `"talks": true` in `computer.json` | this computer names no thread, reads none for the page, and takes words for its coordinator alone (part 14) |
| `"yes_everywhere": true` in `computer.json` | agents read that the person's words from the page and through Maya are no yes for a client's systems, and words from Maya none to a text that goes out |
| the words about Whycheck in `AGENTS.md` of a repository | its questions stay in the chat. The agent keeps to this, and no code does |
| a part of the desk's settings, or it cannot be read | the service does not start, and says which line |
| which place of this computer's files counts, for both hold settings or nobody can look (part 9) | nothing is asked, brought or used here, and the service does not start |

### `computer.json`

`~/.oma/front-desk/config/computer.json` says where the questions of this computer go. `front-desk setup` writes it where there is none, from what somebody types there, and `desk.json` of a new desk from it. After that only `setup` changes `desk.json`, and the program reads both.

```json
{ "form": 1,
  "server": { "address": "https://desk.example.com", "key_file": "~/.oma/front-desk/data/computer/key" },
  "desk": "attic", "area": "Home", "name": "Studio", "lasting": " lead", "coordinator": "All projects lead" }
```

No file, or no `server`: this computer has no desk, and questions stay in the chat. A bad file is never taken for a missing one. An unknown field is a warning in `front-desk status`. **Desk and area come from this file alone,** so an answer of another desk counts nowhere here. So does `coordinator`, on its computer the title of the thread that coordinates the area: a desk names no thread whose talk it wants to read. `"yes_everywhere": true`, and no other value, has agents read that the person's words from the page and through Maya are a yes there (design, "What the words count for"). Only the texts at the start of a session, in the letter that brings words, in `show` of words and in the refusal of `use` for words read it; no act, no door and not the desk does. `network` and `pages`, from before, are known fields that nobody reads, and `setup` leaves them where they stand.

`copies` is the folder for the copies, as a whole path or from `~/` on, such as `"copies": "/srv/copies/front-desk"`. A service that runs the desk itself fetches none, for the copy would lie beside what it is a copy of.

### `front-desk setup` typed again

- **It compares fields and no text:** for `computer.json` those that the line can say, for `desk.json` the person, the port, and key and area of each computer that the line names. A port that the line does not say is neither compared nor changed. What stands there besides is neither compared nor changed. A path counts by where it leads (part 9).
- **One function decides,** `src/people/forms/desk.ts`: out of the text and the line it makes `same`, `differs` with a list, `needs` with the missing line, or the new text with a list of what changed. The act only reads, asks it and writes. The new text goes through `readDesk` before it is written, so what no desk would open is never there.
- **A new area** goes to the end of `areas`, for the first one is that of the page. Its `first` is 100,000 above the highest there. No `coordinator` and no right comes with it. `no_page_for` changes only as `--no-page-for` says: without `--exactly` addresses are added; where it is missing, `setup` says that the page opens for nobody until it stands there.
- **Two walls need a line by hand first:** when `copies` names a computer, for that one would read the new area too, and when whoever runs the page has a list of areas without this one.
- **`--exactly`** keeps the computer of the desk itself, by the name in `computer.json`, though the line never names it. It takes out no computer to which `confirms`, `answers`, `alarms`, `first_keys`, `copies` or a `coordinator` points, and changes no `runs_the_page` and no area.
- **A second folder** is refused as long as `beside.json` names another one with a `desk.json` in it, or one into which nobody can look.

## 6. For whom the page opens

Whoever is in the network opens the page, and what is pressed there stands as Hanna's word. Two are refused: a page from elsewhere, and a computer that the settings name. **One pure file says it, `src/people/domain/opens.ts`,** and `src/doors/http.ts` asks it at every door of the page (`doors-in-one-list`, `missing-means-closed`).

| What it is told | From where |
|---|---|
| the address of the desk | `desk.json`, as it stands there |
| `no_page_for`, or `null` where the field is missing | `desk.json`, each entry as an address |
| how many areas the desk has | `desk.json` |
| the method, `X-Forwarded-For` and `Origin` of this call | the head of the call. No other file reads these two headers (`decided-in-one-place`) |

It says one of four words, in this order:

1. `no-list`: there is no list, and more than one area.
2. `no-address`: the list has an entry, and the call has no address that counts.
3. `refused`: the list names that address.
4. `refused`: the call is no `GET` or `HEAD`, and `origin === address` does not hold. A missing `Origin` is none.
5. `open`: everything else.

**All but `open` look the same from outside:** the bytes of a door that never was, before a body is read. So `Hears` can reply to the head of a call alone. That holds for the page, each of its files, its doors and `/clicked/`.

**Every door that gives out data asks by `POST`,** so each of them asks for the `Origin` too. A `GET` gets the files of the page, which say nothing, and a page to click under an address that opens once.

- **The browser writes `Origin`,** and no script can. A page of a stranger sends its own or `null`, and a foreign name that was turned to this desk sends that name. The page's own calls set no `mode`: with `same-origin` beside `no-referrer`, WebKit says `null` for them too.
- **What shares the name and the port shares the `Origin`.** So nothing else may be served there, under whatever path.
- **`Host` is not asked,** for a web server may write its own. Only for a computer alone it has to be `localhost:<port>` (part 10).

**The address of the device** is the last entry of all `X-Forwarded-For` of the call together, for the program in front writes its own at the end. What stands before it came from the device. The door hands on the whole text, and one place takes the last entry, `.split(',').at(-1)`.

- **Addresses are compared, not their spelling.** IPv4 is four numbers from 0 to 255 without a leading zero. Everything else goes through `URL.parse` as a host in brackets, which gives each IPv6 address one spelling, and an IPv4 address inside an IPv6 one counts as that IPv4 address.
- **No address that counts:** none at all, an empty last entry, one with a port, a bracket, a range or a zone, and one of the loopback, which is `::1` and every IPv4 address that begins with 127, for then a second program in front has hidden the device.
- **An entry of the list is read by the same function** at the start. One that is no such address stops the start with its line, and so does a list in the settings of a computer alone.

**What `front-desk status` says,** on the desk's own computer and nowhere else. The desk knows which one that is by the name in the `computer.json` beside it. Only in the reply to `status` for that computer stand two fields that may be missing:

| Field | When | The end |
|---|---|---|
| `page: "no-list"` or `"no-address"` | the first as long as it holds. The second when the last call for the page had no address that counts; the next one with an address ends it, and so do ten minutes without another such call | 5 |
| `opens_on`, a list of `{ "computer", "area", "from" }` | the list names somebody, and a computer of another area than the page's own last called from an address that is not in it | as ever |

The desk keeps the last address of each computer in its memory alone. It writes it into no file and no log, and tells it to nobody else. The log of the service has the first field, once at each change.

**What this does not stop:**

- Whoever is in the network and not in the list can answer: a program too, and an agent on such a computer. With part 14 they can also order every agent whose computer has `"talks": true`, and read what it says.
- A container without an address of its own comes under that of its computer, and a program on the desk's own computer can write any address.
- A script that ran as part of this page could press every button. Before it stand `only-text-is-drawn`, the policy of the page and the frame of a page to click, and nothing behind them. So no door may ever answer with a text of an agent that a browser takes for a page of the desk: such a thing goes out under `/clicked/`, with its `sandbox`, or as plain bytes.

## 7. Keys

| Key | Where its private half lies | What it opens | Where the public half lies | How it is taken away |
|---|---|---|---|---|
| **a computer** | a file for one account | its calls to the desk | the desk's settings | taking it out of the settings |
| **the calls** | a file for one account | asks the services to wake a phone | with each service | a new one; each device then subscribes again |

Only `src/shared/adapters/computer-key/` and `src/calls/adapters/push/` make or use a private key (`one-way-out`). A person has none.

**`desk.json` counts from the next start on,** all of it: areas, rights, computers, the port, the list, and the address too. After another address each `computer.json` names the new one, and each device opens the page there and turns its notifications on anew.

**What is left of the keys of persons** in the files of a version up to 0.1.8:

- **`network`, `first_keys` and the keys in `desk.json`** are known fields that nobody reads. They may go once the files of the desk's computer have moved (part 9), for then nobody goes back to 0.1.8. A new `desk.json` has none of them.
- **`people.jsonl` is read for two things:** what was read, and which keys were ended, by a line `end` or as `taken` by new digits. Every other old kind of line is passed over, and none counts as damaged.
- **What an ended key had signed and what has not gone out stays back,** an answer as well as words to the coordinator. The desk of 0.1.8 leaves such words lying without a line that says so, so the reason has to be worked out again from the ended keys. `"none"` is never one of them.

## 8. The programs around it

| Who | How | When it is silent |
|---|---|---|
| **a computer with agents** | it calls the desk, never the other way round | "Studio has been silent since 9:15", and its letters wait |
| **the coordinator** of an area, a lead | letters. Of a turn in which the person wrote, the carrier brings back what they typed in the thread and the last message, with keys and passwords of known shapes blacked out before they leave. None of it is shown as an answer | after a minute the page says what the words wait for. They go in by themselves, once |
| **Engine Room**, which shares out the computers | the desk runs its command on the same computer: `status --json` gives the whole state, every 5 seconds while somebody looks; `out`, `in` and `rent` pause, resume and switch renting, `settings --json` lists every setting and `set <id> <value> [--of <name>] [--was <value>] [--was-until <moment|never>] [--try] --from page --json` changes one or says what would follow, and with `--try` several `<id> <value>` at once, each with its `--was` and `--was-until` in the same order, `full` and `shared` set the mode of a computer until an hour or the beginning of a day (`--until H:MM` or `--until saturday`, by the clock of that computer) or end it (`--end`), `pause` and `go on` pause and resume everything, and all answer in words for people. Such an act is done when it ends with 0, whatever the state shows, for two equal pauses look like one. It is refused when its words say that nothing changed, and else nobody knows. The state is asked for right after it. `in` lets a group in for everybody, so the desk looks once more before it, and does not send it while a program holds the group. One act goes at a time, by the name of the whole group, and once more within the minute when nobody knows | the last state, with its hour, and no buttons |
| **the services that wake a phone** | the desk sends each notification encrypted for that device | the questions wait on the page |
| **Whycheck**, which keeps in a repository how its product works | not at all: the program does not know it and never calls it. An agent carries the question here with `front-desk ask`, and the answer back with `whycheck add` | the answer stays at the desk, and the next session there finds it |
| **any other program** on a computer named for it | `front-desk answers --since <moment> --json` gives each answer of its area, as the desk has it | |

### What another program gets

`front-desk answers --since <moment> --json` gives every answer of the area of this computer that came or ended since then. Only a computer that the settings name under `answers` gets it. The form is still 1, and no field went away:

```json
{ "form": 1,
  "answers": [
    { "mark": "141/2", "person": "Hanna Wilk", "at": "2031-03-10T10:41:07.120Z", "question": {},
      "proof": {
        "text": { "form": "front-desk says 1", "desk": "attic", "area": "Home", "item": "141", "kind": "decision", "print": "1:…",
                  "pick": 1, "agreed": null, "words": "but show the last day as a date too.", "files": [],
                  "person": "Hanna Wilk", "key": "none", "at": "2031-03-10T10:41:07Z" },
        "signed": null },
      "ended": null, "use": null, "replies": [], "here": null } ],
  "keys": null,
  "more": false }
```

| Field | In an answer of this version | In one that was signed before |
|---|---|---|
| `proof.text` | the answer, with the fields it always had. `key` is `"none"`, `at` is the hour of the desk in whole seconds, `agreed` is the sum of all that goes out with a consent, else `null` | letter for letter as it was signed |
| `proof.signed` | `null` | `{ "key", "proof" }` as it came. Nobody here looks at it |
| `proof` itself | `null` only for an answer that was taken back before its agent had it. Then only its name is left, and `ended` | the same |
| `question` | the question as it was answered, or `null` at words to the coordinator, which have `to` | the same |
| `to.area`, at words to the coordinator | the area of their talk, which is the one in which the desk counts this computer. The command asks the desk for it with `status`; desk and computer send each other nothing new | the same |
| `ended`, `use`, `replies` | as before: taken back or replaced, and since when; which computer used it, and what came of it; what the agent said beside it | the same |
| `here` | `null` | `null` |
| `keys` beside `answers` | `null`, never an empty list | |

- **An answer in this list is what the desk says it is.** Nothing in it proves more, and `here: null` is no remark against it.
- **`proof.text.key === "none"` tells the new ones,** and nothing else does. In the journals and between desk and computer the same answer has `"signed": { "key": "none", "proof": {} }`, for 0.1.8 reads only that; the command makes `null` of it.
- **A program that wants to check the old signatures later** asks once more with 0.1.8, before the update: that is the last version that gives the keys.
- **A program knows an answer by the sum of its text.** A mark comes twice only at the limit that part 9 names.
- **After the desk went back to a copy** `went_back` stands beside `answers`, and in each answer that the copy held:

  ```json
  { "form": 1, "went_back": { "at": "2031-03-12T16:40:00.000Z", "copy": "2031-03-12T00:03:00.000Z" },
    "answers": [ { "mark": "141/2", "went_back": { "at": "…", "copy": "…" }, "person": "Hanna Wilk" } ], "keys": null, "more": false }
  ```

  Before a return the field is nowhere, not even as `null`. After it, it stands beside `answers` in every reply for good, with the last return; and in an answer whenever that one was in the copy, also one that had ended and words to the coordinator. An answer given since has none. `at` is when the desk went back, `copy` when that copy was begun.

  **It says: this is what the person answered, and it orders nothing any more.** The return itself takes back what no agent had, which then has `ended`, and counts each yes that nobody had used as used, with a `use` whose `done.known` is `false`.

  A program that does not know the field passes over it, reads all others as before, and may take such an answer for one that still holds. One that knows it does three things when `went_back.at` beside `answers` is new to it. It asks once more from its very first moment, for an old answer does not come again by itself. It keeps what it had after `copy` and does not find now, for the desk has lost that. And it lets no act begin on an answer with the field.
- **The command writes nothing down.** A program passes over a field that it does not know.

**What Engine Room says** are facts and codes, and the page writes the sentences. Each field that came after the first may be missing or `null`, and then only its own words are missing on the page. `used_at` and the `load_percent` of each computer are passed over. The form stays 1. Without Engine Room there is nothing about computers, without `may_steer` no button. Only whoever runs the page sees it.

**What a person says of a project** is `first` (a project, or `null` when none goes first; missing where Engine Room knows no such thing, and then nothing is offered) and `avoids`. The desk sends `first --project <full name> --until <H:MM>` or `--end`, and `avoid <computer> --project <full name> --end`, and never sets a word of keeping off. Each carries the word that the page showed, and the desk looks once more before it. A name that begins with "-" never gets there.

**Settings** are a form of their own, apart from the acts on the computers. The desk reads the list (`src/computers/forms/settings.ts`), keeps the last one in memory and answers three things, only to whoever runs the page: the list, a change, and a try. A change is an id, the kind and name of what it belongs to, a value and the value that was shown; the desk takes an order only when it can hold every one of them against the list (`src/shared/both/settings.js`, which the page uses as well). Of what spends, a change carries the end that the page showed as well, and before such an order the desk reads the list and holds value and end against it, for `--was` holds the value alone. A list with `hidden_of` is from Engine Room 0.20.0: then the end goes out as `--was-until`, and several changes of one name are tried as one (`tryAll` of the port). Towards an older one neither is typed. It sends them one after the other, stops at the first that is not set, never sends one twice, and reads the list again (`src/computers/acts/settings.ts`). Money goes out as a number with at most six digits after the point, each word as a single argument. An id or a value that reads as an option is never sent; a name goes as the word after `--of`, which Engine Room takes whatever it begins with. The settings need Engine Room 0.19.0; one before 0.18.0 is told by a status that names no `mends` of renting.

The page draws every setting from what it is handed, a label, a value, a kind, bounds, a step and a unit (`src/page/draw/setting.js`, `src/page/draw/settings.js`), so that only its words for a few ids know of renting.

**What came to its form since,** still under the number 1: `state`, `standing`, `today`, `pause`, the cores of each group, `expected_seconds` of a run, `price_hour`, `switched`, `computers`, `wanted` and `renews_at` of the rented ones, `no_cores` of a computer, `paused` of the state, `first`, `avoids`, `avoids_hidden`, the `until` and `because` of a reason, `shares` and `set_aside` of a job, and `in_itself`. `src/computers/forms/status.ts` reads each by itself. One that is missing or strange is null and takes nothing else with it, where a strange field of before makes the whole answer none. `used_cores` that is missing (nothing is said of cores) and `used_cores` that is `null` (nobody knows) are two things. The page takes all of them as fields that may be missing, for the desk may be older than the page.

While `pause.on` is true the desk sends no act about one group, answers one that is asked with `not-offered`, and forgets the other open ones, for `out` and `in` would not tell this pause from their own. Each group is then held by a person, so `present.ts` leaves nobody out: it cannot tell who took what out. `src/computers/domain/steady.ts` gives each group with a name the middle of what the answers of the last minute said of its cores, by the time that no clock on the wall changes, in memory alone, and counts no core of jobs where no job runs. Before `pause` and `go on` the desk asks for the state, as before `in`: the page sends with `resume-all` the `since` of the pause that it showed, and the desk ends no other. The groups, the short names and the sums are made in `src/page/state/seen-computers.js`, and no name that Engine Room withheld can come back there.

An unknown word is shown, never left out. Every call has a limit: time, size, no redirect.

**An alarm** is a message and no question: a name, who says it, since when, what happened. The same name from there calls once, until `--over` ends it. It calls at any hour, as urgent, so that a phone that saves power rings too. `front-desk alarm` still takes `--night` and the call still has `night`, by which only a desk before 0.1.18 waits.

**The desk itself can send one,** when the copy of part 9 is too old. `src/people/domain/may.ts` makes the `Seer` for it, with the right `alarms` and the area of the page. Its name is `the copy`: with a space in it no computer can send it. The page writes its sentence, in the hours of whoever reads.

## 9. Data

On the desk's computer, in one folder that only its account can open:

| File | What it holds | How long |
|---|---|---|
| `questions.jsonl` | every question, each wording, what took it back | always |
| `answers.jsonl` | every answer that went out, how far its letter came, what it was used for, "not now" | always |
| `people.jsonl` | what the person has read; from before 0.1.9 also people, keys and devices, of which only the ends of keys are still read (part 7) | always |
| `talk.jsonl` | the words of both sides, when each arrived, and the alarms | always |
| `calls.json` | where each device wants to be called, and what it was called for | until it is taken back |
| `files/` | files by their sum | those of the talk with the talk, those of a question until 90 days after its end |
| `secrets/` | the key for the calls | until it is made anew |
| `copied.json` | what came of the last copy, written by the program that makes it, or by the desk when its settings name `copies` | until the next copy |

On each computer that acts: `computer.json`, `wording.json` and the key, written when it is set up; and `asked.jsonl` (what was asked there, which letters it brought and what was used), `brought.jsonl` (into which thread each letter went) and `letters.json`, written by the program. On the desk's computer also `beside.json`: in which folder its desk is. Only a desk at an address that `computer.json` there names writes it, and of two such the first; so one that is tried out beside it changes nothing. Where copies are kept there is also `copies.json`, and after a return of the desk `went-back.json`. `keys.jsonl`, `worded.jsonl`, `not-theirs.jsonl`, `prints.jsonl`, `doubts.json` and `unlike.json` may lie there from 0.1.8. Nobody reads or writes them, and the move takes them along with the rest and deletes none.

**The form** is a journal: one line of JSON for each thing that happened, on the disk before anybody hears "done". Each form has a number, a reader for the number before, and an example that a released version really wrote (`form-has-an-example`), held by its sum. **A new form is read one version before it is written,** so the version before can always take over. Whatever a version has written opens under the one before it: what is new stands where that version does not look, such as in a file of its own, until it can read it. One form breaks this on purpose: after a return no version before 0.1.8 starts (below).

**What 0.1.20 adds is passed over by 0.1.19.** `replied` may carry `settled`, and a `clear` line with `stands` says that the person has nothing more to say. A desk of 0.1.19 reads the first as any reply, and the question waits again there. It reads the second as the end of a doubt about the page, so the letter keeps its number and says that the answer counts. A computer of 0.1.19 gets that letter too, with `stands` beside no signature, as `replaces` is. It sends a reply without `settled`. A desk of 0.1.19 refuses a reply with it, so the desk is updated first.

| What goes wrong | What happens |
|---|---|
| power fails while a line is written | the half line is set aside, and what it said was never called done |
| two programs write to one journal at the same moment | the second waits (below) |
| a line in the middle is damaged | the desk does not start, and names the line. In `talk.jsonl` it costs only the talk and the alarms |
| less than 5 GB free | no more files |
| less than 200 MB free | nothing new is taken. An answer stays on the device. Reading goes on |
| somebody sends without end | the desk keeps at most 5 MB of words and 500 MB of files of each computer and each person, and 300 open questions of one computer |

### One writer at a time

The command and the carrier write to the same journals. Up to 0.1.8 the first line that a program adds can cut one that another is just writing, because it takes that for a half one. On Linux, four programs that wrote without a pause lost up to 497 of 6,000 lines that way, and none with this hold.

- **Each `add` and each `keep` takes the hold of its journal,** `asked.jsonl.lock` beside `asked.jsonl`, writes, and lets go. It is the hold of `holdFile`: the database that comes with Node asks the system for it, on Linux and on macOS, and the system ends it with the program. Whoever finds it taken tries again after a few milliseconds. After ten seconds it says "could not ask", and nothing was written.
- **Under the hold it looks at the end of the journal each time.** What stands behind the last line end now was cut, for nobody else is writing, and it is set aside. The look costs one byte. A write that finds no room takes back only its own bytes.
- **Nothing but the database opens a `.lock`.** Whoever opens and closes that file in another way lets go of every hold that this program has on it.
- **Reading takes no hold.** A line that is not whole yet is none.

It protects only programs that take it. A command of 0.1.8 that is still running can do the old harm until the move, and after it no more.

### Where the files of a computer lie

```
~/.oma/front-desk/
  config/          computer.json, wording.json
  data/computer/   the key, the journals and everything else that the program writes for this computer
  data/desk/       the desk, where the start of the service names this folder
```

| File | What it does |
|---|---|
| `src/shared/domain/place.ts` | names both places, says which file belongs to `config/`, which place counts, and where a written path leads. The only file that knows either name (`place-in-one-file`) |
| `src/shared/adapters/file-store/own.ts`, `src/shared/adapters/journal/own.ts` | the ports of today for the files of this computer. They take a name and look for the place with each call. The first one has the move too, for it is nothing but steps on real files |

**Which place counts:** the old one as long as it is a folder and `data/computer` is not there. Else the new one. Is `computer.json` at the old place and `data/computer` there too, neither does. A link to a folder is as good as one, and never moves. Only "nothing of this name" means that something is not there. A link that leads nowhere, a missing right or a disk that does not answer is "could not ask", and closes: an empty memory in its stead would forget a used answer.

- **What is missing at the old place is looked for once more,** with the place asked anew, before anybody hears "nothing there". The move may have come between. A file where the folder was counts as missing.
- **Reading and writing never make `data/computer` or the old folder.** Only the move, `setup` and `go-back` do. So no command that runs beside the move makes a second place.
- **A path in `computer.json`, and the folder at the start of the service,** lead to the place that counts, whichever of the two they name. Every other path stays as it is.

**The move** comes before anything else in `src/programs/service.ts`, before the folder of the desk is looked up:

1. It takes the hold of the carrier, `letters.lock` in the old folder, as `alone` takes any other. Is it still taken after ten seconds, nothing moves. Nor does anything behind a link.
2. Under that hold it writes the two settings into `config/`, each on the disk before the next step.
3. It renames the old folder to `data/computer`, and both parents are flushed. The hold goes along and ends, for the carrier takes the same one by its new path.
4. It lays a file under the old name, in the way that fails when something lies there.
5. It takes the two settings out of `data/computer`, `computer.json` last. The files that only 0.1.8 read are not deleted: they are in the folder, and nobody reads them.

**As long as `computer.json` lies in `data/computer`,** steps 4 and 5 are not done, and each start does them. Any failure before step 3 leaves the old place as it was, and it goes on: another disk, no room, no right, Windows, which renames no folder with an open file in it.

**What a program of the version before does meanwhile:** 0.1.9 asks for the place with every call, so it goes on in the middle of the move, and it can be installed again after it. That is the whole way back. Beside three programs of 0.1.9 that wrote without a pause, 20 moves on macOS and 20 on Linux lost none of 23,592 lines; two were refused, and whoever wrote them heard so.

**What a line can do that a program of 0.1.8 writes into a new old folder,** between steps 3 and 4: nothing that lets somebody act. So nobody reads it, no journal is held back for it, and the service names the folder in its log.

| The lost line | Who still knows it |
|---|---|
| an answer was used | the desk, which lets one use through and says to the second who has it. After a return it refuses by the number |
| the name of a call | nobody, so a question typed again gets a second number, and a yes that was lost does not come again |
| what was asked, and that words were printed | the desk has the question. The words are printed once more |
| which letter went into which thread | the thread: its first line is looked for there |

**What this does not stop:** a backup of `config` and `data` that is brought back knows nothing of an answer that was used after it. The desk does.

### What came of the last copy

As long as `desk.json` names no `copies`, a program of your own may make the copy and tell the desk what came of it. **That program writes `copied.json` into the folder of the desk**, for the account of the desk to read. `front-desk status` on the desk's computer reads it, and nothing else does:

```json
{ "form": 1, "tried": "2026-12-27T02:04:10.000Z", "held": true, "copied": "2026-12-27T02:00:00.000Z", "where": "Studio:/srv/copies/front-desk" }
```

| Field | What stands there |
|---|---|
| `form` | 1 |
| `tried` | when this try ended, well or not |
| `held` | `true` only when the copy lies where it should, was opened there and found whole. Anything else is `false` |
| `copied` | when the last copy that held was **begun**, for what came later is not in it. After a try that failed, the moment of the one before stays. `null` when none has ever held |
| `where` | the path of the copy, at most 200 letters, digits, spaces and `. _ - ~ / \`, with the name of its computer and a colon before it when it lies on another. `' ( ) [ ] & + ,` may stand there too, for disks have such names |

- **When:** once for each try, at its very end: after the copy was opened and checked where it lies, or as soon as it is known that it failed. Never at the beginning, and never after the copying alone.
- **How:** written beside under another name and renamed, so nobody reads half of it. All five fields and no other, at most 4096 letters. A moment is in UTC and has three digits behind the second, as `date -u +%Y-%m-%dT%H:%M:%S.000Z` writes it.

| What lies there | `front-desk status` |
|---|---|
| no file | ends as ever, and says in one line that nobody has told this desk of a copy |
| a copy that held, begun at most 50 hours ago, for it is made at the first run of a day: from just after midnight to the end of the next day are 48 hours, and 49 when the clocks go back | ends as ever, and says from when it is and where it lies |
| `held` is `false`, or the last one that held was begun longer ago | ends with 5, and says since when and where it should lie |
| a file that cannot be read, has another form, or names a moment more than 5 minutes ahead | ends with 5: nobody knows whether the copy holds. Nothing of the file is repeated |

A program that has ended writes nothing, so its last copy grows old by itself and is told.

Other programs know how it stands by the beginning of that line: `The desk has a copy: `, `Nobody has told this desk of a copy`, `The copy of this desk ` and `Nobody knows whether the copy of this desk holds`. These stay as they are. What follows may change.

### The copy of the whole

Studio fetches, and the desk gives. The desk keeps no state of a copy that is on its way, so a cut on either side costs only the try.

**What it consists of:** `talk.jsonl`, `answers.jsonl`, `questions.jsonl`, `people.jsonl`, `desk.json`, and every file that they name and of which all pieces lie in `files/`. The desk does not read these files for the list. One that is damaged there is in the list all the same, so that Studio finds it by its sum: a copy without it would look whole. `secrets/`, `calls.json` and `copied.json` stay out. The desk reads the journals in this order, each up to its last whole line, so whatever a line names is there.

**Two calls** go to the door `computer` like any other (`CALL` in `src/questions/forms/wire.ts`), without an `id`, for twice is as good as once:

```json
{ "form": 1, "do": "copy" }

{ "form": 1, "ok": true, "at": "2031-03-12T00:03:00.000Z",
  "parts": [ { "of": "talk", "bytes": 81234, "lines": 412, "sha256": "…" }, { "of": "answers", … }, { "of": "questions", … }, { "of": "people", … },
             { "of": "settings", "bytes": 1840, "lines": null, "sha256": "…" } ],
  "files": [ { "sha256": "…", "bytes": 120000 } ] }

{ "form": 1, "do": "copied", "held": true, "copied": "2031-03-12T00:03:00.000Z", "where": "/srv/copies/front-desk" }

{ "form": 1, "ok": true }
```

`parts` has these five in this order, `files` at most 50,000. `at` is the hour of the desk when it began to read, and the name of the copy from then on: no hour of Studio stands in it. After `copied` the desk writes `copied.json` itself, in form 1: `tried` is its own hour now, and it puts "Studio:" before `where`. A letter in the name of that computer that cannot stand there becomes `-`.

**A piece** comes through the door `computer-piece`, which takes a second closed form beside that of a file at a question. The reply is the bare bytes, fewer at the end, or nothing:

```json
{ "form": 1, "of": "answers", "sha256": null, "from": 8000000, "bytes": 8000000 }
{ "form": 1, "of": "file", "sha256": "…", "from": 0, "bytes": 120000 }
```

The desk does not say that a journal changed meanwhile. Studio finds it by the sum: most journals only grow, and `answers.jsonl` is written anew when an answer that was taken back loses its words. Then Studio asks for a new list, three times in one try.

**On Studio's disk:**

```
/srv/copies/front-desk/
  files/                               every file of all copies, each once, as the desk keeps them
  2031-03-12T00-03-00.000Z/            a copy: the four journals, desk.json, and copy.json written last
  2031-03-13T00-02-00.000Z.coming/     no copy yet, or one that was cut. The next try takes it away. A copy that goes is called so first, too
```

```json
{ "form": 1, "version": "0.1.8", "desk": "attic", "at": "2031-03-12T00:03:00.000Z", "went_back": null, "parts": [], "files": [] }
```

`parts` and `files` are those of the desk's reply. `version` is that of the program on Studio, which has read all of it. `went_back` is that of the last return in the copied questions, else `null`.

**One try, in this order:**

1. The folder of the settings is there. No step ever makes it: on a disk that is not plugged in, the copy would lie on the wrong one. At least 5 GB stay free after what is missing.
2. The list, then the pieces, then the files that `files/` lacks, into `….coming/`.
3. **Everything is read again from the disk,** also the files that lay there before: each sum fits. The copier opens the four journals with the readers of the desk, and `desk.json` as a start of the desk does. A file that lay there before and was damaged on Studio's disk is fetched once more and read again.
4. No journal has fewer lines than in the last good copy with the same `went_back`. The first copy after a return is held against the one whose hour is in `went_back.copy`. Is there none to hold it against, it counts.
5. `copy.json`, then the folder gets its name.
6. `copied` to the desk, and `copies.json` among the files of this computer. A `copied` that did not arrive goes again with the next look.
7. Only now do the copies beyond the fourteenth go, the oldest first, and then the files that no copy names.

`copies.json` is `{ "form": 1, "tried": …, "why": null, "held": …, "told": true }`. `held` is the hour of the last good copy, or `null`; `why` is the word for the last failure: `no-folder`, `closed-folder`, `no-room`, `no-desk`, `not-yours`, `other-version`, `changes`, `wrong-sum`, `damaged`, `misfit` or `fewer-lines`. `front-desk status` there makes its line out of it, and looks for the folder itself. Where one thing was wrong, it stands under `about`, which may be missing: `{ "of": "file", "line": null, "sha256": "…", "name": "plan.png", "item": 141 }`. `of` is one of the five parts or `file`, `line` the line of a journal that cannot be read, and `item` a question that names the file.

`missing` stands there too when the last good copy lacks a file: a list of `{ "sha256": "…", "name": "plan.png", "item": 141 }`, with `null` for `item` when only the talk names it. It stays until the next good copy, also when a try fails. Studio finds it out alone, from the journals that it has read back and the list of the desk. `src/answers/domain/files.ts` holds the rule by which the desk throws files away, and both sides use it. The last state of the journals is not enough: a late reply wakes a question whose files went long ago. So Studio follows the lines in their order, and what may have gone by the rule, and was not brought again since, is never called missing. In its last day before the 90 are over a file is not named either. `status` looks in each `copy.json` for the last copy that has the file, and reads the file once more.

**When:** the copier looks every ten minutes. It begins when the last try held and ended on another day of Studio's own clock, or when that copy lies there no more. No hour of the desk is held against one of Studio, so a clock that is wrong brings one copy a day and no more. After a failure it begins again once an hour, and with each look while only the desk does not answer.

**`fewer-lines` does not end by itself.** Somebody took lines out of a journal, or the disk lost them. Until somebody has looked, every good copy stays. When it was meant, they move the older copies to another place.

**On the desk's computer** `front-desk status` reads `desk.json` beside `copied.json`. With `copies` there a missing `copied.json` is a fault too. The desk sends its alarm when the last good copy is over 50 hours old, or none came in the first 50 hours after a start, but never in the first two hours after a start: Studio needs that time when Attic was off.

**A new port, `src/copies/ports/folders.ts`,** has what `file-store` lacks: whether a folder is there and empty, which folders lie in it, a store in one of them that makes that one folder and none above it, a new name for a folder, and taking one away. Its real side goes through `src/careful/files.ts`.

**What this does not stop:** whoever reads Studio's disk reads every area. On a disk whose system knows no accounts, such as most sticks, every account of Studio does.

### Going back to a copy

A desk that finds data and no `secrets/` stands on a bare copy and does not start, as today. `front-desk go-back` makes a desk out of a copy, and does nothing to the copy.

**One line says it, last of what was copied,** in `questions.jsonl` and the same in `answers.jsonl`:

```json
{ "form": 1, "at": "2031-03-12T16:40:00.000Z", "kind": "went-back", "copy": "2031-03-12T00:03:00.000Z", "last": 152 }
```

- **A question is of the copy when its number is at most `last`,** the highest that the copy held in any area. An answer is of the copy when it stands before the line. Neither hangs on a clock.
- Both books forget there the names of all earlier calls. So a call that comes again is a new one, and never gets the yes of an earlier `use`.
- The letters to each question up to `last` go on 100 higher, and by one more for each whole minute from `copy` to `at`, also where there was none yet. A mark has six digits, so a copy older than 694 days is refused.
- With a second return there are two such lines. The last one says which return it was and what is of the copy, and each has moved the letters.
- **The one limit:** when the desk went back twice to the same copy, and between the two it was asked more questions than minutes went by, the last of these numbers come again. The print of an old answer does not fit the new question.

**A version before 0.1.8 does not open a journal with this line,** and that is meant: it would take the answers of the copy for orders.

**After it come lines of today,** worked out from what the copy held:

| What stood there | What is written |
|---|---|
| an answer in its ten seconds, or whose letter waited | `back` without a number. An earlier answer that holds again is of the copy too |
| an answer whose letter was begun | `back` with a number, so its thread hears it: it was told to wait |
| then: an answer that `use` could still take | `used`, and `done` with `known: false`, both with the hour of the return, by which everybody knows them |
| then: an open question whose answer would order an act and that nobody has decided, for each area by a `Seer` of it | `withdrawn` with a letter and without any reason. No other line looks like that, and the letter has its own sentence |

**`desk.json` changes in two places.** The new public half stands at the computer that `--name` names. And `first` of every area rises by the same step, so the rows keep their length and their order. With one area the step makes the next number `last` + 1,000 + the whole minutes since the copy + 1. With several it is rounded up to whole 10,000 before the minutes are added, or the first number of one area would tell how much another has asked.

**The order of the writing:**

1. All that is checked, before anything is written: the target folder is missing or empty, and the one above it is there or is the `data/` of the new place, which the key makes in step 2; this computer has no `computer.json`, or the one that an earlier try of the same return wrote; the newest copy is whole, by the same reading as when it was made; its `version` is not above this one; it names `--name`; the clock stands behind the copy; nobody answers as a desk at the address; `readDesk` takes the new `desk.json`, so no key stands there twice, as on the computer that kept the copies, and no `first` is too high.
2. The key of this computer and `computer.json`. A try that was cut finds them and takes them again.
3. `~/desk.coming/`, anew each time: the journals with their lines, the files of this copy, `desk.json`, `secrets/`.
4. The folder gets its name.

**What the desk does from then on,** by the number alone: it takes no new answer to a question of the copy that would order an act. It refuses `use` for every answer that the copy held and for every such question, `look` hears `over`, and it refuses a `change` that would make an act of it, and a `close` that cites an answer of the copy. An answer given since to what can be undone counts, also for `use`. The word is `went-back`, new among the refusals. For `use` it comes before the name of the call is looked up.

**What it says on the wire** is one field that may be missing, `went_back: { "at", "copy" }`. `src/shared/domain/closed.ts` gets a form for that, `closed(shape, may)`. Beside the two fields of `status` (part 6) it is used for nothing else:

| Where | When |
|---|---|
| beside the rest in the replies to `round`, `show`, `look` and `answers` | always, once the desk has gone back |
| in each answer, wherever one goes out, and in `answered` of the reply to `find` | when it is of the copy |
| in the reply to `show`, as `question_went_back: true` | when the question is of the copy. It stands not in the question itself, for the print covers that |
| in the letter `closed` | when the return closed it |

A desk that never went back sends what it sends today, letter for letter. **After a return a computer with a version before 0.1.8 takes no reply of the desk:** it brings nothing, and neither `show` nor `use` says yes.

**What each computer does,** out of `went-back.json` among its own files:

```json
{ "form": 1, "desk": "attic", "at": "2031-03-12T16:40:00.000Z", "copy": "2031-03-12T00:03:00.000Z", "told": ["<id of a thread>", null] }
```

- **It writes the file as soon as it hears of a return,** by the carrier or by a command, before it does anything with the reply. It counts for the desk of this name alone.
- **An answer with the field is a no,** in `show`, `wait` and `use`. `use` says no as well to every number with `question_went_back` whose answer would order an act, whatever was answered since. All of this comes before the computer looks into its own lines or finds that nothing has to be used up.
- **A desk that says nothing of a return, or an earlier one, is not the desk that went back.** Most often the old computer runs again. Nothing it gives is brought, nothing is a yes, the copier takes no copy of it (`old-desk`), and `status` ends with 5. When nobody can read or write `went-back.json`, no desk is believed either. Whoever wants that desk after all goes back to a copy of it.
- **The carrier then tells each thread what it lost.** From an hour before `copy` on it takes what this computer asked, brought and used, and asks the desk with `show` for each. Lost is what is not there, and an answer that the return took back. Then it looks for the first line of the letter in the thread, writes it, and notes the thread in `told`. `null` there stands for what was asked outside every thread, which `list` prints.

**The page** gets `went_back` with its own data, and the line above the talk until somebody opens it, by the same lines `read` as any news. It draws the amber line beside each question of the copy that waits.

### Which version comes first

A closed form refuses a new field, so the order counts. **Every computer without the desk comes first, in any order, and that of the desk last.**

| Step | Why there |
|---|---|
| 1. this version on every computer without the desk, the command and the service together | to a desk of the version before they are as before |
| 2. on the desk's computer | from now on nothing is signed. A computer of 0.1.8 calls every new answer "NOT to be taken for the word of a person" until it has this version |
| 3. `no_page_for` in `desk.json`, where the desk has several areas, before it starts | the version before does not start with it, and this one opens its page for nobody without it |
| 4. where a copy is wanted: `copies` in `computer.json` on Studio and a new start there, then `copies` in `desk.json` and a new start of the desk | the copier has to be there before the desk waits for it |

**Studio cannot read a `desk.json` with `no_page_for` before step 1,** so its copies fail until then. A computer that was asleep gets this version when it wakes, before anything that it says about an answer is believed.

**Between a new computer and a desk of 0.1.8, and between this desk and an open page of 0.1.8,** the forms on the wire stay. A later version drops what stands here, once no computer has 0.1.8 any more:

| Where | What goes over |
|---|---|
| `round`, from the computer | `counts` with every key that the last reply gave and that has no end, each with `null`; before the first reply an empty list. `doubt: null`. So the page of 0.1.8 asks for no digits |
| `round`, from the desk | `keys: []` |
| `letter` with `begun` | `doubt: null` |
| an answer, both ways | `"key": "none"` in the text, and `"signed": { "key": "none", "proof": {} }` |
| the reply to `look` for the page | beside its own fields `keys: []`, `removed: []`, `unknownKey: null`, `doubt: null` |
| an answer from such a page | the desk takes the text out of its `proof`, and of that text only question, print, pick, words and files count. The name of the answer came beside it, as today |
| the calls to `/enter`, `/ask-to-join`, `/first-key` | nothing is there |

**"You can go on"** goes out once by itself for each letter that still waits because of a page in doubt, whatever anybody says of a doubt. Where desk and computer are one, nothing else would send it.

**Nobody goes back to 0.1.8** once the files of a computer have moved, for that version looks only at the old place. **`asked.jsonl` gets no line `good`** from this version: nobody checks an answer here, so no line says that somebody did (`decided-in-one-place`).

**From 0.1.9** no form changes, on the disk or on the wire. So each computer is updated by itself, in any order:

| Step | Why there |
|---|---|
| 1. every program from outside that reads the old place looks at both, and none writes there any more | after the move it finds a file where a folder was |
| 2. the command and the service of a computer together, then a new start of the service | the service moves the files |

**Back to 0.1.9:** install it and start its service. It looks at both places, and a desk in `data/desk` opens there too.

## 10. One laptop, and one server: the same program

**A computer alone** has its page at `http://localhost:<port>`, which browsers trust without a certificate. Then the port is the one where the desk listens, and the settings name one computer. Any other address is `https`, and nothing turns one into the other.

- **The desk holds its port at `127.0.0.1` and at `::1`,** or does not start: a browser may go to either, and another program could hold the other.
- It answers only what is sent to `localhost:<port>`, so no page of a stranger reaches it under another name.
- The command asks `127.0.0.1`, past every proxy (`one-way-out`).
- The page asks for the `Origin` there too, so a page at another port of that computer cannot answer.

**What this does not stop:** any account of that computer can open the page and answer, and while the desk is off it can take the port and show another page. So it is for a computer that one person uses.

With a server the address is one name. Another one is a new page for every device (part 7).

## 11. The promises, and what holds each

| Promise | The law | A test | While it runs |
|---|---|---|---|
| **Nothing but the page of this desk answers, and no refused computer finds it** | `doors-in-one-list`, `missing-means-closed` for `opens.ts`, `decided-in-one-place` for the two headers | every door of the page is tried with no `Origin`, `null`, another name, another port, the same name without `https`, and one that only begins like it; and from each address of the list, in each spelling, with a forged entry before it, with two headers, without any: the same bytes as a door that never was, no byte of the body read, no line written. The computers of the list ask and get their letters meanwhile | the page asks at each call. **Limit:** whoever else is in the network (part 6) |
| **The answer is for what was on the screen** | `decided-in-one-place` for the text of an answer | every field of a question is changed in turn: the print changes and so does the drawing, or the field is on a short list with a reason. An answer that comes with the print before is refused, and with a word more than its form | the desk works the print out from the question that came with the answer, and so does the computer that acts |
| **Words never pick what cannot be undone** | `forbidden-use`: `page-state-final` cannot use what reads words | "A", "yes" and "A, but" are typed into every such question; no pick comes out | `use` takes only a pick |
| **One consent orders one act** | | two computers, two threads of one, and a `use` from another area take the same one at once; the call is cut before and after each write, with and without an attempt to stop it; the desk forgets a use: one yes is heard at most. When the person answers anew between look and taking, the new words are printed first | computer and desk write the use down before the yes |
| **An answer comes into the thread once, or the page says that nobody knows** | `decided-in-one-place` for the letter; `faults-reach-the-door` | the run is cut after every single write and call, the network is taken away, and it starts again: the thread holds one letter | `begun` is written first; the mark is looked for |
| **The wall between areas and people** | `view-is-for-somebody`, `book-is-read-for-somebody`, `doors-in-one-list`, `areas-apart` | every text of a world carries a word of its own; after each move all bytes that went to a device or a computer are searched for words it may not have. Every door and call, by a computer of each area, named for something and not: a number, a mark or a file of the other area gets the same bytes, after the same reads, as one that never was. With one letter wrong no word of the person reaches a named computer | a door asks who it is, every time. **Limit:** parts 5 and 6 |
| **After a return no answer of the copy orders an act** | | a consent is used, changed or taken back after the copy, on two computers, and the desk goes back: every command on each of them, with every mark and by every way to a yes, ends with no; so it does when the reply to `use` was lost before. The same after a second return, and when the old desk answers again | the desk refuses by the number of the question, before it looks at the name of the call; each computer refuses by `went_back`, before it looks at its own lines. **Limit:** what a thread had read and needed no `use`; and a computer whose `went-back.json` was deleted while the old desk runs again, for there an old yes counts |
| **A copy is good only when it was read back** | | the copy is cut after every write and call, a byte of each file is changed on the disk, a line is taken out of each journal: `copy.json` is never there | the copier reads from the disk what it wrote |
| **What an agent wrote is only text** | `only-text-is-drawn`, `page-asks-only-here` | a question full of tags, scripts and addresses is drawn as it is written | the policy of the page. **Limit:** a page to click can still send packets by WebRTC |
| **Missing or unknown means closed** | `missing-means-closed` | every line is taken out of the settings, and every field out of a question, a letter and `computer.json`, in turn: nothing gets easier | the service does not start on settings it cannot read |
| **The page loads nothing from elsewhere** | `page-asks-only-here`, `pictures-and-fonts`, `nothing-from-outside` for doors | every file of `src/page/` is in the list, and nothing that is not in it is there for anybody | the desk serves only from its list, and the policy of the page |
| **An old answer keeps its worth, and no more** | | the journals that 0.1.8 wrote are opened, on the desk and on a computer: what was used stays used, what was not is used once, what an ended key had signed and had not gone out never goes out. The version before opens what this one wrote, and a used answer stays used there | |
| **Nothing that was written gets lost** | `place-in-one-file` | drafts, answers and words of a world are found somewhere after every move. The files of a computer move, cut at every step and begun again: every line is read afterwards | one writer at a time, and one rename for all files of a computer. **Limit:** a backup knows nothing that came after it |
| **A silent desk never holds an agent up, and never reads as a yes** | | the desk is silent, slow, cut and wrong at every command and every moment of the plugin: an end that is not 0, in time | the limits of each call |

**Only a test of behaviour finds these mistakes:**

- a view ignores its `Seer`
- the time is over and the advised answer goes
- a call that is refused leaves something behind: a line, a slot of a body, another length of the reply
- an answer of the page counts for less than before, because another person's name stands in the question
- the same press arrives twice and becomes two answers, or two presses in one second become one
- an older answer comes after a newer one
- a stranger stops the desk by the wrong kind of thing in a field
- a clock that was set back makes an old answer the newer one
- "no room" or a fault is swallowed

## 12. Tests

**One simulator** runs the real desk, the real carriers, the real command and the real page, except its drawing on glass, in one process. `sim/` holds the invented side of every port and what they share: phones, threads with agents, computers that sleep. Among its worlds are one computer alone, two areas, and a day on which every program around is silent or lies.

**No test waits, and none can hang on the speed of the computer.** The clock is a port, for the page too, and a test moves it. A test of behaviour starts no program and opens no port. `test/run.mjs` counts processor time and programs, and fails a test that stands still. The container takes only exact versions (`container-is-pinned`). Its image takes of `package.json` and the lock all but the number of this version, so a new number alone builds nothing.

**One test for questions of Whycheck**, with two areas. Studio asks with the line of the design in the details. Hanna answers, and once more while the thread is closed. Attic, of the same area, finds the mark of the second answer by the product, and `show` gives it line and answer. The coordinator closes a second question with that answer, and `show` names the first one there. Mill, of the other area, hears of both what it hears of a question that never was.

**The copy and the way back** are played in the world of two areas. Studio keeps the copies, and in one test Mill asks for them. The copy is cut at every write and call and begun again, and so is `go-back`, after Attic died and a new computer got its address. Beside what part 11 names:

- a journal is written anew between two pieces, a line cannot be read, the disk is not plugged in or full, a file is damaged on Attic;
- the clock goes on for 51 hours, by day and by night, and Attic was off meanwhile;
- two returns to one copy, a minute apart and a day apart: no number and no mark comes twice;
- an answer had been in its ten seconds, on its way, begun, and in the thread when the copy was made;
- a question whose asker never heard the number is asked again after the return;
- Mill hears of the return nothing that tells how much Home has asked.

**On real files,** in `test/contracts/`, on Linux with every run and on macOS before a release:

- A journal is held with half a line in it, and another program adds one. The rest between two tries is handed in, so the test finishes the first line and lets go right there, and waits for nothing. Both lines are whole. Without the hold no rest comes, and the test is red.
- Four programs add to one journal at once, and every line that was called written is there.
- The files of a computer move: cut at each change of the disk and begun again, beside another service, behind a link, and with a folder that somebody makes again under the old name.

**From outside,** in `test/outside/`: the shipped service is started once, on a computer whose files lie at the old place, and every kind of asker tries every door: the page, a refused address, another origin, a computer, nobody in particular. Then the command as it is typed, and the script of the plugin.

**Beside the version before,** with its saved programs in `test/saved/programs/`: a computer of this version asks a desk of 0.1.8, the desk is updated under it, and an open page of 0.1.8 answers. The program of 0.1.12 goes on, on the desk and on a computer, with what this version wrote.

**What needs a real browser,** at most twelve tests, in Chromium and in WebKit: the `Origin` that each sends, for the page itself, for another page and for a name turned to the desk; the locked frame, the worker, the policy, no network and back.

**What only a real iPhone shows** is one list for one sitting. `sim/main.ts`, given the address of a page, opens an invented world behind the real doors for it, and never ships.

**The gallery** draws every state of `sim/worlds/` with the views that ship, in one browser, whole and in each size and look: `node test/gallery.mjs <folder>`. With `--from <commit>` it draws that commit too, out of its own files, and lays the pairs side by side, those that differ first. Look at a new look there, never in a mock-up. A state named `sketch …` shows what the program cannot do yet, and moves replace it before it ships. `test/glass.mjs` puts the page on the glass for it. `node test/states.mjs` lists every state with the test in which it runs, and a run of everything asks it.

**Every contract** (`test/contracts/`) runs on the invented and on the real side, or on saved examples of a program that cannot be started.

## 13. The law

`lawcheck check --full --strict` judges the repository, and `node .lawcheck/faults/plant.mjs` plants some 280 mistakes. The hook `.githooks/pre-commit` asks the law before every commit, and the job `check` at GitHub asks all of it again with the types and the tests (`checked-by-a-machine`). A looser rule or a new exception in `allowed.mjs` is a question for the owner of the project.

**What each rule stops and why, and what each type may use,** stands in `.lawcheck/law.yaml` alone; `lawcheck explain <path>` says it for one file.

**The law cannot see** a real name that is an ordinary word, or what a picture shows.

## 14. Talk with every thread

The design has it in its part 15. T3 on each computer holds the conversations. The desk holds what the person wrote on the page, and shows the rest.

```
 the page --look--> the desk <--round, threads, turns-- the carrier of each computer --reads--> its own T3
                       |  letter W12                          |
                       '------------------------------------> '--writes, once--> the thread
```

**A computer reads its own T3 and no other,** though T3 may be linked with more. **Its `computer.json` lets it:** `"talks": true`. The carrier asks for that word at each round, before it reads or writes anything of this part, so a desk that was tampered with cannot open it.

### The list

| | |
|---|---|
| **Who asks** | the desk, in its reply to `round`, as long as a page was looked at within the last minute |
| **How often** | the carrier reads the list every ten seconds then, and sends it only when its sum has changed. When nobody looks, nobody reads |
| **What goes** | at most 300 rows: id, title, group (id and name), project, lead or not, child or not, closed or not, since when it works, whether it asks in its own window, when the person last talked there |
| **Where it lies** | in the memory of the desk, with its hour, never on its disk. After a new start of the desk the agents of a sleeping computer are missing until it wakes |

**The rule for this list stands here once,** and whoever shows the same agents follows it:

- **In it is a thread that nobody else started,** here or on another computer: T3 names no parent, no workflow and no `delegatedFrom`, and it is no side talk. It is not settled, put off, archived, deleted or moved away.
- **A lead** is one whose title ends as `lasting` in `computer.json` says.
- **Groups** are those of T3, by the id of the group. In a group the leads come first, then the latest talked with, then by name. The groups stand by the latest talk of any member, and "In no group" is last.
- **A talk** is a message that the person typed there, wrote on the page or spoke. What agents and schedules write counts for nothing, nor does the `/compact` that T3 writes by itself (`idleCompaction`).
- **Closed threads, and those that another agent started,** are not in it, and there is no search.

### On the wire

`round` gets one field that a computer without `talks` does not send, and its reply one that such a computer does not get. So a computer goes on in the old form until somebody writes the word there.

```json
{ "do": "round", …, "talks": { "environment": "<id that T3 gave this computer>", "list": "<sum of the last list, or null>" } }

{ …, "talks": { "list": "open", "read": [ { "thread": "…", "turns": 20, "after": "<id of the last known message, or null>" } ], "next_ms": 1000 } }
```

`list` is `no` or `open`. The form takes `all` too, which no desk sends. Two calls bring what was asked for, and twice is as good as once:

| Call | What it holds |
|---|---|
| `threads` | the rows of the list |
| `turns` | one thread, and of each turn in which the person said something: its id, whether it `waits`, is `held` in the queue or was `cancelled` there, `works`, `asks`, has `ended` or was `stopped`, since when, what the person said there, and when it has ended the last message, with one `before` it where the turn was shared (below); and whether there are earlier ones |

What the person said has the id of the message, its hour, whether it came from the `page`, was `typed` or was spoken to `maya`, and the text. Of words from the page only the mark goes, for the desk has them. The last message is cut at 20,000 characters, and known shapes of keys and passwords are blacked out before it leaves (`src/asking/domain/secrets.ts`).

**`read` names two kinds of threads:** those that are open on a page, and those with words whose turn is not known to have ended. The second go on when nobody looks, or no answer could call the person. `cancelled` ends that too: a turn that was called off in the queue and whose message still belongs to it. When T3 moved the message into another turn, that turn counts. After seven days the desk stops asking for one, until somebody opens it.

**Agreed between those who build the two sides:**

- A computer forgets the sum of the list that it sent when it hears `list: "no"`. The desk says so also once to a computer whose list it has not, after a new start, and takes the list in the round after.
- `after` is null: the desk asks for the last twenty turns whole, and takes them in the place of those before.
- A thing that the person said in a turn has `answered: true` when T3 gave it to the agent as the answer to a question in its own window.
- `reply` with a mark `W` names the `thread` that says it. The one that got the words may, and one of the same title when that one is not open any more.

**While `read` is not empty the carrier comes back after one second,** else after five as today. So an answer is on the page within about two seconds of the end of its turn.

**The desk takes a thread only from the computer in whose own list it stood, or that brought a letter `W` into it.** The second it reads from the `ended` lines on its disk, so an answer also arrives after a new start and when nobody looks. For any other thread it answers `gone`.

### Words into a thread, once

**Where `talks` is off,** the letter names no `reply`, nobody is reminded and T3 is not read for it, and `reply` with a mark `W` is refused, by the command and by the desk.

**The coordinator's row** is the thread that the carrier names first of its title, which is the newest. Without such a row the page has one that leads to the talk of before.

**The letter of part 2 carries them, unchanged:** `begun`, the note on this computer, the message, `ended`, and whoever finds one begun looks for its mark first. New is only where it goes:

- **`to` names the thread,** by its id and title, and no longer the coordinator alone.
- **Which thread takes them,** in this order: the one named, when it is open; the one that took its place, by `placeOf`; the one named, when it is closed, for a message into a settled or snoozed thread opens it again. Never one that was archived, for T3 refuses it, never one that another agent started or whose project is gone, never one that was deleted, and never one that moved to another computer (`handoff.state` is `departed`), for T3 refuses a message there. Then the letter is `lost`, and for a moved one the desk hears computer and thread, for the link.
- **The person can take words back** until they are `begun`, and `use` never takes them, whatever they say.
- **The marks `W` are counted for each area by itself,** or a gap would tell one area that another was written to. So every look-up of a mark takes the area too. The first area's marks stand as before. Words to an agent of another area are written into `talk.jsonl` as an `again` line with `apart` (area, text, signature, thread), a kind that a desk of 0.1.18 reads and passes over, so on the way back it numbers its own words as before and shows nothing of the others.
- **A letter to a thread that asks in its own window** waits, and is looked at every five seconds in the database. The command `t3` is started only when that says that the thread takes letters.

**A letter must not become the answer to such a question.** `t3 thread send` gives a message to a thread that asks as its answer, and the thread may begin to ask in the moment between the look and the sending. So:

1. The carrier looks at `asks` in the database once more, right before it starts the command with `--json`.
2. It reads `delivery`. `queued` and a started turn come with the id of the turn, which it keeps beside the mark, in `talks.jsonl` on this computer. A line of a new kind in `asked.jsonl` or `brought.jsonl` would stop the version before from believing any answer.
3. `answered` is written down as such, with the turn that had asked: that turn gives the answer to `W12`. The page says it, and the carrier's next letter there is: "Your question in your own window was not answered. What came were words from the page. Ask it again if you still need it."

**T3 has a way in that only queues, and the carrier does not take it.** It is the tool `t3_thread_send` with `queue`, at the door of T3 for programs from outside. That door wants an approval that the person gives in T3, on each computer, with full access to all threads, and it ends after 30 days: words from the phone would stop then, and a key to the whole of T3 would lie on each disk. When `t3 thread send` can be told only to queue, the carrier uses that, and the third step goes. (Read in the program of T3 0.1.18, not tried.)

### The answer, and its way back

**The turn that holds `[front-desk W12]` gives the answer,** and nothing has to be remembered while it works. A turn that was cut counts together with the one that goes on from it. The link that T3 keeps says which one that is (`cameFrom` in `t3.ts`), and never the time between them.

**A turn can be shared.** T3 puts results of helpers and messages of other threads into a turn that runs, and its last message may be about those. So when a message that is not the person's came in after their words, `turns` also brings the last message that the agent wrote before the first of these, as `before`. The page shows both.

1. The carrier says in `turns` that the turn has ended, with what it wrote.
2. The desk writes one line `heard`: the mark, the id of the message, the hour and how the turn ended, and no text. Then it calls the device. After a new start it finds the line, so nobody is called twice.
3. The page shows the message under its id. The same id shows once, however often it comes.

**When the result comes after the turn,** the agent types `front-desk reply W12 "…"`. It is the call `reply` of today, now also for a mark `W`, only from the thread that got the words or the one that took its place. It has an `id`, so it arrives once. The desk keeps its text and its files, for no turn of T3 answers for it, and calls the device.

**Files of such a reply** go as the files of a question do: `--file <path>`, once for each. The call has `files` only when there are some, each with `name`, `sha256`, `bytes` and `type`, at most 24 and no more together than one answer takes, and the computer brings what the desk lacks. A path in the words brings no file. A desk before 0.1.17 refuses the call at `files`, and the command says that the two do not understand each other. Such a desk reads the files of a line already, so the way back loses nothing.

**A computer gets a file** of words only when the words are for a thread on it, or for the coordinator where the coordinator works. Words taken back give none.

**How a thread stands** goes with its turns, in the header `front-desk-thread`: the thread, then `open`, `archived`, or `newer` with the thread that took its place, which is the newest of its title and project. It stands beside the call and not in it, so a desk before 0.1.17 passes it over. A `newer` one gets the words, also when it is closed, and the old one is never opened.

**A closed thread has a field** only where its computer says that it brings words into one: each of its calls carries the header `front-desk-does: reopens`, which a desk before 0.1.17 passes over. Without it the page says "This thread is closed." and no words are taken.

**The agent may forget the mark,** so the plugin of part 3 helps it, twice:

| Moment | What the agent hears |
|---|---|
| a turn ends that got results of work which W12's turn gave away (`delegatedCompletion.parentRunId`, which `turn()` reads already), without a `reply W12` | "Hanna Wilk still waits for the result of W12. If you have it: front-desk reply W12 …" Once for each mark, which stands in `talks.jsonl` too |
| a session goes on after its memory was cut short | the marks of this thread that had such work and got no `reply`, at most three, of the last seven days |

### What is kept, and where

| | On the desk's disk | Only in T3 |
|---|---|---|
| words from the page, with files | yes, as today in `talk.jsonl` | the letter that brought them |
| a later `reply` | yes | |
| the agent's answers | only that and when one came | yes. In the memory of the desk while it runs, at most 20 MB, the oldest go first |
| words typed or spoken | no | yes |
| names of threads and groups | only of the threads to which words went | yes |

So a copy of the desk (part 9) holds no conversation. After a new start of the desk an answer comes back as soon as its computer calls; while that one sleeps, the page says so.

**The coordinator** on a computer with `talks` is a thread like any other, and its carrier sends no `talk` any more. What `talk.jsonl` has from before shows once, by the id of the message. On a computer without the word all stays as it is, and the page has one row for that coordinator.

**Sent needs nothing new.** `answers.jsonl` has every consent with its text, what used it up and what came of it. One view over it, `src/answers/views/sent.ts`, takes a `Seer` like all others.

### The load

Measured on a computer with 7,770 threads, a database of T3 of 12 GB, and a load of 14:

| What | How long |
|---|---|
| the list with its groups | 44 ms |
| which of them work | 80 ms |
| when the person last talked in each | 140 ms |
| all turns that ended since a moment, over all threads | 1.7 s. So nobody asks that: turns are asked for by thread, where T3 has an index |

So one look at the list costs about 0.3 s, every ten seconds, while somebody looks at the page. It starts no program. A list that takes more than a second is next read after a minute.

### Where it stands in the program

Each file fits a type that is there, so the law stays as it is.

| File | What it does |
|---|---|
| `src/asking/adapters/threads/t3.ts`, `src/asking/ports/threads.ts` | two questions more: the list, and the turns of one thread |
| `src/asking/domain/listed.ts` | the rule for the list |
| `src/asking/acts/tell.ts`, `bring.ts` | answers what `round` asked for; the order of the threads, and `delivery` |
| `src/asking/domain/turn.ts`, `src/words/typed/agents.ts` | a turn with `[maya]` in it is a talk with the person, so what a lead asks there stays there; the two reminders |
| `src/questions/forms/wire.ts` | the forms above |
| `src/talk/domain/`, `acts/`, `views/` | the lists in memory, words to a thread, `heard`; the agents and one talk, for a `Seer` |
| `src/page/state/agents.js`, `src/page/draw/agents.js` | the screens |
| `src/answers/views/sent.ts` | Sent |
| `src/answers/forms/maya.ts`, `domain/maya.ts`, `views/maya.ts`, `src/talk/views/agents.ts`, `src/doors/list.ts` | part 15 |

### What holds it

| Promise | A test |
|---|---|
| words come into the thread once, and their answer onto the page once | the run is cut after every write and call, on both sides, and begun again: one letter in the thread, one answer on the page, one call of the device. So too when the turn ended while the computer had no network, or the desk was off, or was started anew with no page open |
| an answer is never another's | a helper's result and a message of another thread come into the turn, before and after the first words of the agent: `before` stands on the page |
| words answer no question of a thread | the thread begins to ask between the look and the sending: the page says it, and the agent hears it. Words cancelled or held in the queue are told as such |
| no area hears of another | every thread, title and group carries a word of its own; all bytes to Mill are searched, also after a call for a thread of Attic. Marks have no gaps |
| without the word nothing leaves | the word is missing, `false`, misspelt, and taken out between two rounds, while the desk asks for everything: no title goes, and no words come in |
| words never pass as the answer to a question | `use` with each mark `W` says no, whatever the words are, and says why |
| nobody looks, nobody reads | the clock goes on for a day without a page: T3 is not asked once |

**Which version comes first:** the new lines of `talk.jsonl` are read one version before they are written, so the first version of this step shows nothing new. Words to a thread are a line of a new kind, `wrote`, and no new field in `said`: a version that does not know the field would pass over it and bring the words to the coordinator. Without that first version a new kind counts as a damaged line, and the talk and the alarms are gone from the page. After it, each computer is updated in any order. `"talks": true` is written on a computer when both that one and the desk have the version that knows it.

**What this does not stop:** what part 6 says of the page. And a program on the computer itself can write into T3 without Front Desk, and can begin a message with `[front-desk W12]`; `front-desk show W12` says then that no such words were given. A computer of another area can tell from `list` that somebody looks at the page now, and nothing more.

## 15. The page beside Maya

This part stands alone, for whoever builds Maya. Maya is a program on the person's Mac with a bubble that is always there. She can listen and speak. Front Desk is a page on the network of the person: questions of agents wait there, and the person talks there with the threads of T3.

**Each works without the other.** Maya writes to T3 and reads from it herself. Neither passes on a message of the other, and neither keeps a copy of a conversation: T3 is the only place. Which agents both show, and in what order, says "The list" in part 14.

### Who may ask

**Any program on a computer for which the page opens, and Maya is one of them.** The page has no login. So there is no difference between her and another program there, and none is claimed: `Origin` keeps out other web pages, and a program writes there what it likes. A key for Maya would shut nobody out, for whoever has none could use the page itself. So she gets none, and what follows is this:

- Her calls are doors of the page. She sends `Origin` with the address of the desk, letter for letter as in its settings.
- She can do by them what a hand on the page can, and less: no consent, and nothing that cannot be undone.
- A computer named in `no_page_for` finds nothing there, 404 with the bytes of any wrong address. So the person's Mac must not be in that list, and every computer where only agents work should be.
- **What an answer is worth** does not change: Front Desk counts it as the person's, wherever it was given.

### How many wait, and which

`POST <address>/waiting`, with `Content-Type: application/json`, every five seconds. `known` is the `state` of the last reply, or `null`:

```json
{ "form": 1, "known": "5f2c…" }

{ "form": 1, "same": true }

{ "form": 1, "state": "81ab…", "count": 2, "waits": [
  { "item": 141, "print": "1:…", "area": null, "from": "Returns portal", "kind": "decision",
    "title": "How should the last day for a return be shown?", "short": "Last day for a return",
    "stopped": true, "since": "2031-03-10T10:21:00.000Z", "by": null, "how": "pick",
    "options": [ { "pick": 1, "choice": "As a date", "leads": "…", "recommended": "Nobody has to count." },
                 { "pick": 2, "choice": "As days left", "leads": "…", "recommended": null } ],
    "link": "https://desk.example.com/#question/141" } ] }
```

| Field | What it says |
|---|---|
| `count` | the number that the page shows. The first in `waits` is the first there |
| `area` | `null` for the page's own, else its name. Show it with the question, and let no agent see it |
| `stopped` | whether work stands still until the answer |
| `by` | until when an answer is of use, or `null` |
| `how` | `pick`: it can be answered by the next call. `page`: only the link helps, and `options` is empty. That is so for a consent, steps, a question with files, and whatever cannot be undone |

A new question shows within about five seconds. A call that finds nothing new costs the desk little, so there is no held connection. The bubble shows the choices only when the person opens the question there. `waits` holds what the page counts: what waits for this person or for nobody by name, without what they put off. Asking it is no look at the page, so it wakes no computer to read T3. A call that does not fit is refused as `bad-call`, here and at the other two, in the form of the refusals below, with status 200.

### Giving an answer

`POST <address>/answer`. `id` is 16 to 64 letters, digits, `-` or `_`, made up anew for each answer, and the same when the call is sent again because no reply came:

```json
{ "form": 1, "id": "b7c1…", "item": 141, "print": "1:…", "pick": 1, "words": null }
{ "form": 1, "ok": true, "until": "2031-03-10T10:41:17.000Z" }

{ "form": 1, "take_back": "b7c1…" }
{ "form": 1, "ok": true, "until": null }

{ "form": 1, "ok": false, "why": "changed" }
```

`item` and `print` come from `waits` as they are. `pick`, `words` or both are there, and words beside no pick are an answer in the person's own words. It has the same effect as on the page: until `until` it can be taken back, and then it goes to the agent.

| `why` | What Maya does |
|---|---|
| `changed` | the question has a new wording: ask `/waiting` again and show it anew |
| `gone`, `answered` | it is closed, or answered elsewhere: put it away |
| `page-only` | open the link |
| `too-late` | it is with the agent. It can be changed on the page |
| `no-room` | the desk takes nothing now, also when it cannot read what it has written: say so, and try later |
| `bad-call` | a fault in Maya. Nothing was written |

Silence is no answer: the same call goes again. A field that is not named here is refused, and in a reply one that is not known is passed over.

- **All six fields of an answer are there,** with `null` where there is nothing. `words` that are empty or of spaces alone are none: beside a `pick` they count as `null`, and without one the answer is `bad-call`.
- **The same `id` again** gets what became of the first: `until` while the answer is held, `null` after that, or why it was not taken. The same `id` with another question or print is `bad-call`. After the answer was taken back, the same `id` is `gone`.
- **`take_back` can succeed after `until`,** as on the page, while no computer has begun to carry the answer. An `id` that the desk does not know is `gone`, and an answer that this call could not have given, one of the page with files of its own among them, is `page-only`.
- **`answered` when somebody was quicker** leaves the words on the page, under what was not taken.
- **Where the agent answered beside the question** and it waits again, the new answer takes the place of the one before, as on the page.

### The list of the threads

`POST <address>/agents`, when the list on the bubble opens, at most once in five seconds while it is open:

```json
{ "form": 1, "find": false }

{ "form": 1,
  "groups": [
    { "id": "…", "name": "Shop",
      "rows": [
        { "environment": "…", "thread": "…", "computer": "Studio", "area": null, "title": "Returns portal • Lead",
          "lead": true, "works": false, "asks": true,
          "talked": "2031-03-10T10:38:00.000Z", "closed": false, "silent": false } ] },
    { "id": null, "name": null, "rows": [] } ] }
```

- **Groups and rows are those of the page,** in its order, of all areas that it shows, from the same view. The group without a name comes last. A group without rows is left out.
- **`area`:** `null` for the area of the page, else the name of the area, as in `/waiting`.
- **`asks`:** T3 holds a question open there. **`talked`:** when the person last talked there, or `null`. **`silent`:** the computer does not answer now. The row stays, and `works` and `asks` are `false`.
- **The row that only leads to an older talk** with the coordinator is not there, for it is no thread of T3.
- **`find: true`** is refused, for there is no search: `{ "form": 1, "ok": false, "why": "no-search" }`.
- **An asked list keeps the computers reading T3 for a minute,** as an open page does. So the first reply after a quiet hour, or after a new start of the desk, can lack rows that the next one has.
- **No text of any message is in it.** Where no computer has `"talks": true`, `groups` is empty.

### The page in her window

| Link | Opens |
|---|---|
| `<address>/#question/141` | one question |
| `<address>/#agent/<id of the T3 environment>/<id of the thread>` | the talk with one agent |
| `<address>/#sent` | what was sent |

The two ids of a talk are those of `/agents`, each written as a part of an address. What is not there says so on the page: "This question is not here.", "This agent is not here." and "This thread is not here." A talk whose computer has not sent its list yet says "Looking for this agent…", for at most a minute. A closed thread of which the desk knows nothing counts as not there. A link to a talk with a part that could be no id, blank or longer than 200 characters, says at once that the agent is not here, and asks the desk nothing. The looking ends as soon as the person goes anywhere else. A question that the desk still has opens as it stands, also when an answer that was not taken keeps it out of the list. The page keeps its own look and does not know that it is in her window. It needs: light or dark as the Mac has it, a storage that lasts, for unsent words lie there, a file chooser, downloads, and the browser of the Mac for links that lead outside. Notifications are not turned on there. The window loads the address itself; the page refuses to stand in the frame of another page.

### Where a message began

**An answer comes back where its words were said, and that needs no mark.** Front Desk calls a device only for words that it brought itself. Maya speaks only the answer to a message that she sent, whose id T3 gave her. A turn that holds words of both is answered in both.

T3 has no field that says from which program a message came. So one fixed line stands in the text, for the agent to read and for the other window to hide:

| Who sends | The line | The other window |
|---|---|---|
| Maya | the last line of the message, such as: `[maya] Spoken by the person and written down by a program, so a word may be wrong. They listen now: answer in a few plain sentences. This is no yes to a text that goes out in their name.` | Front Desk hides a last line that begins with `[maya] `. Beside the words it writes "Spoken" when the line begins with `[maya] Spoken`, else "From Maya". When T3 names a thread that sent the message, it is an agent's and not shown as the person's |
| Front Desk | the first line begins with `[front-desk W12]`, and the last one with `These words count as if typed in the chat.` | Maya hides both and shows what lies between. Any other message that begins with `[front-desk ` is an answer or news, and she does not show it |

The words behind `[maya] ` change with the way, for the person may also type or read there; the beginning may not. The line proves nothing, for any program can write it.

**An answer to words from Maya may end with up to two more lines,** for her alone:

```
[place 1: exact words]
[choices: As a date | As days left]
```

She takes them out of what she shows, and the page hides them too: only as the last lines of an answer to words from Maya, and only when they read as exactly this form. Anything else stays as text. The page makes no buttons of them.

**What the person says through Maya is their ordinary message in T3:** "yes, go on" counts there as if typed. It is no yes to a text that goes out in their name, and not the typed yes that a client's systems ask for, except where `computer.json` says `"yes_everywhere": true`. The line that Maya adds is hers.

**A result that comes after a spoken talk has ended** comes as a question on Front Desk, so it is in `/waiting` too. The agent knows that from the skill `front-desk`.

### What holds it

`test/saved/answers/maya/1.json` has each call and each reply above as a saved example, and both programs can test against them. The forms of `src/answers/forms/maya.ts` say what fits, and `test/behaviour/desk/maya.test.ts` reads both. `form` stays 1 as long as fields are only added to replies.
