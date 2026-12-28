# Front Desk: architecture

For whoever builds Front Desk. [The design](<design.md>) says what a person sees. This page says how the program is built, and which rules in `.lawcheck/` keep it so. [The signed answer](<signed-answer.md>) holds the exact form of what a key signs. What has no code yet says **(not built yet)**.

The names are those of the design. Hanna Wilk answers. Front Desk runs on Attic, her computer that is always on. Her agents work on Attic and on Studio. Returns portal is one of her projects. Halden is an area kept apart on the same desk, with a computer of its own, Mill.

## 1. What runs where

```
 Hanna's phone            Attic                                 Studio, and every computer with agents
   the page  --https-->  the network's own program
   (her key)               |  (certificate, renewed by itself)
                           v 127.0.0.1                             an agent types: front-desk ask
                         the desk  <------ signed calls ---------  the command
                           |  |                                    the carrier --> the thread of that agent
                           |  runs: Engine Room                      |  compares the page, checks each signature
                         files under one folder                    its own list of keys
```

| Piece | Where | What it does |
|---|---|---|
| **The page** | the browser | draws, keeps drafts, signs. Nothing else can sign for a person |
| **The desk** | one computer | keeps questions, answers, the talk, the people and their keys, and calls people |
| **The command** `front-desk` | every computer where agents work | asks, takes back, finds, and says whether an answer is good |
| **The carrier** | the same | brings an answer into the thread that asked, once, and compares the page with the one it knows |
| **The plugin** | the program that runs the agents | tells an agent at the start of a session that there is a page |
| **The copier** | the one computer that the settings name for it | fetches the whole desk once a day, and makes a desk out of such a copy (part 9) |

Attic has all but the copier, with desk and carrier as one service. Studio runs its copier beside the carrier.

It is TypeScript that Node 24 runs without a build, and plain JavaScript for the page. A browser gets the file of the repository, byte for byte; only so can the page be compared (part 6). There is no package from outside.

**The computer that acts believes nobody but the key.** The desk checks a signature to keep rubbish out. Whoever is about to act on an answer checks it again, with its own copy of the checker and its own list of keys. So a desk that was changed can hide an answer, but it cannot make one.

## 2. A question, and its answer

### Asking

1. An agent fills in the fields that `front-desk template <kind>` prints. There are three kinds: a decision with two to four options, a consent to an exact text, and steps that only the person can do.
2. `front-desk ask <file>` checks the fields, signs the call with the computer's key and prints a number at once; `--check` only tries it.
3. The desk checks the same fields with the same file, `src/questions/forms/wire.ts`. A field missing or one more is refused by its name.
4. The desk writes the question into its journal, with its number and its print, and calls the person when work stands still.
5. The command works the print out again from the reply and writes it into `asked.jsonl` with number and thread, and the sum of the words into `worded.jsonl`. A print that does not fit is a fault, said aloud.

**Nothing is asked twice.** Every call that changes something carries an `id` that the computer made up. When the answer to a call was lost, the same call goes again and gets the first answer. The same open question of the same thread gets its old number, and a thread that another agent started is told to ask that agent. The computer takes an old number only for words that it asked under that number itself, now or before they were changed (`worded.jsonl`): a changed desk could give a new question the number of an answered one, and the old answer would count for it. A question that was changed under a version up to 0.1.3 has no such line for its first words, so these are refused too, and the agent hears that this is no alarm. `change` goes on only when the desk shows the number that was typed, of this desk: else the change would be written down under another one, and the old answer would go on counting.

**What may stand in a question.** The code refuses what holds for everybody: a limit that is passed (400 characters for what a choice leads to, 200,000 for a text to agree to), a password or a key, a character that nobody sees or that turns the direction of a text. What depends on a language or a house stands in `wording.json` beside `computer.json`: patterns, each with the sentence that the agent hears. A bad file is said aloud, and the question goes out.

**A question changes in its place.** `change` puts a new wording under the same number, with a new print, and calls the person again. An answer to the old wording that arrives later is refused. `withdraw` takes a question back, and is refused when an answer is already here. With `quotes` it holds the words by which the person settled the matter in a chat.

**Only the asker may do either:** the same computer, from the same thread or the one that took its place. The coordinator may close a question that was answered before, and the asker gets a letter that says why. The person can still answer it.

### Answering

1. The page gets the question through a view made for this person, works out the print a second time and draws from that same object.
2. Hanna presses an answer. The page builds the signed text in `src/shared/both/signed.js` and signs it: with the session for an ordinary answer, with the finger for one that cannot be undone and for a consent.
3. The desk checks the signature, that the key counts, that this person may answer, that the print still holds, that a consent carries the sum of all that goes out, and **that a finger signed what needs a finger.** It writes the answer down as `kept`. For ten seconds "Take back" ends it there. After a restart that same moment counts. Then it is a letter.

**The desk knows an answer again** by its key, print and moment. A phone that never heard the reply sends the same one and gets the first reply. While one is `kept`, a second is refused. A later one is a new letter that says which it replaces.

**The desk judges the signed text alone,** so a restart between the touch and the finger does no harm. Only a changed print, a key that ended or a question that is gone makes an answer old. Anything else that a finger signs counts once, within five minutes.

### The letter

These travel as letters: an answer (`141/2` is the second to question 141); the news that one was taken back, that a question was put off or closed, or that a doubt is over (part 6); and for the coordinator words (`W12`) and the news of a question, `Q141` (not built yet). `src/shared/domain/letter.ts` alone says how far one has come:

| State | When | What the person reads |
|---|---|---|
| `waits` | the ten seconds are over | after a while: nobody has read it, and why |
| `begun`, with the thread | the carrier has checked it and is about to write it into the thread | the same |
| `ended` | it stands in the thread | "In the thread of Returns portal since 10:33" |
| `read` (not built yet) | the thread began to work on it | nothing |
| `lost` | no thread is open for it | "Nobody has read your answer yet", with a way to the coordinator |

1. The carrier asks the desk for letters to the threads of its computer. A letter goes to the thread that asked. When that one is closed it goes to the newest open thread with the same title in the same project of T3, but only when the title ends as `lasting` in `computer.json` says. Any other closed thread is `lost`.
2. It checks the signature, and tells the desk `begun`. Whoever says it second is refused and hears who has the letter.
3. It writes the mark, the sum of what was signed into `asked.jsonl`, and the thread into `brought.jsonl`, so that a changed desk cannot bring the same words again, under another mark or into the next thread of the coordinator. For a letter of version 0.1.0, which wrote down no thread, it looks into all threads. Then it writes the letter into the thread. The first line holds the mark, `[front-desk 141/2]`. Then come the question, the answer word for word, whether it is signed, and what to do next.
4. It tells the desk `ended`.

**A letter comes once.** Whoever finds one `begun` looks for it in that thread first, by its mark and by what was signed in it: a desk that lost its folder counts from the first mark again, and an old `W1` in the thread is another letter. Only when it is still missing after two minutes does the carrier write it again. `front-desk release` lets one go that nobody can settle, after somebody has looked.

