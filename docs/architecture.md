# Front Desk: architecture

This repository so far holds only the comparison of the page (part 6). The rest is (not built yet).

For whoever builds Front Desk. [The design](<design.md>) says what a person sees. This page says how the program is put together so that it comes true, and which rules in `.lawcheck/` keep it so. [The signed answer](<signed-answer.md>) holds the exact form of what a key signs.

The names are those of the design. Hanna Wilk runs the page on Attic, her computer that is always on. Her projects have their boards on Attic and on Studio, a laptop. Omar Lind answers for one project. Halden is an area kept apart, with a page of its own.

## 1. What runs where

```
 Hanna's phone                Attic                                   Studio
   the page  --https-->  the network's own program
   (her key)               |  (certificate, renewed by itself)
                           v 127.0.0.1
                         service: desk  <------- signed --------  service: carrier
                           |  |  |                                  compares the page,
              runs: minions|  |  | runs: Engine Room                carries the talk
                           |  | reads: the health file                 |
                         files under one folder                     doubts.json --> Minions there
```

| Piece | Where | What it does |
|---|---|---|
| **The page** | the browser | draws, keeps drafts, signs. Nothing else can sign for a person |
| **The desk** | one computer | says what waits and for whom, holds an answer for ten seconds, hands it to its board, keeps the talk, the people and the keys, calls |
| **The carrier** | every computer where a lead works | compares the page with the one it knows, and takes words between the talk and the coordinator's thread if that thread lives here |
| **The command** `front-desk` | both | hands the typed words to the service here, through a file that only this account can open, and prints what comes back |

Desk and carrier are one program with two settings. A laptop alone runs both in one service.

It is TypeScript that Node 24 runs without a build, and plain JavaScript for the page. A browser gets the file of the repository, byte for byte; only so can the page be compared (part 6). There is no package from outside. The type check is a tool for development and does not ship.

## 2. One answer, from the finger to the board

1. The desk runs `minions owner --json` for each board and works the print of each question out again from what came. If it differs, nothing of the question is shown.
2. The page gets the question through a view made for this person, works out the print a second time, and draws from that same object. So what is drawn is what is signed.
3. Hanna presses an answer. The page builds the signed text in `src/shared/both/signed.js` and signs it: with the session for an ordinary answer, with the finger for one that cannot be undone and for a text.
4. The desk checks the signature, that the key counts, that the board or the person's projects allow it, that the print still holds, and **that a finger signed what needs a finger.** It writes the answer down as `kept`, with the moment when its ten seconds are over. "Take back" ends it there. After a restart that same moment counts.
5. It writes `begun`, and only then runs `minions say` with the print, the moment and the signed text.
6. The board answers with one word of a closed list, and one file says what each means.

**The desk knows an answer again** by its key, print and moment, also after it was taken back. A phone that never heard the reply sends the same one, and gets the first reply. A second answer to the same question while one is `kept` is refused: the first has to be taken back.

| State | When | What happens next |
|---|---|---|
| `kept` | the ten seconds; or `no-network`, when no call before it was cut | it is said again when the board answers. "Take back" works |
| `begun` | written before the call | the word of the board ends it. One that is found at a start is `unknown`, for nobody heard that word |
| `begun`, once more | `unknown-form`: the board is older than this signature, and wrote nothing. Or it never took this key | the desk says the same without `--signed`, whatever the answer is about. It stands as "not signed", with this reason |
| `arrived` | the board has it, in this very answer or as `answered` with the same person, moment and pick | nothing |
| `unknown` | `unsure`, a word nobody knows, a call that was cut | the same is said again until the board gives a clear word. A `no-network` or `stopped` now speaks of the second call only and changes nothing. There is no "Take back" |
| `stopped` | the board takes nothing at the moment | nothing by itself. "Send again" and "Take back" |
| `refused` | `changed`, `gone`, `used`, `bad-signature`, `bad-call`, and `answered` with another person or another moment | the page says which. With `answered` it shows the answer that stands, whose it is and its hour, also when it is this person's own |

