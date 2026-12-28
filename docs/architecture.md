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

**Nothing is asked twice.** Every call that changes something carries an `id` that the computer made up. When the answer to a call was lost, the same call goes again and gets the first answer. The same open question of the same thread gets its old number, and a thread that another agent started is told to ask that agent. `change` goes on only when the desk shows the number that was typed, of this desk: else the change would be written down under another one, and the old answer would go on counting.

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

These travel as letters: an answer (`141/2` is the second to question 141); the news that one was taken back, or that a question was put off or closed; and for the coordinator words (`W12`) and the news of a question, `Q141` (not built yet). `src/shared/domain/letter.ts` alone says how far one has come:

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
| `show 141` | fetches the answer, holds it against what was asked (below), and says yes or no with the reason. Words of the talk are never a consent. The technical details stand under the question, and like its text only when it reads as it was asked |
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

After two seconds the script lets go. Without the command or `computer.json` there is silence. A desk that does not answer is told in one sentence. A broken hook lets the turn end.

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
| the coordinator of an area | the news of its questions (not built yet) |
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
| the words about Whycheck in `AGENTS.md` of a repository | its questions stay in the chat. The agent keeps to this, and no code does |
| a part of the desk's settings, or it cannot be read | the service does not start, and says which line |
| which place of this computer's files counts, for both hold settings or nobody can look (part 9) | nothing is asked, brought or used here, and the service does not start |

### `computer.json`

`~/.oma/front-desk/config/computer.json` says where the questions of this computer go (before the move of part 9 it lies in `~/.config/front-desk`). `front-desk setup` writes it where there is none, from what somebody types there, and `desk.json` of a new desk from it. After that only `setup` changes `desk.json`, and the program reads both.

```json
{ "form": 1,
  "server": { "address": "https://desk.example.com", "key_file": "~/.oma/front-desk/data/computer/key" },
  "desk": "attic", "area": "Home", "name": "Studio", "lasting": " lead", "coordinator": "All projects lead" }
```

No file, or no `server`: this computer has no desk, and questions stay in the chat. A bad file is never taken for a missing one. An unknown field is a warning in `front-desk status`. **Desk and area come from this file alone,** so an answer of another desk counts nowhere here. So does `coordinator`, on its computer the title of the thread that coordinates the area: a desk names no thread whose talk it wants to read. `network` and `pages`, from before, are known fields that nobody reads, and `setup` leaves them where they stand.

`copies` is the folder for the copies, as a whole path or from `~/` on, such as `"copies": "/srv/copies/front-desk"`. A service that runs the desk itself fetches none, for the copy would lie beside what it is a copy of.

### `front-desk setup` typed again

- **It compares fields and no text:** for `computer.json` those that the line can say, for `desk.json` the person, the port, and key and area of each computer that the line names. A port that the line does not say is neither compared nor changed. What stands there besides is neither compared nor changed. A path counts by where it leads (part 9).
- **One function decides,** `src/people/forms/desk.ts`: out of the text and the line it makes `same`, `differs` with a list, `needs` with the missing line, or the new text with a list of what changed. The act only reads, asks it and writes. The new text goes through `readDesk` before it is written, so what no desk would open is never there.
- **A new area** goes to the end of `areas`, for the first one is that of the page. Its `first` is 100,000 above the highest there. No `coordinator` and no right comes with it. `no_page_for` is neither compared nor changed; where it is missing, `setup` says that the page opens for nobody until it stands there.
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
| `page: "no-list"` or `"no-address"` | the first as long as it holds. The second when the last call for the page had no address that counts; the next one with an address ends it | 5 |
| `opens_on`, a list of `{ "computer", "area", "from" }` | the list names somebody, and a computer of another area than the page's own last called from an address that is not in it | as ever |

The desk keeps the last address of each computer in its memory alone. It writes it into no file and no log, and tells it to nobody else. The log of the service has the first field, once at each change.

**What this does not stop:**

- Whoever is in the network and not in the list can answer: a program too, and an agent on such a computer.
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

- **`network`, `first_keys` and the keys in `desk.json`** are known fields that nobody reads. They stay, for 0.1.8 starts only with exactly the keys that it once took. A new `desk.json` has none of them.
- **`people.jsonl` is read for two things:** what was read, and which keys were ended, by a line `end` or as `taken` by new digits. Every other old kind of line is passed over, and none counts as damaged.
- **What an ended key had signed and what has not gone out stays back,** an answer as well as words to the coordinator. The desk of 0.1.8 leaves such words lying without a line that says so, so the reason has to be worked out again from the ended keys. `"none"` is never one of them.

## 8. The programs around it