**One letter at a time, answers before words,** and none into a thread that waits for an input.

**An answer still waiting can be taken back,** and no letter goes. After `begun` the thread gets that news.

**Without such threads** an agent types `front-desk wait 141`. It ends with the same letter, checked in the same way, and says `begun` and `ended` like a carrier. So do `show` and `use` there, for a question that was asked outside every thread: whoever typed them has read the answer. In a thread they say nothing of it, for the carrier brings the letter.

### Acting

| The agent types | What this computer does |
|---|---|
| `show 141` | fetches the answer, checks it (below), and says yes or no with the reason. Words of the talk are never a consent. The technical details stand under the question, and like its text only when it reads as it was asked |
| `find <words>` | hands on what the desk finds in this area: questions, each with the answer that holds, its mark before it. It checks no signature |
| `use 141 --pick A`, or for a consent `--text` and a `--file` for each file | the same, and has the desk use the answer up. No, when another choice was picked, when anything else is about to go out, or when words or files stand beside the pick: it prints them, and only then `--words-read` counts, for this very answer |
| `done 141`, or `--unknown` | says that the act is done, or that nobody can tell. Refused before anybody has begun. Only the computer that took the answer can say "done"; the asker can say `--unknown` for it |
| `use 144 --text … --place … --to … --file …` | the same, for a consent of another area (part 5) |

**The check:**

1. The checker says `good`, with the keys that count on this computer. An answer that was good here once stays so when its key ends.
2. The print of the question in the letter is worked out again and is the one that was signed.
3. A question that cannot be undone, and every consent, has the strength `finger`.
4. Desk and area are those in `computer.json`. On the computer that asked, the question is the one that was asked there, and no later answer to it is known.
5. The page was right when it was signed (part 6).

**One consent orders one act,** on whichever computer. `use` checks first, then writes the use down here with the `id` of its call, then has the desk write it, and only then says yes. A lock lets one at a time through. From then on nobody can take the answer back, and a second one hears no and who has it, even when the desk has forgotten the first. A yes that was lost comes again when the same thread types the same, unless the person has tried to stop it meanwhile. A yes that was heard never comes again.

**The command ends with** 0 for yes and 1 for no. With 3 there is no desk or a silent one, so the agent asks in the chat. With 4 nobody knows whether the call arrived, so it types the same again. `front-desk help` has the rest. Nothing but 0 is a yes.

## 3. The parts of the program

An area owns all its layers. The path of a file says its type.

| Area | What it knows | May use, beside `shared` |
|---|---|---|
| `words` | the English sentences, what stands in braces | |
| `people` | people, their keys and devices, **who may see what**, the check of a signature | |
| `print` | the list of all that the page consists of, its print, the comparison | |
| `questions` | a question and what became of it; the form of all that goes between a desk and a computer | `people` |
| `answers` | the ten seconds, the letter of an answer, using it up, "not now" | `questions`, `people` |
| `talk` | words to and from the coordinator, alarms | `people` |
| `computers` | what Engine Room says, pause and rent | `people` |
| `calls` | whom to call, when, with which sentence | `people`, `words` |
| `asking` | the computer that asks and acts: which desk is its own, its threads, the keys that count here, what it asked and saw | `people`, `questions` |
| `copies` | of what a copy of the desk consists, when it is whole, which ones stay, what going back to one writes | `people`, `questions` |

Five things are put together in `src/apps/`:

| Program | From |
|---|---|
| the desk | all areas but `asking` |
| the page's files | `print`, `words` |
| the carrier | `print`, `asking`, `people`, `questions` |
| the command | the same, and `copies` |
| the copier | `copies`, `asking`, `people`, `questions`, `answers`, `talk` |

The copier alone opens a folder with everything in it away from the desk. So the carrier still holds no `answers` and no `talk`. `front-desk go-back` and the service of the named computer start it, and nothing else does.

The layers of an area are `domain/`, `forms/`, `ports/`, `acts/`, `views/`, `adapters/` and `offers.ts`. `src/careful/` holds the one way to start a program, to change a file, to ask another computer and to listen.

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

The page's own policy says the same to the browser. It ends with `require-trusted-types-for 'script'; trusted-types worker`. Only `notices.js` may make a policy, and that gives back `/worker.js` alone, for Chrome starts no worker without one.

**The worker** only shows what a call brought and opens the page. A message that it cannot read still shows that something waits.

**The page never asks for a finger twice at once, and never by itself.** A question that is read must not move.

**Of a long talk only what changed goes to the page.** The desk sends the talk in parts of about sixteen entries. The page names those that it has, each by its sum, and the desk leaves them out. When one is missing after all, the page asks once for everything.

**Nothing is fetched between the touch and the finger,** or Safari refuses. The page holds beforehand all that goes into the signed text. That is good for one minute after the desk last spoke, and old at once when the page comes back into sight. Then the buttons that need a finger wait until the desk has spoken.

**A phone keeps what it was installed with:** the addresses of the manifest, the icons and the worker, and the manifest's `id` (`installed-for-good`).

**Letters and pictures** are known by name (`pictures-and-fonts`), because no rule can read them. `node test/icons.mjs` draws the icons from `docs/icon.svg`.

## 5. Who may see what

`src/people/domain/may.ts` is the only file that says it. Out of a person or a computer it makes a `Seer`, and nobody else can make one.

- **Whatever leaves the server is made by a view,** and a view takes a `Seer` first (`view-is-for-somebody`). Whatever reads the book of questions or answers takes one too (`book-is-read-for-somebody`).
- **What somebody may not see is not there.** No count includes it, and asking for it gets the answer of something that never was.
- **Every door stands in `src/doors/list.ts`,** with who may ask. `anybody` is allowed for five: the page, whether it is up, signing in, the eight digits and a new device's wish to join.

**A computer** signs each call with its own key, over the door, the moment and the bytes. The desk knows it by the public half in its settings and takes nothing that is over five minutes old. It can never answer. Five things only a computer may do that the settings name for each of them:

- send an alarm, and print the eight digits for a first phone;
- take a consent of another area, and fetch all answers of its own;
- fetch the copy of the whole desk.

**The copy goes past every wall between the areas,** so it has a wall of its own. `"copies": "Studio"` in `desk.json` gives one computer the right `copies`. A name that is not among the computers, a list, or the field in the settings of a computer alone: the service does not start. Each view in `src/copies/views/` is one choice, `hasRight(who, 'copies') ? … : null`, and takes what reads the journals, not what was read. So nobody else gets a byte or makes the desk read one (`view-is-for-somebody`). Any other computer hears `not-yours`, and a piece is not there for it.

### Areas on one desk

An area is work kept apart. **It comes from the computer that asks:** the settings name one beside each computer's key. No call names an area, and a key without one is refused. The area stands in the question, in its print and in what is signed.

| Who | sees of an area |
|---|---|
| a computer of it | its questions, answers, files and letters, and the keys of its people |
| the computer named under `copies` | everything, of every area, in the copy. In every other call it sees its own area alone |
| a computer of another | nothing. Where the settings allow it, `use` can take one consent, and it hears of the keys that sign there |
| the coordinator of an area | the news of its questions (not built yet) |
| a person | the areas in the settings for that person. One of them is the page's own, with the talk, which only whoever runs the page has. A question of any other says whose it is, and a notification of it only that |
| whoever runs the desk's computer | everything: there is one store |