An answer that arrived may still wait on its board. `said.held_for` says for what: `page-check`, `person`, `lead-thread` or nothing. It comes some seconds later; until then the page says only that the answer was taken. **The page draws what the field says and never works it out.** Before something that cannot be undone, the computer that acts writes the pick into the thread of its lead; without that thread the answer waits for `lead-thread`.

Minions checks the signature itself, just before it acts. The checker (`src/people/domain/signed-checker.mjs`) and its examples (`test/saved/people/signed/`) are the same files in both repositories.

**Any program that answers these commands in this form is a board.** The settings name the command and the folder.

## 3. The parts of the program

An area owns all its layers. The path of a file says its type, and `.lawcheck/law.yaml` what a type may use.

| Area | What it knows | May use, beside `shared` |
|---|---|---|
| `words` | the English sentences, what stands in braces | |
| `people` | people, their keys and devices, invitations, **who may see what**, the check of a signature | |
| `print` | the list of all that the page consists of, its print, the comparison, `doubts.json` | |
| `boards` | what waits, its print and order, what cannot be shown, silent boards, files in parts, the number for Maya and for another area | `people` |
| `answers` | the ten seconds, handing over, the states, "not now", stopping and changing | `boards`, `people` |
| `talk` | words to and from the coordinator, their files | `people` |
| `computers` | health, the work of Engine Room, pause and rent, faults | `people` |
| `calls` | whom to call, when, with which sentence | `people`, `words` |

Three things are put together in `src/apps/`: the desk from all areas, the carrier from `print` and `talk`, and the files of the page from `print` and `words`. Each gets its ports from whoever starts it: the service hands in the real ones, the simulator invented ones.

The layers of an area are `domain/`, `forms/`, `ports/`, `acts/`, `views/`, `adapters/` and `offers.ts`. `src/careful/` holds the one way to start a program, to change a file, to ask another computer and to listen. A refusal is a value with a name.

The ports: `clock`, `chance`, `computer-key`, `journal`, `file-store`, `room` (free space); `board`; `coordinator` (the threads where the coordinator works); `page-files` and `served-page`; `engine-room`; `health`; `push`.

## 4. The page

| Folder | What it holds |
|---|---|
| `src/page/state/` | what is shown and allowed, as data. An event goes in; the next state and what the page wants come out |
| `src/page/state/ordinary/` | answering what can be taken back. One file in it, `read-words.js`, reads a letter or a choice out of words |
| `src/page/state/final/` | what cannot be undone, and texts |
| `src/page/state/question.js` | the one file that uses both folders. A question that does not say that it can be taken back goes to `final/` |
| `src/page/draw/` | describes the screen as plain objects: a tag, its attributes, its children |
| `src/page/device/` | one file for each thing a browser offers: screen, network, storage, passkey, session, clock, notices, keyboard, scrolling |
| `src/page/start.js` | joins the three. `first.js`, which says that the page did not load, and `worker.js` for notifications run alone |

**What an agent wrote is only text.** A drawing is an object, and `screen.js` turns a child that is a text into a text node. It sets each attribute by its own name, never by a name that came. Bold and lists in a question are made by one file, `draw/prose.js`, out of a small closed set. An address goes through `src/shared/both/address.js`, which lets only `https` pass, and opens outside. A page to click is a file in a frame with `sandbox`, answered with a policy that lets it load nothing, and never let into the origin of this page. The page's own policy says the same to the browser, with Trusted Types where it has them.

**The worker** only shows what a call brought and opens the page. It never answers for the page, or no computer would compare what the person sees. A message that it cannot read still shows that something waits.

**The page never asks for a finger twice at once, and never by itself.** `state` says that one is needed, `start.js` asks, and what comes back goes in as an event. There is no framework: a question that is read must not move, so single elements are updated in place.

**Left for later: another language.** Its place is kept, because every sentence stands in `src/words/sentences/`.

**Memory of the browser.** Drafts, answers waiting for a network and the device key. Nothing of another area: its questions live in the state only, and go with the page.

## 5. Who may see what