| Who | How | When it is silent |
|---|---|---|
| **a computer with agents** | it calls the desk, never the other way round | "Studio has been silent since 9:15", and its letters wait |
| **the coordinator** of an area, a lead | letters. Of a turn in which the person wrote, the carrier brings back what they typed in the thread and the last message, with keys and passwords of known shapes blacked out before they leave. None of it is shown as an answer | after a minute the page says what the words wait for. They go in by themselves, once |
| **Engine Room**, which shares out the computers | the desk runs its command on the same computer: `status --json` gives the whole state, every 5 seconds while somebody looks; `out`, `in` and `rent` pause, resume and switch renting, and answer in words for people. Such an act is done when it ends with 0, whatever the state shows, for two equal pauses look like one. It is refused when its words say that nothing changed, and else nobody knows. The state is asked for right after it. `in` lets a group in for everybody, so the desk looks once more before it, and does not send it while a program holds the group. One act goes at a time, by the name of the whole group, and once more within the minute when nobody knows | the last state, with its hour, and no buttons |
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

**What Engine Room says** are facts and codes, and the page writes the sentences. Without Engine Room there is nothing about computers, without `may_steer` no button. Only whoever runs the page sees it.

An unknown word is shown, never left out. Every call has a limit: time, size, no redirect.

**An alarm** is a message and no question: a name, who says it, since when, what happened. The same name from there calls once, until `--over` ends it. It calls at night when it says that it may not wait.

**The desk itself can send one,** when the copy of part 9 is too old. `src/people/domain/may.ts` makes the `Seer` for it, with the right `alarms` and the area of the page. Its name is `the copy`: with a space in it no computer can send it. The page writes its sentence, in the hours of whoever reads. It waits until 7:00.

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

On each computer that acts: `computer.json`, `wording.json` and the key, written when it is set up; and `asked.jsonl` (what was asked there, which letters it brought and what was used), `brought.jsonl` (into which thread each letter went) and `letters.json`, written by the program. On the desk's computer also `beside.json`: in which folder its desk is. Only a desk at an address that `computer.json` there names writes it, and of two such the first; so one that is tried out beside it changes nothing. Where copies are kept there is also `copies.json`, and after a return of the desk `went-back.json`. `keys.jsonl`, `worded.jsonl`, `not-theirs.jsonl`, `prints.jsonl`, `doubts.json` and `unlike.json` lie there from 0.1.8. Nobody reads or writes them, and they stay for the way back.

**The form** is a journal: one line of JSON for each thing that happened, on the disk before anybody hears "done". Each form has a number, a reader for the number before, and an example that a released version really wrote (`form-has-an-example`), held by its sum. **A new form is read one version before it is written,** so the version before can always take over. Whatever a version has written opens under the one before it: what is new stands where that version does not look, such as in a file of its own, until it can read it. One form breaks this on purpose: after a return no version before 0.1.8 starts (below).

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

### Where the files of a computer lie (not built yet)

```
~/.oma/front-desk/
  config/          computer.json, wording.json
  data/computer/   the key, the journals and everything else that the program writes for this computer
  data/desk/       the desk, where the start of the service names this folder
  data/late/1/     what a version before wrote beside the move, until it is taken in
  data/service.lock
```

Until the move is built, the files of a computer that already has them stay in `~/.config/front-desk`, the old place, and only a new computer begins here.

| File | What it does |
|---|---|
| `src/shared/domain/place.ts` | names both places, says which file belongs to `config/`, which place counts, and where a written path leads. The only file that knows either name (`place-in-one-file`) |
| `src/shared/ports/place.ts`, with its two sides | what lies at each name, the holds, and each step of the move as one call |
| `src/shared/acts/move.ts` | the order of the steps, there and back, and the lines that came late |
| `src/shared/adapters/file-store/own.ts`, `src/shared/adapters/journal/own.ts` | the ports of today for the files of this computer. They take a name and look for the place with each call |

**Which place counts:** the old one as long as it is a folder and `data/computer` is not there. Else the new one. Is `computer.json` at the old place and `data/computer` there too, neither does. A link to a folder is as good as one, and never moves. Only "nothing of this name" means that something is not there. A link that leads nowhere, a missing right or a disk that does not answer is "could not ask", and closes: an empty memory in its stead would forget a used answer.

- **What is missing at the old place is looked for once more,** with the place asked anew, before anybody hears "nothing there". The move may have come between. A file where the folder was counts as missing.
- **Reading and writing never make `data/computer` or the old folder.** Only the move, `setup` and `go-back` do. Else a command that runs during the way back would make an empty new place, and that one would count.
- **A path in `computer.json`, and the folder at the start of the service,** lead to the place that counts, whichever of the two they name. Every other path stays as it is.
- **`~/.oma/front-desk` belongs to this account alone,** 0700. The service and `setup` see to it with each start.