**A gap must not tell either.** Each area counts its questions in a row of its own, from a number in the settings. A file counts as here only for whoever may see it or brought it, or its sum alone would fetch it.

**What is written into a repository is outside this wall:** whoever has the repository reads it, of whatever area. So an answer goes into one only where one area alone works. No computer can find that out, for it hears nothing of another area. Whoever knows them all says it in the repository.

**`use` from another area is told** the text, the place, the recipient and the files, letter for letter. When one is missing or does not fit, the answer is that of a number that never was. When all fit, a no has its reason: refused, taken back or begun; the words of a refusal stay. A yes comes as it was signed, with the person's words and the names of added files. What is in those, only the asker can say. The computer checks it before it takes this very answer. The settings name only a computer on which that area may be read.

**What this does not stop.** The page opens the questions of every area. Changed for minutes, it could send them all away, and the comparison of part 6 finds that only afterwards.

### What is missing

**Missing, unknown or misspelt means closed.** A settings field is named so that `true` opens, and nothing else does. In the code a field that closes, such as `removed`, is asked in one shape only, `=== false` (`missing-means-closed`).

| Missing | What follows |
|---|---|
| the list of a person's projects | that person sees nothing |
| a consent that names nobody | it waits for the person who runs the page, and is refused when the area is not open to them |
| whether a question can be undone | it needs a finger. Only `permanent === false` takes it out |
| a key in this computer's own list | the answer is not signed, for this computer |
| the area of a computer in the desk's settings | its calls are refused |
| `pages` in `computer.json` | this computer can check no signature, and `status` says so |
| `network` in `computer.json` | this computer cannot compare the page: `cannot-check` (part 6) |
| `doubts.json` | the same. Where the desk names no other computer, its carrier writes there every minute that nobody compares |
| `copies` in `desk.json` or in `computer.json` | no computer gets a copy, or this one fetches none |
| `coordinator` in `computer.json` | this computer takes no words and brings no talk |
| the words about Whycheck in `AGENTS.md` of a repository | its questions stay in the chat. The agent keeps to this, and no code does |
| a part of the desk's settings, or it cannot be read | the service does not start, and says which line |

### `computer.json`

`~/.config/front-desk/computer.json` says where the questions of this computer go. `front-desk setup` writes it where there is none, from what somebody types there, and `desk.json` of a new desk from it. After that the program only reads both.

```json
{ "form": 1,
  "server": { "address": "https://desk.example.com", "key_file": "~/.config/front-desk/key" },
  "desk": "attic", "area": "Home", "name": "Studio", "lasting": " lead", "coordinator": "All projects lead", "network": "example.com", "pages": ["https://desk.example.com"] }
```

No file, or no `server`: this computer has no desk, and questions stay in the chat. A bad file is never taken for a missing one. An unknown field is a warning in `front-desk status`. **Desk, area and the addresses on which a key may sign come from this file alone,** or a changed desk could name its own. So does `coordinator`, on its computer the title of the thread that coordinates the area: a changed desk could name any other and read its talk.

`copies` is the folder for the copies, as a whole path or from `~/` on, such as `"copies": "/srv/copies/front-desk"`. A service that runs the desk itself fetches none, for the copy would lie beside what it is a copy of.

## 6. What the computers compare

A page changed on its server could show one answer and sign another. So the carriers compare it.

**The print covers everything a person sees.** It is one sum over every file that a browser may get, with its address, headers and bytes.

**Every header counts,** by name and value, but six that cannot change a page: `date`, `server`, `content-length`, `connection`, `keep-alive` and `transfer-encoding`. The name of the private network in the policy line comes from `computer.json`.

**A computer knows the print from its own installation, never from the page.** When a version starts there for the first time, the carrier works the print out from its own files and writes it down once. From then on it believes that line, so a file changed later is found, also on the desk's own computer. The version before keeps its line. One number is one page: another page needs a new one. **The carriers get a new version first and the desk last.**

`prints.jsonl` holds the known prints with their versions, the last good look at each address with the hours since, and what differed. `doubts.json` is written from it, by one carrier at a time.

**How a page differs** stands beside it in `unlike.json`, for `front-desk status` alone: the other version, or the names of the headers that came otherwise, or how many files are others. It decides nothing. Whoever serves a page chose these words, so a value is never written down, and a name only when it is short and has no space.

The carrier asks for the page about once a minute, at uneven moments, without its own key. For each file it sends the headers of a phone's browser and no other; so it asks with `request` from `node:https`, for `fetch` adds one. It asks for six at a time, as a browser does. So a look at a page of ninety files ends within its minute as long as a file takes less than four seconds. When a file failed though the list answered, or what came fits no known print, it looks again after two seconds. The same file failing again makes it another page.

| What it finds | What it writes |
|---|---|
| a print it knows | the hour of this look, as `checked` |
| no answer | nothing. After an hour the old `checked` means `cannot-check` |
| only a part within the minute, for the list or a file stays away or the page is slow | the other files are asked for at once, and what does not come is asked for once more with two minutes' time, for a phone waits too. What came is held file by file against the installation here. One that is not the same makes it another page. If all are the same, a missing list is no answer, slowness neither, and a missing file an entry marked `silent`. A desk that gives neither its list nor its document, the document with two minutes' time as well, is asked for nothing more |
| only a part, and the page showed another version last than the one installed here | there is nothing to hold it against. A missing list or file makes an entry that counts in full |
| any other page, whatever version it claims | an entry in `differed`: the print it saw, `since` the last good moment |
| the page is right again, even two seconds later | `until` in that entry. It stays for good, for an answer signed then can come at any time. Above a hundred, the two that lie closest become one |
| a known print, then an unknown one, then a known one newer than any that this page has shown here | nothing: that is an update |
| a new installation knows the print of an entry, as after sleeping through an update | the entry goes, and what waited goes on |

**A clock that was wrong:** an entry reaches from the lowest to the highest hour that the clock showed since the last good look, and between two looks the carrier counts by the time that passed.