`src/people/domain/may.ts` is the only file that says it. Out of a person it makes a `Seer`, a type with a private mark, so nobody else can make one. A computer, Maya and another area get a `Seer` too, and see only what is theirs.

- **Whatever leaves the server is made by a view,** and a view takes a `Seer` first. The desk gives a door nothing else: each of its methods ends in a view or returns nothing (`view-is-for-somebody`).
- **What a person may not see is not there.** No count includes it. Asking for it gets the answer of something that never existed, the same bytes each time.
- **Every door stands in `src/doors/list.ts`,** with who may ask: `person`, `runs-the-page`, `computer`, `maya`, `other-area`, `this-computer` or `anybody`. One function there finds the door of an address. No door reads a file or takes an address apart by itself. `anybody` is allowed for six: the page, whether it is up, signing in, the eight digits, an invitation and a new device's wish to join. The owner of the project decides about a seventh.

**Missing, unknown or misspelt means closed.** A settings field is named so that `true` opens, and nothing but `true` opens. No question is asked by a word that closes, such as `removed` or `client` (`missing-means-closed`).

| Missing | What follows |
|---|---|
| the list of a person's projects | that person sees nothing |
| a text with no `for` | it waits for the person who runs the page |
| the card of an area, or its kind | it counts as a client's: only numbers, and no name |
| whether a question can be undone | it needs a finger. Only `permanent === false` takes it out |
| a print to compare with | the page is not vouched for (part 6) |
| a part of the settings, or it cannot be read | the service does not start, and says which line |

## 6. What the computers compare

A page changed on its server could show one answer and sign another. So other computers look at it.

**The print covers everything a person sees.** It is one sum over a list of every file that a browser may get, each with its address, its headers and the sum of its bytes: scripts, styles, icons, fonts and sentences too. The list is made by going through the folders. The desk reads all files at its start and serves only what stands in the list.

**Which headers count.** The desk sets these, by name and value, and they are in the list:

| Header | On |
|---|---|
| `content-type`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`, `cross-origin-opener-policy: same-origin`, `cache-control: no-cache` | every file |
| `content-security-policy`, `permissions-policy` | the document. `frame-ancestors 'none'` stands in the first |

`date`, `content-length`, `connection`, `keep-alive` and `transfer-encoding` come from Node and from the network's program, and are passed over: they cannot change a page. **Any other header is a difference.**

**A print** is written `1:` and 64 hex digits. One thing in the page differs from house to house: the name of the private network in the policy line, which each computer takes from its own settings. The line names no area.

**A page that did not load** says so without any script. The document holds the English sentence and "Try again", a link to `/`. `page.css` hides both for ten seconds, and `start.js` takes them away. `first.js` shows them as soon as three tries have failed. No script or style stands inside the document.

**A computer knows the print from its own installation, never from the page.** When a version starts there for the first time, the carrier works the print out from its own files and writes it down once. From then on it believes that line, not the files, so a file changed later is found, also on the desk's own computer. The tool that installs has the print worked out anew as its last step, for the service may have started in the middle. The version before keeps its line, so a step back raises no alarm. So does the print last seen right, however many versions come before the desk changes.

`prints.jsonl` in the carrier's folder holds the known prints with their versions, the first start, the last good look at each address with the hours since, and what differed. `doubts.json` is written from it. One carrier at a time writes the two: a lock beside `doubts.json`, wherever the carrier's folder is, is taken before the journal is read and ends with the process. A carrier that cannot write the journal does not start. When the journal is missing beside a `doubts.json`, the entries and `checked` are taken over.

**The carriers get a new version first and the desk last.** The tool that brings versions keeps that order.

The carrier asks for the page about once a minute, at uneven moments, without its own key. For each file it sends the headers that a phone's browser sends for it, and no other. So it asks with `request` from `node:https`, for `fetch` adds one. It asks for the list and for each file on it. Each file has 20 seconds, and the whole look 60. A file that its 20 cut has failed, also when nobody told its length; running out of the 60 blames no file. After a file that failed, the list is asked for again, in time of its own. Silent too, the look was silence. When a file failed though the list answered, or what came fits no known print, the carrier looks again after two seconds. The same file failing again makes it another page.

| What it finds | What it writes for Minions |
|---|---|
| a print it knows | the hour of this look, as `checked` |
| no answer | nothing. After an hour the old `checked` means `cannot-check` |
| any other page, whatever version it claims, also before the first good look | an entry in `differed`: the print it saw, `since` the last good moment. When it never saw this page right, `since` is its first start |
| the page is right again, even two seconds later | `until` in that entry. It stays until the carrier has looked on 30 more days. When there are too many, neighbours are joined into one that covers them, which no known print takes away |
| a known print, then an unknown one, then a known one newer than any that this page has shown here | nothing: that is an update. Every other unknown one between two known ones is a difference |
| a new installation knows the print of an entry, as after sleeping through an update | the entry goes, and what waited goes on |

**A clock that was wrong** needs nobody to notice it. For each address the carrier keeps the lowest and the highest hour that its clock showed since the last good look, and between two looks it counts by the time that passed. Both survive a restart. An entry reaches from the lowest to the highest, and grows until the next good look. A `checked` that lies ahead becomes `null`; a good look writes its own hour again. **Limit:** nobody knows what the clock showed while the carrier was stopped, or between two changes within one pause. Whoever can set the clock has rights there anyway.

Minions counts an answer as signed on a page that differed when one of two moments lies between `since` and two hours after `until`: the moment in the answer, or the one when the computer that acts first saw it.

| What the answer is about | What follows |
|---|---|
| an ordinary thing | it works at once and stands as "not signed", with the reason |
| what cannot be undone, or a text | with `cannot-check` it waits until this computer has checked the page, or the person has confirmed in a chat. With `page-differs` it waits for the person's word in a chat alone |

**A page that differs is news at once.** The carrier puts a line into the coordinator's thread when that thread lives on its computer. Elsewhere the agent who reads an answer in doubt tells the person in its chat. The carrier also tells the desk, which calls; that helps only while the desk is honest.

The file is `doubts.json`, in the settings folder of Minions. It names pages by their whole address with the port, never keys. Front Desk writes it whole, beside the old one, and renames it. **With one computer nobody compares.** A carrier in the same service as the desk compares only when the desk's settings name another computer. Otherwise it writes no file, and the page says so under Your keys. **A computer that compared once goes on,** also when no other is left: as long as `prints.jsonl` or `doubts.json` is there, or its settings say `compares: true`. Your keys then says so. A carrier that runs without a desk always compares.

**What this does not stop.** The comparison finds a page that was changed for everybody and stayed changed until somebody looked. An agent with rights on Attic can send the phone another page than it sends to the carriers, or change the page for less than a minute. Whoever lets another file fail at each look, and gives one good look in an hour, leaves no doubt either: a rule against it would doubt good pages on a poor line, and could be got round. What tells a carrier from a phone is its address in the private network, the way it begins an encrypted connection and the version of the protocol. It can also have something signed for a later day. Against that, before something that cannot be undone, the computer that acts writes what was picked into the thread of its lead, on a way that does not pass Attic.

## 7. Keys

| Key | Where its private half lies | What it opens | Where the public half lies | How it is taken away |
|---|---|---|---|---|
| **a person's key** | in the phone, or with whoever keeps its passkeys | signs what cannot be undone and texts, opens a session, vouches for another key, changes people | the desk, and each board's `people.json` | Your keys, from another device. The desk then runs the command of each board that ends it; at Halden's desk her browser does. With no device left, a lead runs that command on the person's word |
| **a session** | in the open tab; the browser never gives it out | ordinary answers and words, for two hours | in each signed answer, with the key that opened it | it ends with the tab, or with its key |
| **a device** | in the browser's store, not to be read out | reading | the desk | with the device |
| **a computer** | a file for one account | the carrier's requests: the talk | the desk's settings | taking it out of the settings |
| **the calls** | a file for one account | asks the services to wake a phone | with each service | a new one; each device then subscribes again |
| **Maya** | in the keychain of that Mac | how many wait and from whom, nothing else | the desk keeps only its sum | Your keys |
| **another area** | its own computer key | three numbers (part 8) | the settings | taking it out of the settings |
| **the first eight digits, a link** | nowhere; the desk keeps their sum | one key, once | | five wrong tries, 15 minutes; a link after a day |

Loading Dock has no key here. It types a command on the same computer, and **that cannot prove who typed it.** So a fault is only ever text beside the words "Loading Dock says", with nothing to press but "Tell the coordinator".

**No private key of a person ever reaches a computer where agents work** (`person-signs-on-the-device`).

### A new key

- **On the page** it counts when somebody already trusted typed its 20 digits. They are made from the person, the key and the addresses of the page.
- **On a board** it counts when a key of the same person that already counts there has signed it, always with the finger. The old device signs that in the same step in which it lets the new one in, and the desk hands it to the boards by their own command. A first key has nobody to vouch for it: its 20 digits are typed at the board's computer.

**An address stays in the entry of a key** also after its page has gone, or the answers signed there would be refused.

**A first key is as strong as the access to that computer.** An agent there can type the digits too, for a key of its own making. For a team this is closed: there a key counts when the protected file with the people was approved.

### After `first-key --again`

| | |
|---|---|
| Gone from the desk | all keys, devices, sessions and Mayas of the person who runs the page. Answers of theirs that no board has yet are not handed over; they stand there to be answered again |
| Still there | the keys of all other people, the computers' keys, the talk, everything already answered |
| On the boards | **nothing changed.** Any program on Attic can type this command, so a board does not believe it. The new key is a first key there and waits for its 20 digits. The old ones count until the board ends them |
| On the page of another area | nothing changed; she adds the new key there |

## 8. The programs around it

| Who | How | When it is silent |
|---|---|---|
| **a board** | the desk runs its command: every 10 seconds while somebody looks, every minute otherwise, and at once after an answer | "Silent since", answers are kept |
| **the coordinator** | the carrier on the computer where that thread lives. It writes `begun`, looks whether the mark of these words is already in the thread, sends, writes `ended` | "Not delivered" after a minute |
| **Engine Room** | the desk runs its commands on the same computer: one gives the whole state, every 5 seconds while somebody looks at the computers; the others pause, resume and switch renting. One act goes at a time, none that is over a minute old. After silence the desk reads the state, and sends the act once more within the minute when it does not show. Without `may_steer` there are no buttons | the last work, with its hour |
| **Loading Dock** | a file with the health of each computer, read when somebody looks; `take-message` for faults. Every hour in it carries its distance from universal time | unknown after half an hour |
| **Maya** | she asks `/waiting` with her key, every 15 seconds | she shows no number |
| **another area** | the desk asks its page for three numbers | "cannot tell whether something waits there" |
| **the services that wake a phone** | the desk sends each notification encrypted for that device | the questions wait on the page |

**Only the person who runs the page sees what Engine Room says.** Its command answers to this computer, not to a person. Until Engine Room has a connection of its own, with a key that says what may be seen, nobody else sees computers, nor that there are any. Then only the real side of the port `engine-room` changes.

An unknown word from any of them is shown as something that this page has no words for, and never left out. Every call has a limit: a time, a largest size, no redirect.

**Another area.** Halden has a desk of its own. After a finger, Hanna's browser fetches Halden's questions from there and hands Halden's answers in there. That desk knows the public half of her key and the address of her page, and checks everything as if she were on its own page. Her own desk hears three numbers: how many wait, the number of the newest question, and that of the newest one for which work stands still. A question that comes back gets a new number. So it can call once for each, at night only for the last kind, and learns no word. Yet it served the script that reads those questions, so **Halden's computers compare Hanna's page too,** as they compare their own: they hold its release. Until they do, every answer from there is `cannot-check`.

## 9. Data

Boards keep every question and answer. Front Desk keeps what no board knows, in one folder that only its account can open:

| File | What it holds | How long |
|---|---|---|
| `people.jsonl` | people, projects, keys and devices, invitations, hours of quiet | always |
| `talk.jsonl` | the words of both sides, when each arrived | always; a new file each month |
| `answers.jsonl` | answers on their way and their states, "not now", what was opened | three months after the board has it |
| `computers.jsonl` | faults and when they were read | three months after they are over |
| `calls.json` | where each device wants to be called, and what it was called for | until it is taken back |
| `prints.jsonl` | on each computer that compares: known prints, the last good look, what differed | the version now, the one before and the last one seen; what differed until 30 more days of looking |
| `files/` | files by their sum | those of the talk with the talk, those of a question 90 days |
| `secrets/` | the computer's key, the key for the calls | never copied |

**Its form** is a journal: one line of JSON for each thing that happened, on the disk before anybody hears "done". Each form has a number, a reader for the number before, and an example that a released version really wrote (`form-has-an-example`). **A new form is read one version before it is written,** so the version before can always take over. A program refuses a form that it cannot read.

| What goes wrong | What happens |
|---|---|
| power fails while a line is written | the half line is set aside, and what it said was never called done |
| a line in the middle is damaged | the area that owns the file stops and names the line; the others go on. When it is `people.jsonl`, nobody gets in |
| less than 5 GB free | no more files; the page says so |
| less than 200 MB free | nothing new is taken. An answer stays on the device, and the page says so. Reading goes on |

**A copy** can be made while it runs: the `.jsonl` files first, then the rest, because a file is on the disk before a line names it. `secrets/` stays out.

**Going back to a copy.** A desk that finds data and no `secrets/` knows that it stands on a copy. It shows everything and sends nothing until the person who runs the page says with a finger that this is the page now. Then it lists all people and keys, and each counts again only when that person has confirmed it, for it may have been taken away after the copy. An answer that had `begun` is said again with the same print and moment. What was `kept` is shown and not sent.

## 10. One laptop, and one server with several people

The same program with other settings.

| | One laptop | Attic, with Studio |
|---|---|---|
| the service is | desk and carrier | desk on Attic, a carrier on each other computer |
| the address | `localhost`, which browsers trust without a certificate | one name that never changes, because every key is tied to it |
| who compares | nobody, and the page says so | each carrier |
| people | one | several, each with a `Seer` of their own |
| calls | from the open page | to each device |

Without settings for Engine Room, Loading Dock, Maya or a coordinator, nothing of it is drawn.

## 11. The promises, and what holds each

| Promise | The law | A test | While it runs |
|---|---|---|---|
| **Nobody signs in a person's name. An answer without a signature is always shown as one** | `person-signs-on-the-device` | a disk of Attic, read whole, signs nothing with a key that counts. Time that is over answers nothing | the desk checks before it writes, the board before it acts. **Limit:** a first key (part 7) |
| **A finger signs what cannot be undone** | | a session signs every such question of every world: the desk refuses each | the desk, before it writes |
| **The person signs what was on the screen** | `decided-in-one-place` for the signed text | every field of a question is changed in turn: the print changes and so does the drawing, or the field is on a short list with a reason | the page works the print out from what it draws; other computers compare the page. **Limit:** a server that lies to the phone alone (part 6) |
| **Words never pick what cannot be undone** | `forbidden-use`: `page-state-final` cannot use what reads words | "A", "yes" and "A, but" are typed into every such question; no pick comes out | the board takes only a pick |
| **An answer goes once, or the page says that nobody knows** | `decided-in-one-place` for the states; `faults-reach-the-door` | the run is cut after every single write and call, the network is taken away, and it starts again: the board holds one answer and the page never says "kept" of it | `begun` is written first; the board takes the same answer twice as one |
| **The wall between areas and people** | `view-is-for-somebody`, `doors-in-one-list` | every text of a world carries a word of its own; after each move all bytes that went to a device, and all that the browser keeps, are searched for words it may not have | a door asks who it is, every time |
| **Nobody learns that something is hidden** | one "nothing here", in `doors-in-one-list` | two worlds, with and without the hidden project, send Omar the same bytes, the page and its headers too | |
| **What an agent wrote is only text** | `only-text-is-drawn`, `page-asks-only-here` | a question full of tags, scripts and addresses is drawn as it is written | the policy of the page |
| **Missing or unknown means closed** | `missing-means-closed` | every line is taken out of the settings, and every field out of a question, in turn: nobody sees more, and nothing gets easier to sign | the service does not start on settings it cannot read |
| **The print covers what is seen** | `page-asks-only-here`, `nothing-from-outside` for doors | one byte of each file in the folders and each header is changed: another print each time | the desk serves only from its list |
| **Nothing that was written gets lost** | | all of a world's drafts, answers and words are found somewhere after every move | |

**A rule sees a shape. These mistakes have none,** and only a test of behaviour finds them:

| The mistake | What the test does |
|---|---|
| a letter or a "yes" becomes a pick where nothing can be undone | types "yes", "A, but" and each single letter into every such question |
| a view ignores its `Seer`; questions of Halden are kept as a draft | the search of all bytes, above |
| the time is over and the advised answer goes | moves the clock a month past every question: no board got anything |
| a missing print, or a text with no `for`, opens | takes out each field, above |
| a doubt is told, and what cannot be undone goes on | gives every kind of answer in every kind of doubt: the page says what it waits for |
| a finger is asked for by itself | opens every world and touches nothing: nobody asked for a key |
| a cut call counts as never made | cuts the run, takes the network away, then lets it answer |
| an unknown header is passed over | adds one with an invented name: another print |
| a server knows the carrier by its words | each request is compared with one that a real phone sent for that file: the same headers |
| a computer that became alone holds everything back for ever | takes the other computer out of the settings: this one goes on looking, and finds a changed page |
| a clock that was wrong hides a changed page, or holds everything back for days | moves the clock both ways, several times, by seconds and by days, around a changed page, without a network too, with answers just before and after each change: each one given on that page is in doubt, and one good look ends `cannot-check` |
| a good page is doubted in an update | brings three versions before the desk changes: no entry |
| a changed page leaves no trace | keeps one file silent, or without an end, while the list answers; changes the page for two seconds, also between a step back and a step forward; answers a little at a time; runs two carriers; takes the journal away, or the right to write it; makes more entries than fit |
| "no room" is taken and forgotten | fills the disk before each write in turn: nothing reads "done" |
| a door, or the service, swallows a fault | lets each port throw behind each door: the answer says that it went wrong, never "nothing here", and the fault stands in the log |
| people can be changed by any person | holds a second, written list of who may do what, and tries every door as each kind of asker |
| a name in a header lets somebody in | asks every door with the network program's headers that name Hanna, and without a key: a stranger's answer |
| the page goes where an agent wrote | touches every address in a question, in memory and in a browser: the page stays, and only `https` opens, outside |
| three words said in the code | puts a mark around each sentence of `src/words/sentences/`: whatever is on the screen without one came from the data |

## 12. Tests

**One simulator** runs the real desk, the real carriers and the real page, except its drawing on glass, in one process. `sim/` holds the invented side of every port and what they share: boards, phones with keys, computers that sleep.

| World | What it is for |
|---|---|
| `hanna` | the design: three people, ten projects, Halden, seven computers |
| `laptop` | one person, one project, nothing else; it starts before the first key |
| `bad-day` | every program around it silent or lying in turn |

Tests, the demonstration and exploring agents act in them through the same moves.

**No test waits, and none can hang on the speed of the computer.**

| What makes a test hang | What makes it impossible |
|---|---|
| ten seconds, a minute and an hour pass for real | the clock is a port, for the page too. A test moves it (`time-and-chance-through-ports`, `tests-never-wait`) |
| it looks again and again whether something has come | it holds an operation, waits until it is reached, and lets it go |
| programs and ports of the computer in every test | a test of behaviour has neither (`tests-start-nothing`). The few from outside let the system choose the port and read it from the program |
| a slow run looks like a fault | `test/run.mjs` counts processor time and programs, and fails a test that stands still for 0.2 seconds |

**The page without a browser.** State goes in, objects come out. A test presses the button that carries an act and reads the sentences, so every state of the design runs in memory.

**From outside,** in `test/outside/`: the shipped service is started once, and every kind of asker, and a stranger, tries every door. Then the command.

**What needs a real browser,** at most twelve tests, in Chromium and in WebKit: the key window with an invented key; which answers fit under the text; that the end of a text was on the screen; buttons of 44 points; the locked frame; the worker and a notification; a page without its scripts, then without its first file and its style too; the policy refusing a planted script; focus and keys on a computer; the browser's memory after Halden was open; no network and back. The key window and the notification run in Chromium only. They all wait for the page to say that everything it began has settled, and movement is off.

**What only a real iPhone shows** is one list for one sitting: the key window, the keyboard, a notification that replaces another, and the look. `sim/sitting.ts` opens it: the world `hanna` behind the real doors, with a real key, clock and notifications, and no real board. It never ships, and stands on a computer of its own.

**Every contract** (`test/contracts/`) runs on the invented and on the real side: the installed Minions on an empty board, and the saved examples of Engine Room and Loading Dock until they can be started.

## 13. The law

`lawcheck check --full --strict` judges the repository, and `node .lawcheck/faults/plant.mjs` plants 195 mistakes beside 195 correct neighbours in folders of its own. Whoever writes code does not touch the law. A looser rule or a new exception in `allowed.mjs` is a question for the owner of the project.

### Rules

| Rule | What it stops | From |
|---|---|---|
| `person-signs-on-the-device` | signing, or making a key, outside the page's two files and the computer's own adapters; a key that can be read out; a frame that lets an agent's page into this one | design 5, 6 |
| `decided-in-one-place` | a second file that builds a signed text, beside `signed.js` and the checker, or says what became of an answer or that a page is in doubt | design 4, 5, 11 |
| `view-is-for-somebody` | a view without a `Seer`, a `Seer` made elsewhere or for somebody who "sees everything", a way out of the desk that no view made | design 7 |
| `doors-in-one-list` | a door beside the list, one without who may ask, one more for anybody, two kinds of "nothing here" | design 6, 7 |
| `missing-means-closed` | `!== false`, `?? true`, `?? all`; asking by a word that closes; `permanent` asked in any way but `=== false`; a session accepted beside the finger; a file left out of the print by its name | part 5 |
| `only-text-is-drawn` | an element or a script made out of a text; an address that did not go through `address.js`; an attribute set by a computed name | design 1 |
| `page-asks-only-here` | network, memory or window outside their file; anything loaded from elsewhere; a worker that answers for the page | design 11, 13 |
| `sentences-in-one-place` | a sentence outside `src/words/sentences/` | part 4 |
| `areas-apart` | reaching past another area's `offers.ts`; an area nobody drew | part 3 |
| `nothing-from-outside` | a file, a package or the network in the inner layers and in a door | part 12 |
| `time-and-chance-through-ports` | a hidden clock, timer or random number; an hour said without naming its time zone | part 12 |
| `faults-reach-the-door` | a swallowed failure; "no" or "nothing there" made out of no answer; a refusal that nobody looks at | design 11 |
| `port-has-two-sides` | a port without its real side, its invented side or their contract | part 12 |
| `one-way-out` | a shell, a file written in place, a write in `src/careful/` that nobody waits for, a program without a limit, listening beyond this computer, a package; a call by `fetch`, without a limit or a largest size, to where an answer sends it, or without a certificate | part 3 |
| `form-has-an-example` | a stored form without a number or without an example of it | part 9 |
| `app-does-not-know-the-simulator` | code that asks whether it is being tested | part 12 |
| `tests-never-wait` | sleeping, looking again and again, and reading the clock, in a test | part 12 |
| `tests-start-nothing` | programs and the network in a test of behaviour | part 12 |
| `english-only` | another language, Polish in every form, also in names of fields and addresses; one question in the prototype stays as it was asked | this part |
| `nobody-real` | an address, number, key, folder, project title or time zone that could be somebody's | this part |

**The types** stand in `.lawcheck/law.yaml` alone.

**What the law cannot see.** A real name that is an ordinary word: whoever has a list of those checks each push against it, for a list here would publish them. Pictures, fonts and history are not read either, so files come in without their history.