**`data/service.lock`** lies outside `data/computer`, so no move takes it along. Every service shares it as long as it runs, so a second desk can be tried out beside the first. `setup` and `go-back` share it while they work. Who moves needs it alone.

**The move** comes before anything else in `src/programs/service.ts`:

1. It takes `data/service.lock` alone. Of the old folder it takes each hold that is there, `letters.lock`, `doubts.json.lock`, `copies.json.lock` and `beside.lock`, and makes none that is missing. Is one taken, nothing moves, and the old place goes on. So it does behind a link, on another disk and on Windows.
2. It makes the folders and writes the two settings into `config/`, each on the disk before the next step.
3. It renames the old folder to `data/computer`.
4. **At once, before anything is flushed,** it lays the file under the old name, in the way that fails when something lies there. Is it a folder, a command of a version before has made it: it goes to `data/late/` under the next free number, and the file is laid again. With a `computer.json` in it the folder stays, and neither place counts. Then both parents are flushed.
5. It takes the two settings out of `data/computer`, and lets go.

Each start does steps 4 and 5 when they are missing. The desk, the carrier and the copier begin only then.

**Lines that came late.** Between steps 3 and 4 a command of a version before can make the old folder again. On Linux that happened in 7 of 40 moves beside three programs that wrote without a pause, and each time a line that had been called written lay there. It may be the use of an answer. So:

- **As long as a journal lies in `data/late/` or in a folder at the old place, nobody reads the one of the same name.** Whoever wants to waits for it as for the hold, and then hears "could not ask". So nothing is a yes meanwhile.
- **The service takes them in** when nothing has come to that folder for a second. Under the hold of the journal each late line gets its place by its own hour, before the first line with a later one, and the whole is written with `keep`. A line that is there word for word is not written twice, so a cut costs nothing. Then the late journal goes.
- **A use is for good,** wherever its line stands, so no late line frees an answer. A taken back answer stands at the desk, which no move touches.
- **A line that cannot be read, or has no hour,** leaves its journal where it is, unread, and `status` ends with 5 and names the folder. So does anything in it that is no journal.

**`front-desk move-back`** needs `data/service.lock` alone, and takes in first what came late. Then it writes the settings into `data/computer`, with each path into the new place turned into one of the old, since the version before knows no other. It takes the file away, renames `data/computer` to the old name and takes the settings out of `config/`. Cut before the rename, the new place counts and the next start tidies up. Cut after it, the old one counts. A folder at the old name ends it with 1.

**What this does not stop:** a backup of `config` and `data` that is brought back knows nothing of an answer that was used after it. The design says what a person does then.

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

1. All that is checked, before anything is written: the target folder is missing or empty; this computer has no `computer.json`, or the one that an earlier try of the same return wrote; the newest copy is whole, by the same reading as when it was made; its `version` is not above this one; it names `--name`; the clock stands behind the copy; nobody answers as a desk at the address; `readDesk` takes the new `desk.json`, so no key stands there twice, as on the computer that kept the copies, and no `first` is too high.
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

**Between a new computer and a desk of 0.1.8, and between this desk and an open page of 0.1.8,** the forms on the wire stay. The next version drops what stands here:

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

**Back to 0.1.8** the other way round: `no_page_for` out of `desk.json`, then the version on the desk's computer, then on the others. No line has to go:

- Every kind of line that this version writes, 0.1.8 reads. **`asked.jsonl` never gets a line `good`:** for 0.1.8 that is its own check of a signature (`decided-in-one-place`).
- An answer without a signature is no yes there. One that no agent had fetched the desk of 0.1.8 takes back, as one of a removed key.
- **After a `go-back` with this version nobody goes back to 0.1.8.** Nothing stops it, but this version writes down no end of a key, so one that was ended after the copy would count there again. A fault is mended forward.
- A desk or a computer that was set up new with this version has no keys of persons and no `network`, and 0.1.8 cannot work with that.

**With the move** (not built yet) no form changes, on the disk or on the wire. So each computer moves by itself, in any order, and the desk's comes last only because the most hangs on it:

| Step | Why there |
|---|---|
| 1. every program from outside that reads the old place looks at both, and none writes there any more | after the move it finds a file where a folder was |
| 2. the command and the service of a computer together, then a new start of the service | a command of the version before writes nothing after the move |
| 3. when nobody goes back any more, the programs from outside forget the old place | |