**What a doubt does.** An answer was signed on a page in doubt when one of two moments lies between `since` and two hours after `until`: the one in the answer, or the one when this computer first saw it, whether it took it then or not (`asked.jsonl`, `not-theirs.jsonl`). Whoever changed the page writes the first of the two, so a later look never takes the place of the second. A line `good` that a version up to 0.1.2 wrote bears the hour of the later look, so the first look counts there too. **What was found good stays good,** an answer as well as words to the coordinator: the line `good` in `asked.jsonl` says when it was, and that of words stands under the number 0, which no question has. Until this computer has found an answer good, any time between the two counts as well: one that it never saw before may have been signed at any of them. And the time begins no later than the hour when this computer asked the question in these words (`asked.jsonl`), whatever the answer says: before that nobody could sign it, and after that a changed page could, also for an hour that is still to come. So a question that was open while the page differed is asked anew. **The hour of a question is the first one at which this computer asked these words,** under whatever number (`worded.jsonl` keeps the sum of the words beside each print): the desk gives each question its hour, so a changed page can have the same words signed ahead for a later one. Of a question that a version up to 0.1.3 asked, the carrier writes the words down while it waits, with the hour that it had: only when the desk shows it as it was asked here. Of one that was over before, nobody here knows the words. That has a price: what is asked in the same words again and again stays in doubt after a changed page, until its words change, and the letter says so. Whoever changed the page and guesses the words of a later question can have them signed ahead. An answer to a wording that this computer never wrote down is held against the first hour of its number. **An entry marked `silent` counts for the two moments alone:** all that came was held against our own files and was right, and a poor network looks no different. The mark says that this was done, so an entry of a version that did not do it counts in full.

**First seen is only what was signed.** A line counts for that when this computer found the signature genuine then: one in `asked.jsonl` that calls it good, or one in `not-theirs.jsonl` that doubts the page alone. Under any other reason a changed desk could have laid the bare text there beforehand, and had it signed later.

| What the answer is about | What follows |
|---|---|
| an ordinary thing | the letter goes at once and says "not signed", with the reason |
| what cannot be undone, or a consent | the letter goes, begins "Look first" and says that nothing may be done yet. `use` ends with 1: with `cannot-check` until this computer has compared the page, with `page-differs` for good |

**When it is clear, a second letter says so:** go on with `use`, or ask anew. "Ask anew" waits until the doubt is over, two hours after the page is right, for an answer given sooner would be in doubt again.

**A question that nobody has answered is asked anew as well,** and its agent hears that at the same moment, before anybody signs in vain. No answer to it can count any more, whatever its hour; with two addresses of the page that holds only when both were changed. The computer that asked says so by itself: it knows from `asked.jsonl` which questions it asked, in these words, before the doubt was over, and from its own look at the page that an answer counts again. The desk is asked only which of them still wait, with `list`, so a desk of any version will do. The words of the question stand in it only when this computer finds in them the print that it wrote down as it asked; else the letter goes without them. This letter bears the number of the question alone, `[front-desk 141]`, for the desk gave it no mark and knows nothing of it. It is written once for each such time and each wording, and names since when the question reads so: before that the carrier looks for the very same letter in the threads. What waits is looked at again every ten minutes, for an answer can be taken back. `front-desk change` gives the question a new hour when it reads otherwise than before; with the same words it changes nothing, says so and ends with 1, also when somebody has answered them. A question that was withdrawn or closed is not open, and typing a change again does not say otherwise. Outside every thread `wait` ends with that, and `show` says it.

**What the desk shows of a question is held against that print too.** `show` and `wait` do not repeat a question that reads otherwise, `list` says so in its place, `files` brings none of its files, and `use` says no: what goes out is compared with the question that was signed, and never with another one that the desk shows beside a good answer. It reads otherwise too when a change arrived and its reply was lost. So each of them says first to type the same change again: the computer then writes down what it finds there, also when somebody has answered it by then, for that answer would never count here otherwise. What only the desk can say stays its word: that a question was closed, withdrawn or put off, and why.

**What was not taken is written down** where it is judged, by the carrier, `show`, `wait` and `use` alike: the mark, the sum of what was signed and the reason, in `not-theirs.jsonl`, before the letter goes in. `front-desk doubts` reads that file, the list of keys and what is known of the page, and asks no desk: one that is silent or lies cannot make the list shorter. An answer goes off it when this computer finds the same signed words good, when it has a later good answer to the same question, or when somebody says what it was. An answer to words that this computer asked under the same number before it changed them begins no doubt when its signature is good; it does not hold, and that is all. What has been settled comes back only with another reason. An answer to a question that this computer does not remember stands there too, for its letter goes into no thread.

**A page that differs is news at once:** the carrier tells the desk, which calls, and writes it into the coordinator's thread (not built yet).

**What this does not stop:**

- The comparison finds a page that was changed for everybody and stayed changed until somebody looked. Until then what is signed there counts: about a minute, some minutes when the page is slow, and up to an hour when the desk gives the carrier no answer. A page that takes longer to come than the carrier waits, two minutes for a file, is not found either. An agent with rights on Attic can send the phone another page than the carriers get, or change it for less than a minute. A computer knows only of its own questions when they were asked. So what a changed page had signed for an hour still to come counts, once that hour is there, wherever the question was not asked: a consent of another area, an answer to a question that another computer asked, and words to the coordinator.
- A changed page lives on in a phone where it stays open, or where it left a worker of its own that answers in place of the desk. The carriers see the right page meanwhile, and two hours later what is signed there counts. So after a page that differed, everybody closes it on each device and has the browser forget what it keeps of that address. The passkey stays.
- A computer that slept while the page was changed does not learn of it: `cannot-check` ends when it has compared.
- A changed desk can send out what was taken back within the ten seconds, hide a later answer, and let two computers carry out one consent.
- Whoever can write in the folder of a computer can take away what it knows of the page, and with it every doubt so far. They could add a key of their own there as well.

Against the first four, the letter puts what was picked into the thread of the agent before anything begins, and the page shows what each answer became.

## 7. Keys

| Key | Where its private half lies | What it opens | Where the public half lies | How it is taken away |
|---|---|---|---|---|
| **a person's key** | in the phone, or with whoever keeps its passkeys | signs consents and what cannot be undone, opens a session, vouches for another key | the desk, and the list of each computer that acts | Your keys, from another device |
| **a session** | in the open tab; the browser never gives it out | ordinary answers and words, for two hours | in each signed answer, with the key that opened it | it ends with the tab, or with its key |
| **a device** | in the browser's store, not to be read out | reading | the desk | with the device |
| **a computer** | a file for one account | its calls to the desk | the desk's settings | taking it out of the settings |
| **the calls** | a file for one account | asks the services to wake a phone | with each service | a new one; each device then subscribes again |
| **the first eight digits** | nowhere; the desk keeps their sum | one key, once | | five wrong tries, or 15 minutes |

**No private key of a person ever reaches a computer where agents work** (`person-signs-on-the-device`).

### Which keys count on a computer

Each computer that acts keeps `keys.jsonl`, in the form of the signed answer, part 5. **It asks no server for the truth:** what comes from the desk is only paper to be checked.

- **A first key** has nobody to vouch for it. Its 20 digits are typed once, with `front-desk trust`. They cover the key and the addresses of its pages, so another address is another first key. An entry with an address that `computer.json` does not name does not count. Until then every answer is "not signed" here.
- **A later key** comes from the desk with each round of the carrier. It counts when a key that already counts here has signed it with a finger. **So letting a device in always takes a finger, never a session.**
- **The end of a key** comes the same way, signed by a key that counted. One finger ends the key everywhere, also on a computer that hears of it days later. A carrier takes the ends of keys in before the letters of the same round. An ended key never comes back.
- **The last key** cannot be taken away on the page: the desk counts before it writes, and so does each computer. It ends on the person's word alone, typed with those words on each computer: `front-desk distrust`. It gives no trust, so nobody signs it, and nothing from the desk brings such a key back.
- **Each carrier tells the desk which keys count there,** and since when it has not spoken. So the page says "removed" only of the computers that said so.

**A first key is as strong as the access to that computer.**

### A new key on the page

**A desk set up where a key already counts** can be given its entry, with the address of this desk alone. A passkey belongs to the name of the site and not to its port, so it opens this desk too.

**`desk.json` after the first start.** Areas, rights, computers and the port on which it listens count from the next start on. Keys and the address stay, for a key opens the page to which it came in, and the computers that act took it in with that address:

| Changed | What the desk does | Why |
|---|---|---|
| a key is added | begins, names the line in its log and in `front-desk status` there, and does not let the key in | nobody vouched for it. A device is added on the page |
| a key is taken out | does not begin | it would open the page all the same, and whoever lost a phone would believe that it does not |
| another public half, or another person, at a key | does not begin | one of the two entries is wrong, and nobody can tell which |
| another address, or only another port in it | does not begin | no key opens it there, and no computer takes what is signed there. That holds for a key that came by the eight digits or over the page too |
| somebody who still has rights and a key that counts is named no more, and somebody new is | does not begin | it is most often one person whose name is spelt otherwise, and they would lose every right without a word. When it is somebody else, both are named for one start, and then the first is taken out |

A page moves for good after `front-desk first-key --again` at the old address: once every key of whoever runs the page has ended, the desk begins at the new one and waits for a first key.

Any other counts when somebody already trusted typed its 20 digits. Until then the desk tells the new device no name.

`front-desk first-key` on the desk's computer prints eight digits for the first phone. With `--again` it takes all keys, devices and sessions of the person who runs the page away. **The computers that act do not believe it,** for any program on Attic can type it. The new key waits there for its digits, and an old one counts there until `front-desk distrust` ends it. A desk that nobody can open begins only when `first_keys` in its settings names a computer for these digits.

**An answer still waiting when its key ends does not go out.** The desk asks again whether the key counts just before a letter begins, and so does the computer that gets it.

## 8. The programs around it

| Who | How | When it is silent |
|---|---|---|
| **a computer with agents** | it calls the desk, never the other way round | "Studio has been silent since 9:15", and its letters wait |
| **the coordinator** of an area, a lead | letters. Of a turn in which the person wrote, the carrier brings back what they typed in the thread and the last message, with keys and passwords of known shapes blacked out before they leave. None of it is shown as signed | after a minute the page says what the words wait for. They go in by themselves, once |
| **Engine Room**, which shares out the computers | the desk runs its command on the same computer: `status --json` gives the whole state, every 5 seconds while somebody looks; `out`, `in` and `rent` pause, resume and switch renting, and answer in words for people. Such an act is done when it ends with 0, whatever the state shows, for two equal pauses look like one. It is refused when its words say that nothing changed, and else nobody knows. The state is asked for right after it. `in` lets a group in for everybody, so the desk looks once more before it, and does not send it while a program holds the group. One act goes at a time, by the name of the whole group, and once more within the minute when nobody knows | the last state, with its hour, and no buttons |
| **the services that wake a phone** | the desk sends each notification encrypted for that device | the questions wait on the page |
| **Whycheck**, which keeps in a repository how its product works | not at all: the program does not know it and never calls it. An agent carries the question here with `front-desk ask`, and the answer back with `whycheck add` | the answer stays at the desk, and the next session there finds it |
| **any other program** on a computer named for it | `front-desk answers --since <moment> --json` gives each answer of its area with its signature, and the keys to check it with | |

### What another program gets

`front-desk answers --since <moment> --json` says what a program needs to check a signature without Front Desk, also years later:

```json
{ "form": 1,
  "answers": [
    { "mark": "141/2", "person": "Hanna Wilk", "at": "…", "question": {}, "proof": { "text": {}, "signed": {} },
      "ended": null, "use": null, "replies": [],
      "here": { "why": "page-differs", "since": "2031-03-10T08:40:00.000Z", "until": null, "strength": null, "page": null, "hour": null,
                "doubt": { "why": "page-differs", "since": "2031-03-10T08:40:00.000Z", "until": null } } } ],
  "keys": [
    { "person": "Hanna Wilk", "digits": "34477640765271314412", "counts": false,
      "from": "2031-01-04T17:20:11Z", "until": "2031-03-02T07:55:30Z",
      "entry": { "id": "…", "public": "…", "site": "example.com", "pages": ["https://desk.example.com"], "from": "2031-01-04T17:20:11Z", "until": "2031-03-02T07:55:30Z", "ended": {} } } ],
  "more": false }
```

**`answers` is the word of the desk,** as before. **`here` and `keys` are the word of this computer,** out of its own files. The desk is asked for nothing more, so no computer learns anything new from it.

| Field | Holds |
|---|---|
| `here.why` | `null` when this computer takes the answer for the word of the person now, else why it does not: a word of the checker, or one about the page (`page-differs`, and `cannot-check`, which may pass), the question or this computer. A program that does not know the word takes the answer as doubted |
| `here.since`, `here.until` | with a doubt about the page, from when to when it lasts. `null`: nobody ever saw the page right, or it still lasts. With any other `why` both are `null` |
| `here.strength`, `here.page` | `finger` or `session`, and the address where it was signed. Both are `null` when there is a `why` |
| `here.hour` | `null`, or why the hour of an answer that counts cannot be right: `before-key` or `before-question`, by the rule in `docs/signed-answer.md`, part 6. The answer is the person's, and its `at` is wrong. The checker says `before-key` there, and the program may take it with this remark |
| `here.doubt` | what this computer thinks of the page on which it was signed, whatever `here.why` says. `null` has one meaning: this computer takes the signature itself as good for this kind of question, and has no doubt about the page. Else `why`, `since` and `until` as above, or `not-judged` or `not-asked-here` with two times `null` |
| `keys` | one entry for each key that counts on this computer or ever did. A key whose address was changed stands here once for each address. `null` when its list cannot be read, never an empty list instead |
| `keys[].digits` | the twenty digits, made from the entry, as the page shows them, without spaces |
| `keys[].counts` | whether this very entry counts here now. `false` with an `until` of `null`: the key goes on under another address |
| `keys[].from` | when the key was made, as in the entry |
| `keys[].until` | when the key ended: the moment that was signed, or the one when this computer wrote the end down, whichever is earlier. It stands in every entry of that key, also in one with an old address. `null` when nobody ended it |
| `keys[].entry` | the entry as `docs/signed-answer.md`, part 5, has it, with the same `from` and `until`, so the checker takes it as it stands. It holds nothing but the public half of the key: the private one never leaves the person's device or their store of passkeys. `vouched` is there when a key vouched for it, `ended` only when a key signed the end |