**Back to the version before:** end the service, `front-desk move-back`, install that version, start it. A desk in `data/desk` opens there too, in the same folder. `setup` may have added an area meanwhile; the version before knows areas, but not the look at the next number.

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
| **An old answer keeps its worth, and no more** | | the journals that 0.1.8 wrote are opened, on the desk and on a computer: what was used stays used, what was not is used once, what an ended key had signed and had not gone out never goes out. 0.1.8 opens what this version wrote, and calls none of its answers signed | |
| **Nothing that was written gets lost** | `place-in-one-file` | drafts, answers and words of a world are found somewhere after every move. The files of a computer move there and back, cut at every step, beside a command of the version before (not built yet): every line that was called written is read afterwards | one writer at a time, and what came late is closed until it is taken in. **Limit:** a backup knows nothing that came after it |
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

**No test waits, and none can hang on the speed of the computer.** The clock is a port, for the page too, and a test moves it. A test of behaviour starts no program and opens no port. `test/run.mjs` counts processor time and programs, and fails a test that stands still. The container takes only exact versions (`container-is-pinned`).

**One test for questions of Whycheck**, with two areas. Studio asks with the line of the design in the details. Hanna answers, and once more while the thread is closed. Attic, of the same area, finds the mark of the second answer by the product, and `show` gives it line and answer. The coordinator closes a second question with that answer, and `show` names the first one there. Mill, of the other area, hears of both what it hears of a question that never was.

**The copy and the way back** are played in the world of two areas. Studio keeps the copies, and in one test Mill asks for them. The copy is cut at every write and call and begun again, and so is `go-back`, after Attic died and a new computer got its address. Beside what part 11 names:

- a journal is written anew between two pieces, a line cannot be read, the disk is not plugged in or full, a file is damaged on Attic;
- the clock goes on for 51 hours, by day and by night, and Attic was off meanwhile;
- two returns to one copy, a minute apart and a day apart: no number and no mark comes twice;
- an answer had been in its ten seconds, on its way, begun, and in the thread when the copy was made;
- a question whose asker never heard the number is asked again after the return;
- Mill hears of the return nothing that tells how much Home has asked.

**The move of the files** (not built yet) is played on the invented disk, which learns to rename a folder and to hold a file under a folder's name. One world has the move and a command of the version before at once, held after each step; another has the way back. Each is cut at every step and begun again, and what is asked afterwards is the same as without a cut. Beside that:

- the late lines hold a used answer, a letter that was brought, a question; one of them cannot be read;
- a path into the old folder, into the new one, written out whole, and into neither, before and after the move and the way back;
- a second area comes with `setup`, and every door is asked from both sides, as in the world of two areas. Its row begins too low, and it gets no question;
- each line of `setup` is typed twice.

**On real files,** in `test/contracts/`, on Linux with every run and on macOS before a release:

- A journal is held with half a line in it, and another program adds one. The rest between two tries is handed in, so the test finishes the first line and lets go right there, and waits for nothing. Both lines are whole. Without the hold no rest comes, and the test is red.
- Four programs add to one journal at once, and every line that was called written is there.
- The program of 0.1.8, saved with its own way to the files, asks and uses an answer; the move runs; that program is refused; the way back runs, and it reads everything that came meanwhile.

**From outside,** in `test/outside/`: the shipped service is started once, and every kind of asker tries every door: the page, a refused address, another origin, a computer, nobody in particular. Then the command as it is typed, and the script of the plugin.

**Beside the version before,** with its saved programs in `test/saved/programs/`: a computer of this version asks a desk of 0.1.8, the desk is updated under it, an open page of 0.1.8 answers, and then all of it goes back.

**What needs a real browser,** at most twelve tests, in Chromium and in WebKit: the `Origin` that each sends, for the page itself, for another page and for a name turned to the desk; the locked frame, the worker, the policy, no network and back.

**What only a real iPhone shows** is one list for one sitting. `sim/main.ts`, given the address of a page, opens an invented world behind the real doors for it, and never ships.

**Every contract** (`test/contracts/`) runs on the invented and on the real side, or on saved examples of a program that cannot be started.

## 13. The law

`lawcheck check --full --strict` judges the repository, and `node .lawcheck/faults/plant.mjs` plants some 280 mistakes. The hook `.githooks/pre-commit` asks the law before every commit, and the job `check` at GitHub asks all of it again with the types and the tests (`checked-by-a-machine`). A looser rule or a new exception in `allowed.mjs` is a question for the owner of the project.

**What each rule stops and why, and what each type may use,** stands in `.lawcheck/law.yaml` alone; `lawcheck explain <path>` says it for one file.

**The law cannot see** a real name that is an ordinary word, or what a picture shows.