- **`here` is a remark of this moment and no proof.** The same answer may get another one tomorrow, when the page has been compared again. It is `null` where there is no `proof`, for an answer that was taken back before its agent had it.
- **`not-asked-here` in `here.doubt`: another computer knows better.** It stands there whenever this computer did not ask the question, and at words to the coordinator on every computer where that does not work, and wins over every other word there; `why` goes on saying what it says. An answer was good, and an hour later the page is another one for ten minutes: the computer that asked had found it good before, and one that sees it later could only doubt it for good. So a program takes the doubt from the computer that asked, and after a changed page no other one calls a later answer signed.
- **`here.doubt` can be read alone.** A later answer to the same question hides a doubt about the page in `why`, and not here. It is `null` at most when `why` is `null`, `overtaken` (this computer has seen a later answer), `not-as-asked` (it was given to another wording than the one that this computer asked, and signed for that one) or `came-before` (the same words of the coordinator's talk once more). With every other `why` it is never `null`. That holds for `finger-needed` and `wrong-page`, and for `other-question`, `no-desk` and `no-area`: there nobody has held the signature against the question, so nobody has seen either whether a finger was needed. An answer without the finger that it needed has `not-judged` under every `why`. A Front Desk that gives no `doubt` at all is an older one, and says nothing with that.
- **The words of a question are those of the desk,** here and in `list --json`: a program holds the print against them itself, as `docs/signed-answer.md` says.
- **A program checks with one entry at a time:** it hands the checker a list with one person and one key. The same id may stand here twice, and the checker calls such a list `unreadable`. When several entries have the id, the answer holds when one of them gives a word that the program takes.
- **The checker looks at both dates of the entry by itself.** Under a key that has ended it says `key-ended`, `after-end` or `before-key`, and never `good`. It cannot see `counts`: under an old address of a key that goes on it says `good`. So whoever asks only for `good`, and only under an entry that counts, cannot go wrong about the dates. Whether the page was the right one is said by `here.doubt` alone. The program changes nothing in the entry.
- **What stands under an entry that counts no more proves only this much:** it was there when the program saw it first. Whoever holds an ended key, or has taken over an address that was given up, can write an earlier hour. So a program notes the sum of the signed text of each answer that it saw while the entry counted, and takes `key-ended`, or `good` under an entry that counts no more, only for these very words, or when `here.why` is `null`. The mark is not enough: the desk gives it, and no signature covers it.
- **The program compares `at` with the `since` of the question** when it wants more than `here.hour`: the checker sees no question.
- **A change of address costs no old answer.** The entry with the old address is still given, from the lines in `keys.jsonl`. A computer that was set up after the change never had it, so a program keeps each entry that it has used.
- **What stays on this computer:** the words with which somebody ended a key without another one, and the name of the computer where they were written down. Such a key has an `until` and no `ended`. A key that never counted here is not given either, and an answer under it has `unknown-key`.
- **After the desk went back to a copy** `went_back` stands beside `answers`, and in each answer that the copy held:

  ```json
  { "form": 1, "went_back": { "at": "2031-03-12T16:40:00.000Z", "copy": "2031-03-12T00:03:00.000Z" },
    "answers": [ { "mark": "141/2", "went_back": { "at": "…", "copy": "…" }, "person": "Hanna Wilk" } ], "keys": [], "more": false }
  ```

  Before a return the field is nowhere, not even as `null`. After it, it stands beside `answers` in every reply for good, with the last return; and in an answer whenever that one was in the copy, also one that had ended and words to the coordinator. An answer given since has none. `at` is when the desk went back, `copy` when that copy was begun.

  **It says: this is what the person signed, and it orders nothing any more.** `here` goes on judging the signature alone, so `here.why` may be `null` beside it. The return itself takes back what no agent had, which then has `ended`, and counts each yes that nobody had used as used, with a `use` whose `done.known` is `false`.

  A program that does not know the field passes over it, reads all others as before, and may take such an answer for one that still holds. One that knows it does three things when `went_back.at` beside `answers` is new to it. It asks once more from its very first moment, for an old answer does not come again by itself. It keeps what it had after `copy` and does not find now, for the desk has lost that. And it lets no act begin on an answer with the field. A mark comes twice only at the limit that part 9 names, so the program knows an answer by the sum of its signed text.
- **Nothing else changes.** Only a computer that the settings name under `answers` gets any of it, and only of its own area. The command writes nothing down. The form stays 1, for no field goes away or means something else: a program passes over a field that it does not know, and one that finds no `keys` has an older Front Desk before it.

**What Engine Room says** are facts and codes, and the page writes the sentences. Without Engine Room there is nothing about computers, without `may_steer` no button. Only whoever runs the page sees it.

An unknown word is shown, never left out. Every call has a limit: time, size, no redirect.

**An alarm** is a message and no question: a name, who says it, since when, what happened. The same name from there calls once, until `--over` ends it. It calls at night when it says that it may not wait.

**The desk itself can send one,** when the copy of part 9 is too old. `src/people/domain/may.ts` makes the `Seer` for it, with the right `alarms` and the area of the page. Its name is `the copy`: with a space in it no computer can send it. The page writes its sentence, in the hours of whoever reads. It waits until 7:00.

## 9. Data

On the desk's computer, in one folder that only its account can open:

| File | What it holds | How long |
|---|---|---|
| `questions.jsonl` | every question, each wording, what took it back | always |
| `answers.jsonl` | every answer that went out, with its signature, how far its letter came, what it was used for, "not now" | always |
| `people.jsonl` | people, keys and devices, hours of quiet | always |
| `talk.jsonl` | the words of both sides, when each arrived, and the alarms | always |
| `calls.json` | where each device wants to be called, and what it was called for | until it is taken back |
| `files/` | files by their sum | those of the talk with the talk, those of a question until 90 days after its end |
| `secrets/` | the key for the calls | until it is made anew |
| `copied.json` | what came of the last copy, written by the program that makes it, or by the desk when its settings name `copies` | until the next copy |

On each computer that acts, in `~/.config/front-desk/`: `computer.json`, `wording.json` and the key, written when it is set up; and `keys.jsonl`, `asked.jsonl` (what was asked there, which letters it brought and which answers it has seen), `worded.jsonl` (since when which words are asked there, by their sum), `brought.jsonl` (into which thread each letter went), `not-theirs.jsonl` (which answers it did not take for the word of a person, and what became of that), `prints.jsonl`, `doubts.json` and `unlike.json`, written by the program. On the desk's computer also `beside.json`: in which folder its desk is, and which key it passed over at its last start. Only a desk at an address that `computer.json` there names writes it, and of two such the first; so one that is tried out beside it changes nothing. Where copies are kept there is also `copies.json`, and after a return of the desk `went-back.json`.

**The form** is a journal: one line of JSON for each thing that happened, on the disk before anybody hears "done". Each form has a number, a reader for the number before, and an example that a released version really wrote (`form-has-an-example`), held by its sum. **A new form is read one version before it is written,** so the version before can always take over. Whatever a version has written opens under the one before it, and the answers in it are signed there too: what is new stands where that version does not look, such as in a file of its own, until it can read it. One form breaks this on purpose: after a return the version before does not start (below).

| What goes wrong | What happens |
|---|---|
| power fails while a line is written | the half line is set aside, and what it said was never called done |
| a line in the middle is damaged | the desk does not start, and names the line. In `talk.jsonl` it costs only the talk and the alarms |
| less than 5 GB free | no more files |
| less than 200 MB free | nothing new is taken. An answer stays on the device. Reading goes on |
| somebody sends without end | the desk keeps at most 5 MB of words and 500 MB of files of each computer and each person, and 300 open questions of one computer |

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
3. **Everything is read again from the disk,** also the files that lay there before: each sum fits. The copier opens the four journals with the readers of the desk, and `desk.json` as a start of the desk does, held against the people and keys. A file that lay there before and was damaged on Studio's disk is fetched once more and read again.
4. No journal has fewer lines than in the last good copy with the same `went_back`. The first copy after a return is held against the one whose hour is in `went_back.copy`. Is there none to hold it against, it counts.
5. `copy.json`, then the folder gets its name.
6. `copied` to the desk, and `copies.json` in `~/.config/front-desk/`. A `copied` that did not arrive goes again with the next look.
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
- **The one limit:** when the desk went back twice to the same copy, and between the two it was asked more questions than minutes went by, the last of these numbers come again. A computer that knows such a number for other words does not take it (part 2), and the print of an old answer does not fit the new question.

**The version before does not open a journal with this line,** and that is meant: it would take the answers of the copy for orders.

**After it come lines of today,** worked out from what the copy held:

| What stood there | What is written |
|---|---|
| an answer in its ten seconds, or whose letter waited | `back` without a number. An earlier answer that holds again is of the copy too |
| an answer whose letter was begun, or had come in doubt | `back` with a number, so its thread hears it: it was told to wait |
| then: an answer that `use` could still take | `used`, and `done` with `known: false`, both with the hour of the return, by which everybody knows them |
| then: an open question that needs a finger and that nobody has decided, for each area by a `Seer` of it | `withdrawn` with a letter and without any reason. No other line looks like that, and the letter has its own sentence |
| a key of the copy that `--keys` does not name | `digits` in `people.jsonl`, whose time is over |

**`desk.json` changes in two places.** The new public half stands at the computer that `--name` names. And `first` of every area rises by the same step, so the rows keep their length and their order. With one area the step makes the next number `last` + 1,000 + the whole minutes since the copy + 1. With several it is rounded up to whole 10,000 before the minutes are added, or the first number of one area would tell how much another has asked.

**The order of the writing:**

1. All that is checked, before anything is written: the target folder is missing or empty; this computer has no `computer.json`, or the one that an earlier try of the same return wrote; the newest copy is whole, by the same reading as when it was made; its `version` is not above this one; it names `--name` and every key of `--keys`; the clock stands behind the copy; nobody answers as a desk at the address; `readDesk` takes the new `desk.json`, so no key stands there twice, as on the computer that kept the copies, and no `first` is too high; and whoever runs the page can open it with a key that stays, or a computer may let a first key in.
2. The key of this computer and `computer.json`. A try that was cut finds them and takes them again.
3. `~/desk.coming/`, anew each time: the journals with their lines, the files of this copy, `desk.json`, `secrets/`.
4. The folder gets its name.

**What the desk does from then on,** by the number alone: it takes no new answer to a question of the copy that needs a finger. It refuses `use` for every answer that the copy held and for every such question, `look` hears `over`, and it refuses a `change` that would make a finger necessary, and a `close` that cites an answer of the copy. An answer given since to what can be undone counts, also for `use`. The word is `went-back`, new among the refusals. For `use` it comes before the name of the call is looked up.

**What it says on the wire** is one field that may be missing, `went_back: { "at", "copy" }`. `src/shared/domain/closed.ts` gets a form for that, `closed(shape, may)`, and it is used for nothing else:

| Where | When |
|---|---|
| beside the rest in the replies to `round`, `show`, `look` and `answers` | always, once the desk has gone back |
| in each answer, wherever one goes out, and in `answered` of the reply to `find` | when it is of the copy |
| in the reply to `show`, as `question_went_back: true` | when the question is of the copy. It stands not in the question itself, for the print covers that |
| in the letter `closed` | when the return closed it |

A desk that never went back sends what it sends today, letter for letter. **After a return a computer with a version before this one takes no reply of the desk:** it brings nothing, and neither `show` nor `use` says yes.

**What each computer does,** out of `went-back.json` in `~/.config/front-desk/`:

```json
{ "form": 1, "desk": "attic", "at": "2031-03-12T16:40:00.000Z", "copy": "2031-03-12T00:03:00.000Z", "told": ["<id of a thread>", null] }
```

- **It writes the file as soon as it hears of a return,** by the carrier or by a command, before it does anything with the reply. It counts for the desk of this name alone.
- **An answer with the field is a no,** in `show`, `wait` and `use`. `use` says no as well to every number with `question_went_back` that needs a finger, whatever was answered since. All of this comes before the computer looks into its own lines or finds that nothing has to be used up.
- **A desk that says nothing of a return, or an earlier one, is not the desk that went back.** Most often the old computer runs again. Nothing it gives is brought, nothing is a yes, the copier takes no copy of it (`old-desk`), and `status` ends with 5. When nobody can read or write `went-back.json`, no desk is believed either. Whoever wants that desk after all goes back to a copy of it.
- **The carrier then tells each thread what it lost.** From an hour before `copy` on it takes what this computer asked, brought and used, and asks the desk with `show` for each. Lost is what is not there, and an answer that the return took back. Then it looks for the first line of the letter in the thread, writes it, and notes the thread in `told`. `null` there stands for what was asked outside every thread, which `list` prints.

**The page** gets `went_back` with its own data, and the line above the talk until somebody opens it, by the same lines `read` as any news. It draws the amber line beside each question of the copy that waits.

### Which version comes first

A closed form refuses a new field, so the order counts.

| Step | Why there |
|---|---|
| 1. this version on every computer without the desk | to a desk before it they are as before. Studio's copier hears `bad-call` and says `other-version` |
| 2. on the desk's computer | from now on the desk knows the two calls |
| 3. `copies` in `computer.json` on Studio, and a new start there | the version before only warns of the field |
| 4. `copies` in `desk.json`, and a new start of the desk | the version before does not start with it |

**Back to the version before, without a return:** first take `copies` out of `desk.json`, then the version on the desk's computer, then on the others. Copies and `copies.json` stay, and nobody reads them. **After a return there is no way back** to it: that desk does not start on the line `went-back`. A fault is mended forward. The copies from before the return stay good, for a second `go-back` with this version.

## 10. One laptop, and one server: the same program

**A computer alone** has its page at `http://localhost:<port>`, which browsers trust without a certificate. Then `network` is `localhost`, the port is the one where the desk listens, and the settings name one computer. Any other address is `https`, and nothing turns one into the other.

- **The desk holds its port at `127.0.0.1` and at `::1`,** or does not start: a browser may go to either, and another program could hold the other.
- It answers only what is sent to `localhost:<port>`, so no page of a stranger reaches it under another name.
- The command asks `127.0.0.1`, past every proxy (`one-way-out`).
- A key belongs to `localhost` at every port. What it signs names the port, so what another page there gets signed counts nowhere.

**What this does not stop:** while the desk is off, any account of that computer can take the port and show another page, and what a finger signs there counts. Nobody compares. So it is for a computer that one person uses.

With a server the address is one name that never changes, because every key is tied to it.

## 11. The promises, and what holds each

| Promise | The law | A test | While it runs |
|---|---|---|---|
| **Nobody signs in a person's name. An answer without a signature is always shown as one** | `person-signs-on-the-device` | a disk of Attic, read whole, signs nothing with a key that counts. A desk that lies in every field of a letter gets no "yes" out of `use` | each computer checks before it acts. **Limit:** a first key (part 7) |
| **A finger signs what cannot be undone** | | a session signs every such question of every world: the desk refuses each, and so does the command | the desk before it writes, the command before it says yes |
| **The person signs what was on the screen** | `decided-in-one-place` for the signed text | every field of a question is changed in turn: the print changes and so does the drawing, or the field is on a short list with a reason | the page works the print out from what it draws; other computers compare the page. **Limit:** a server that lies to the phone alone (part 6) |
| **Words never pick what cannot be undone** | `forbidden-use`: `page-state-final` cannot use what reads words | "A", "yes" and "A, but" are typed into every such question; no pick comes out | `use` takes only a pick |
| **One consent orders one act** | | two computers, two threads of one, and a `use` from another area take the same one at once; the call is cut before and after each write, with and without an attempt to stop it; the desk forgets a use: one yes is heard at most. When the person answers anew between look and taking, the new words are printed first | computer and desk write the use down before the yes |
| **An answer comes into the thread once, or the page says that nobody knows** | `decided-in-one-place` for the letter; `faults-reach-the-door` | the run is cut after every single write and call, the network is taken away, and it starts again: the thread holds one letter | `begun` is written first; the mark is looked for |
| **The wall between areas and people** | `view-is-for-somebody`, `book-is-read-for-somebody`, `doors-in-one-list`, `areas-apart` | every text of a world carries a word of its own; after each move all bytes that went to a device or a computer are searched for words it may not have. Every door and call, by a computer of each area, named for something and not: a number, a mark or a file of the other area gets the same bytes, after the same reads, as one that never was. With one letter wrong no word of the person reaches a named computer | a door asks who it is, every time. **Limit:** part 5 |
| **After a return no answer of the copy orders an act** | | a consent is used, changed or taken back after the copy, on two computers, and the desk goes back: every command on each of them, with every mark and by every way to a yes, ends with no; so it does when the reply to `use` was lost before. The same after a second return, and when the old desk answers again | the desk refuses by the number of the question, before it looks at the name of the call; each computer refuses by `went_back`, before it looks at its own lines. **Limit:** what a thread had read and needed no `use`; and a computer whose `went-back.json` was deleted while the old desk runs again, for there an old yes counts |
| **A copy is good only when it was read back** | | the copy is cut after every write and call, a byte of each file is changed on the disk, a line is taken out of each journal: `copy.json` is never there | the copier reads from the disk what it wrote |
| **What an agent wrote is only text** | `only-text-is-drawn`, `page-asks-only-here` | a question full of tags, scripts and addresses is drawn as it is written | the policy of the page. **Limit:** a page to click can still send packets by WebRTC |
| **Missing or unknown means closed** | `missing-means-closed` | every line is taken out of the settings, and every field out of a question, a letter and `computer.json`, in turn: nothing gets easier | the service does not start on settings it cannot read |
| **The print covers what is seen** | `page-asks-only-here`, `nothing-from-outside` for doors | one byte of each file and each header is changed: another print each time | the desk serves only from its list |
| **Nothing that was written gets lost** | | drafts, answers and words of a world are found somewhere after every move | |
| **A silent desk never holds an agent up, and never reads as a yes** | | the desk is silent, slow, cut and wrong at every command and every moment of the plugin: an end that is not 0, in time | the limits of each call |

**Only a test of behaviour finds these mistakes:**

- a view ignores its `Seer`
- the time is over and the advised answer goes
- a doubt is told, and what cannot be undone goes on
- a finger is asked for by itself, or too late
- an ended key goes on, also on a computer that slept, or the last key is taken away
- an older answer comes after a newer one
- a stranger stops the desk by the wrong kind of thing in a field
- a clock that was wrong hides a changed page
- "no room" or a fault is swallowed

## 12. Tests

**One simulator** runs the real desk, the real carriers, the real command and the real page, except its drawing on glass, in one process. `sim/` holds the invented side of every port and what they share: phones, threads with agents, computers that sleep. Among its worlds are one computer alone, two areas, and a day on which every program around is silent or lies.

**No test waits, and none can hang on the speed of the computer.** The clock is a port, for the page too, and a test moves it. A test of behaviour starts no program and opens no port. `test/run.mjs` counts processor time and programs, and fails a test that stands still. The container takes only exact versions (`container-is-pinned`).

**One test for questions of Whycheck**, with two areas. Studio asks with the line of the design in the details. Hanna answers, and once more while the thread is closed. Attic, of the same area, finds the mark of the second answer by the product, and `show` gives it line and answer. The coordinator closes a second question with that answer, and `show` names the first one there. Mill, of the other area, hears of both what it hears of a question that never was.

**The copy and the way back** are played in the world of two areas. Studio keeps the copies, and in one test Mill asks for them. The copy is cut at every write and call and begun again, and so is `go-back`, after Attic died and a new computer got its address. Beside what part 11 names:

- a journal is written anew between two pieces, a line cannot be read, the disk is not plugged in or full, a file is damaged on Attic;
- the clock goes on for 51 hours, by day and by night, and Attic was off meanwhile;
- two returns to one copy, a minute apart and a day apart: no number and no mark comes twice;
- an answer had been in its ten seconds, on its way, begun, and in the thread in doubt when the copy was made;
- a question whose asker never heard the number is asked again after the return;
- Mill hears of the return nothing that tells how much Home has asked.

**From outside,** in `test/outside/`: the shipped service is started once, and every kind of asker tries every door. Then the command as it is typed, and the script of the plugin.

**What needs a real browser,** at most twelve tests, in Chromium and in WebKit: the key window, the locked frame, the worker, the policy, no network and back.

**What only a real iPhone shows** is one list for one sitting. `sim/main.ts`, given the address of a page, opens an invented world behind the real doors for it, and never ships.

**Every contract** (`test/contracts/`) runs on the invented and on the real side, or on saved examples of a program that cannot be started.

## 13. The law

`lawcheck check --full --strict` judges the repository, and `node .lawcheck/faults/plant.mjs` plants some 270 mistakes. The hook `.githooks/pre-commit` asks the law before every commit, and the job `check` at GitHub asks all of it again with the types and the tests (`checked-by-a-machine`). A looser rule or a new exception in `allowed.mjs` is a question for the owner of the project.

**What each rule stops and why, and what each type may use,** stands in `.lawcheck/law.yaml` alone; `lawcheck explain <path>` says it for one file.

**The law cannot see** a real name that is an ordinary word, or what a picture shows.
