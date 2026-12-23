# Front Desk

Agents work on several projects. Sometimes one needs a person: to choose, to agree to a text, to do what no agent can. Such questions come to Front Desk. A person answers on a phone, and the agent goes on.

`prototype.html` shows all this on invented data. A word like `#question` is an address in it: `prototype.html#question/phone/dark/hanna` opens one state on one device, in one look, for one person.

**(not built yet)** marks some of what is still to come; this repository so far holds only the comparison of the page. At a heading it covers the whole part. In the tables bold words are buttons.

In the examples Hanna Wilk runs the page. Omar Lind answers for one project, Returns portal. Ida Moss has just got a link.

**Left for later:** the words of the page in another language.

## 1. What a person does every day (not built yet)

- **See what waits.** The page opens on the talk with the coordinator, an agent who looks after all the projects. Above it stands one card: how many questions wait, and the first of them. Somebody without a coordinator has "Your answers" in that place. `#home` `#home-loading` `#home-empty` `#home-full`
- **Open a question.** It takes the whole screen of a phone. `#question`
- **Answer with one touch.** Up to four answers, each with what it leads to. The advised one is gold and says why. `#answer-undo`
- **Answer in words.** "A, but show the last day as a date too" goes out as A with those words. `#question-words`
- **Take it back** for ten seconds. Until then no agent sees it. `#answer-undo`
- **See where the answer is:** arrived, then picked up. `#answer-arrived` `#answer-taken`
- **Change it later,** or leave it as it was. The old answer stays, struck through. `#answer-change` `#answer-changed`
- **Put it off:** an hour, this evening, tomorrow morning. On a phone also until they sit at the computer, when a computer has a key of theirs. A trace with "Bring it back" stays in the talk. `#question-later` `#put-off`
- **Read a long question.** It says how many screens are left. The answers wait in a drawer below, which says how many are out of sight. `#question-long` `#question-long-answers`
- **Agree to a text** letter for letter, with a face or a finger. A tap on a paragraph writes about that paragraph. `#consent` `#consent-remark`
- **Write to the coordinator,** with files. The words say when they arrived, or after a minute "Not delivered", with **Send again**. `#talk-arrived` `#talk-not-delivered`
- **Be called** when something waits. From 23:00 to 7:00, by the clock of the device, only for what cannot wait. `#calls-notice` `#calls-off` `#calls-blocked` `#calls-iphone` `#calls-none` A notification the device cannot read, from another version of the page, says "Something waits. Open the page." `#calls-cannot-read`

Everywhere:

- An open question changes only after "Show the new one". `#question-changed`
- For half a second after a question appears no touch counts, and a quick second touch is never an answer.
- What somebody began to write is never lost, not even after Cancel. When its question closes, the words can still go to the coordinator, or be copied. `#question-withdrawn`
- A device that is in may read. After two hours the page asks who is there before the next answer, and before words to the coordinator. `#question-confirm`
- What an agent writes is only text, never a button of the page.
- A question, an answer and a file stay in the language in which they were written. `#board-other-language`

**On a computer** arrows move between questions and Escape goes back. A letter from A to D marks an answer, and "Enter sends it" stands beside it. Any further character, a space too, carries the whole text into the field. A consent is under no key. `#question-key`

The rest is under **More**. `#more`

## 2. The look (not built yet)

Front Desk wears the look of Maya.

| Role | Dark | Light |
|---|---|---|
| page / card / raised | `#0B0B0D` `#16151A` `#1B1A1F` | `#FAF6EC` `#FFFDF8` `#F2EADA` |
| line / strong line | `#211F1A` `#332F26` | `#E9E0CD` `#D8CDB6` |
| text / quiet text | `#E7DECB` `#8C8678` | `#2A1F10` `#6B604F` |
| the gold button | `#F8D794` | `#F2CB79` with the edge `#A67C25` |
| arrived / waits / broken | `#45D483` `#E6A15C` `#E5675C` | `#1C7443` `#8F520C` `#B0342A` |

Type is Inter. Short labels, commands and digits are JetBrains Mono.

**One gold button on a screen:** what most people will press.

**A sign is a shape first and a colour second.**

| Sign | Says |
|---|---|
| amber square | waits for you |
| two amber bars | work has stopped until you answer |
| ring with a number | seconds left to take it back |
| open grey circle | on its way, or waiting |
| dashed amber circle | nobody can tell |
| green tick | arrived, checked, healthy |
| red triangle | broken, stopped, or cannot be undone |

A thin gold line on the left marks text that is given letter for letter.

**Phone.** Everything a person presses is at least 44 points high, and the answers stand near the thumb.

**Computer.** The talk and the rooms under More stand on the left, the question always on the right. Answers that do not fit under the text stand beside it.

**Tablet and a turned screen.** The question stands above, the talk below.

**A line above the talk** says what must not be missed: an answer that did not count, a new key, a fault. It stays until it is opened.

## 3. All that waits (not built yet)

"1 of 11" above a question opens the list. `#list` The card, the list and the tab's title give the same number. What Hanna put off, what waits for somebody else and what the page cannot show are not in it. Each question from Halden counts.

- Questions on which work has stopped stand first, then the heavier, then the older.
- What was put off stands at the end, with its hour.
- What somebody else put off stays in its place, and the row says who and until when. `#put-off-by-other`
- What waits for somebody else stands last. `#board-list-other`

**With forty projects** More shows only the silent ones, and "All projects" opens the rest. There a name is typed, also where a person gets projects. `#more-full` `#projects` `#people-invite-full`

## 4. Questions from boards (not built yet)

A project keeps its questions on a board of Minions.

| What came | What a person can press |
|---|---|
| a question | the answers the agent wrote `#board-question` |
| an idea | Yes, let's do it; Shelve it; Drop it `#board-idea` |
| a requirement | Yes, it must be so; Shelve it; No, drop it `#board-requirement` |
| a task only a person can do | I will do it; Not for me `#board-task` |
| the same, taken on | steps to tick, Done; Not for me after all `#board-task-mine` |
| something to look at | I have seen it `#board-look` |
| a text | Sign with your face and send; Do not send it `#board-text` |
| a change of what was agreed | Take the new text; Keep the old text `#board-change` |
| old rules to remove | Remove both; Keep both `#board-pruning` |
| finished work to let in | Open it on GitHub; Not yet `#board-merge` |

Under each answer stands what it leads to, in the page's words or, when it has none, the board's. "Not yet" is no answer: the question comes back tomorrow morning.

### What an answer really does

Under a thin line, the page says what the board will do, if anything:

> 60 days  
> All that the contract allows.  
> ▥ This answer drops: “A reminder on day 55”

The page makes that sentence from the act on the board, with titles, never the number of a card. An unknown act has the board's sentence.

### Whom it waits for

When a board names a person, only that person has the buttons. The others read "This waits for Omar Lind. You can read it, and only Omar Lind can answer." `#board-for-other` When it names nobody, everybody who answers for that board can. A text to agree to then waits for the person who runs the page.

### Where each field of a board stands

| Field | Place |
|---|---|
| `text`, `context`, `details` | the heading, the text, "Technical details" |
| `short`, `stands_short` | a notification |
| `since`, `asks` | the line above: which project, what it wants, since when. "Asked by “Depots • Lead”" only for Hanna, when another lead asks |
| `stands`, `weight` | amber: "The returns form waits for this." The weight orders the list |
| `by` | "Needed by 16:00". Later: "This was needed by 10:30. It still waits, and your answer still counts." `#question-deadline` |
| `permanent` | red triangle: "This cannot be undone.", and why |
| `reach` | above the answers, only at a question: "Will apply to everything marked “returns”", or to the whole project, this piece of work, this once |
| `choice`, `leads`, `code` | the answer and what it leads to, or the page's own words for it |
| `recommended` | under the gold answer: "Advised: Nine of ten come within 21 days." |
| `preview` | pairs under an answer: "Bill, 1 page" |
| `act`, `does` | what the answer really does |
| `meanwhile`, `without` | under the text: "Meanwhile" and "Without an answer" |
| `links` | "Addresses to look at", written out, opened outside the page |
| `steps`, `files`, `agree` | the steps, the files, the text that goes out |
| `for`, `instead` | who has the buttons; what "Show the new one" opens |

### What the page cannot show

- **An unknown kind.** The card and the list say so: "Returns portal asks something this page cannot show, since 10:31. The question is safe there. An agent can read it to you." **Copy for an agent**. `#board-unknown`
- **A question that came damaged.** When it differs from the print the board gave, the page shows nothing of it and fetches it again. `#board-print`

### Pictures and files

- A touch enlarges a picture. `#file-picture`
- A page to click opens inside Front Desk, shut off from everything else. `#file-page`
- Any other file has its name, its size, what the agent says about it, and "Look" or "Fetch".
- A big file comes in parts: "Part 3 of 4, 80 of 153 MB". `#file-pieces` When one is missing, the page says why and asks again. `#file-part-missing`

### Own words, and how they were read

A lead of the project reads every answer with words or a file, also words beside a touched answer. Until then the work waits.

| What happened | What stands under the answer |
|---|---|
| nobody has read them | Nobody has read your words yet, and the work still waits. `#words-unread` `#words-beside` |
| read as one of the answers | Read as: A, 30 days **Not what I meant** `#words-choice` |
| read as a rule | Read as a rule, and what it will apply to **Not what I meant** `#words-rule` |
| read as a question back | The answer is in a new question. **Open it** `#words-asked-back` |
| the question was written anew | The question was rewritten after your words. **Open it** `#words-anew` |

### An answer that did not count

When something else was faster, "Your answer does not count" stands under the answer and in a line above the talk. A word in brackets is what the board said.

| What was faster | What stands under the answer |
|---|---|
| somebody else (`answered`) | Omar Lind answered first, at 10:41: 30 days. `#answer-too-late` |
| a new wording (`changed`) | The question changed before your answer arrived. **Open the new one** `#answer-old-wording` |
| the end of the question (`gone`) | The project withdrew the question before your answer arrived. `#answer-not-needed` |

Only the person who gave an answer can change it.

**An act that was refused** says why: "Your answer arrived, but it could not be done: the idea was already in the plan. Nothing changed." **Open the question** `#act-refused`

### An answer changed later

Hanna answers 30 days here, and later tells an agent to make it 45. A line above the talk says so, and under her answer stands: `#changed-in-talk`

> Changed later  
> Make it 45 days, the warehouse agreed.  
> An agent on Studio wrote it down at 10:31. It counts even without your signature. **That's wrong, correct it**

The button opens the question again, and a signed answer replaces what the agent wrote. When what the first answer made no longer stands as it was: "It can no longer be changed here: the form went live with 30 days at 10:25." **Write about it** `#answer-in-use`

## 5. What cannot be undone, and texts to agree to (not built yet)

Two kinds of answers cannot be taken back once they have begun: one that the agent marked so, and a consent to a text. `#irreversible` For both:

- **Only a touched answer counts,** and each one asks for a face or a finger. `#irreversible-finger`
- **Words choose nothing,** and the page says so: "Words alone decide nothing here. Somebody reads them, and the project asks you again." `#irreversible-only-words`
- **Words beside a touched answer hold it up:** "Nothing is done until somebody has read them, and the project may ask you again." The one who reads can say only that they change nothing, or the project asks anew. `#irreversible-words` `#irreversible-unread`
- **Until it has begun, the person can answer again or stop it.** "Change" asks for the face or the finger, taking back does not. Both answers stand with their hours. `#irreversible-changed` `#consent-change`
- **In a talk,** a plain yes under the whole text is a choice. Other words there can only stop. `#stopped-in-talk`
- **Before it begins,** the computer that acts writes into the thread of its lead what was picked, by whom and when. Without that thread the answer waits: "This waits. The lead's thread cannot be found, so nobody has been told yet." `#irreversible-no-lead`

| State | An answer that cannot be undone | A consent |
|---|---|---|
| given | Returns portal has your answer. Nothing has been done yet. **Change** **Take the answer back** `#irreversible-given` | Carrier rates has your consent. Nothing has gone out yet. **Change** **Take the consent back** `#consent-given` |
| taken back | Nothing was done. Returns portal hears that you took it back. `#irreversible-taken-back` | Nothing went out. Carrier rates hears that you took it back. `#consent-taken-back` |
| begun (`used`) | Begun at 10:33. No word since. `#irreversible-going` | the same `#consent-going` |
| done | Returns portal says it was done at 10:36. `#irreversible-done` | Carrier rates says it went out at 10:36. **See what you signed** `#consent-went` |
| taken back too late | with the hour it was done | with the hour it went out `#consent-too-late` |
| the project says that it does not know | Nobody knows whether it was done. The project is finding out. `#irreversible-unknown` | Nobody knows whether it went out. The project is finding out. `#consent-unknown` |

### Not signed

A board also takes an answer without a signature, and works by it. Front Desk always shows that: `#not-signed`

> **Not signed**  
> An agent on Studio wrote it down at 10:31. If you did not say this, take it back.

When it takes the place of a signed one, both stand there in red: "Not signed, and it replaces the answer you signed". A red line stands above the talk, and the device calls at any hour. `#not-signed-replaces` `#not-signed-calls`

### A text and its files

Files stand in two groups: **Goes out with the text** in amber, **Only for you to look at** in grey. `#consent-files`

Above the button stand the recipients and what the signature covers: "Goes to Alder Parcel, Brook Express, Tern Post. Your consent covers this text, Volumes 2026.xlsx and Depots.pdf, exactly as they are." With more than three files it gives their number. `#consent-signing`

**Reading comes before signing.** Until the end of the text, and of the list of files that go out, has been on the screen, the gold button is "Read on", which goes one screen further. No file has to be opened. The signing button stands quiet, and works. A short text has it gold at once. `#consent-short` A text that comes back starts anew.

**"Do not send it"** refuses the text, with a face or a finger, and the project drops it. `#consent-refused`

While somebody writes a remark, the signing button is gone. When the text comes back, the page compares it, the recipients, the way and the files with what the person saw, and marks every difference. `#consent-remark` `#consent-again`

## 6. How the page knows you (not built yet)

**Only a key lets a person in.** The address of a phone in a network never counts. A key is made once on a device, and a face, a finger or the lock of the device opens it.

| Who comes | Who vouches | How |
|---|---|---|
| the first phone | the computer where Front Desk was set up | it shows 8 digits, typed on the phone `#first-phone` |
| the first browser on one laptop | the same laptop | the start opens the page there `#laptop-start` |
| a second device | the person's first device | it opens the address and shows 20 digits, typed on the first `#keys-compare` |
| somebody with a link | the person who runs the page | the new one reads 20 digits over the phone, and they are typed `#people-compare` |
| a second key on one device | the present key | a face or a finger `#second-key` |

**The 20 digits are typed, never confirmed.** The side that lets in does not show them. Five wrong tries throw the new key away. `#people-compare-wrong`

**A board keeps its own list of keys.** A new key counts there when a key of the same person that already counts has signed it, which happens as the person lets the device in. A first key has none behind it: its 20 digits are typed once on the computer of the board. For a team, see part 7. Until then an answer works, and says "Not signed. Carrier rates does not know this key yet." Your keys shows the digits. `#answer-new-key` `#key-not-known` The person's other devices hear of every new key: "If it was not you, remove it." `#key-added`

### The first phone

Whoever sets Front Desk up types there:

```
$ front-desk first-key
ask.hannawilk.example  4821 9035  10:57
```

Hanna opens the address on her phone, types the digits and makes her key. They work once, for 15 minutes, and five wrong tries end them. `#first-phone` `#first-phone-in` `#first-phone-wrong` `#first-phone-ended`

When somebody who saw the digits is faster, her phone says that she has no access, and the computer says:

```
$ front-desk first-key
Somebody has run this page since 10:44, with 1 key. Nothing was changed.
To take away all keys of that person and begin again: front-desk first-key --again

$ front-desk first-key --again
The key made at 10:44 is taken away. It had answered nothing. No other person lost a key.
ask.hannawilk.example  7310 2284  11:02
```

Every device that lost its key says at once when, and what to do. `#keys-taken-away` The next one is a first key again.

### What stops a stranger

- **With the address** they read "You do not have access to this page", and not whose page it is. `#stranger`
- **With the link of somebody else** they make a key that opens nothing. The digits Ida reads are others, and that key is thrown away. `#invited-denied`
- **With a locked phone** they need the face, the finger or its lock. The person removes its key from another device. `#keys-remove`
- **With an unlocked phone and the page open** they can read, answer ordinary questions and write to the coordinator, for two hours at most. Halden, part 5, people and keys still ask for the face or the finger.

## 7. Several people on one page (not built yet)

### Inviting

Under More, People, Hanna writes a name and picks the projects. The page makes a link for her to send. It works once, for a day. `#people` `#people-first` `#people-full` `#people-invite` `#people-link`

1. Ida reads "Hanna Wilk invites you to answer for Returns portal", and what she will do here. `#invited`
2. Her screen shows 20 digits, to be read to Hanna over the phone and never sent in a message. `#invited-digits`
3. A line above Hanna's talk says "Ida Moss waits to be let in". Hanna types the digits. `#key-waits` `#people-waiting` `#people-compare`
4. Ida is in, reads what will come here, and finds one button for notifications. `#invited-first`

On the board of a team, whoever leads it lets a new person in, and Hanna's page opens that change. `#people-review`

When a browser cannot make a key, the page offers another browser or a lock on the device, and the link still works. `#invited-no-key` A used link lets in with its key. `#invited-old-link`

### What each one sees

Omar sees only the questions of Returns portal and his own answers. Each has their own keys and notifications.

**Omar does not learn that something is hidden from him.** Where a sentence would name a computer, he reads "the computer of Returns portal".

**Giving a project and taking one away** ask Hanna for a face or a finger. Removing a person also asks once: "Omar Lind will no longer open this page. Answers already given still count and keep the name." `#people-person` `#people-take-away` Omar reads who ended it and when. What he had not sent stays on his device until he closes the page. `#access-ended`

**Somebody answered first.** The other person sees that answer in place of the buttons: "Omar Lind answered at 10:41: 30 days. Your words were not sent." `#answered-by-other` An answer from their other device reads the same. `#answered-elsewhere`

## 8. Computers (not built yet)

One card for each computer, and one for two that share a processor. **Loading Dock says whether a computer is healthy. Engine Room says whether it is busy.** When one is not there, its lines are missing. `#computers-no-dock` `#computers-no-engine`

- **Loading Dock is silent:** "Health unknown since 8:10". `#computers-dock-silent`
- **Engine Room is silent:** the last work, with its hour, and nothing to pause. `#computers-silent`
- **Neither is there:** no row "Computers" under More. `#computers-none`

**Health comes from one file.** Loading Dock writes it every ten minutes and gives its path. The last hour says when somebody looked at that computer. Each hour carries its distance from universal time, and the page shows it by the clock of the device.

```
written: 2027-03-17T08:50+01:00
Attic   works       2027-03-17T08:49+01:00
Cellar  waits       2027-03-17T08:49+01:00
Porch   no answer   2027-03-16T17:50+01:00
```

`works` is "Healthy", `broken` is "Fault". `waits` is "Waits for a person". `no answer` is "No answer, last checked yesterday, 17:50", also for a computer that is asleep. When the file is older than half an hour, health is unknown.

### What a person can do

- **Pause** one computer, or both that share a processor. What runs will finish, and nothing new starts until "Resume". `#computers-paused`
- **Rent on or off.** The card says what it cost today and this month, both limits, how long the money lasts, and what runs there. `#computers-rent-off`
- **See what waits** for a computer, and why. When Engine Room has a guess: "Probably starts about 10:50." `#computers` Work with no name for this page: "And 1 more, without a name here".

| What Engine Room says | What the person reads |
|---|---|
| a program holds it, and says why | No new work until 11:15. “a recording is being transcribed” `#computers-held` |
| why a job waits | It needs a Mac, and none is free. No computer has room for it now. It can run only on Studio. It waits until other work is done. It needs a computer where nothing else runs. It starts in a moment. The computers it could use take no new work now. `#computers-full` |
| a limit | Taking less work than usual: low on memory (or disk, battery, heat). Only the last check of finished work. One job at a time. |
| `not_rented` | A Mac cannot be rented. This project does not use rented computers. It needs a larger computer than the rented ones. |
| `why_not_more` | No more are rented: the starts or the money for one day are used up, the rest is set aside for running work, or as many work as may work at once. `#computers-rent-stopped` |
| the money is gone | This month's money for renting is used up. A higher limit is a question that will come here. `#computers-money` |
| nothing about the pause | Cannot tell whether it worked. `#computers-act-unknown` After a minute the request has ended. **Try again** `#computers-act-lapsed` |
| no more connection | Engine Room has ended the connection. **All right** `#computers-ended` |
| a form the page does not know | It runs a newer version, and the page needs an update. `#computers-newer` |

**Front Desk calls nobody about Engine Room.** Loading Dock does, or a question.

**Something unusual** stands above the cards. Three things pass by themselves: Porch has been silent since 9:50, a job that could run elsewhere holds Studio, the money for renting ends soon. `#computers-passing`

The others need a person and have **Copy for an agent**: `#computers-unusual`

- No work runs on Cellar since 3:00, because a trial there could read a key. Below stand the kind of key, the place and the last good trial, never the key.
- No trial has run on Porch since 21 December, so nobody knows whether work there could read a key.
- Nothing can be rented since 9:05: the key, the account or the plan for renting needs a person.
- Studio works without its fence since 8:20: work there can read the keys of the account. Below stands who took it off, and why.
- Something on Attic that this page has no words for.

`#computers-first`

## 9. A fault of a computer (not built yet)

Loading Dock tells the agents first. A message reaches a person in four cases:

- the agents have not mended it. `#fault`
- only a person can mend it, such as signing in somewhere. `#fault-only-you`
- a computer got where it may not go, at once. `#fault-wall`
- the person has no coordinator. `#fault-alone`

**A fault is no question.** Neither the list nor Maya's number counts it.

1. **The device calls** with the first line of the message. At night only for a wall, for the rest at 7:00. `#fault-call`
2. **Then** it stands as a red line above the talk, until somebody opens it. `#fault-home`
3. **Opened,** it shows the computer and since when, the words of Loading Dock as they came, and why it comes to a person. What Loading Dock asks for stands apart, and the page runs nothing of it. "Tell the coordinator" puts "Loading Dock asks: loading-dock tidy Attic" into the talk, ready to send. `#fault`
4. **Later** it stands in More, Computers, red as long as something is broken. `#faults-list`

When it works again, the same entry says so, and replaces the old notification silently where the device allows it. `#fault-over` Above the talk a green tick stands until it is opened. `#fault-over-home`

**Several at once** are one line and one notification. `#faults-many`

**An old one** says that nobody has spoken of it since. `#fault-old` **The first message** (`trial`) only checks the way. `#fault-first` **A computer of another area** sends its faults to the page of that area. `#fault-area`

### Two commands for Loading Dock

`front-desk take-message` takes one message on standard input. Above the empty line stands what the page needs, below it the text for the person, its heading first.

```
$ front-desk take-message <<'END'
fault: attic-room
computer: Attic
since: 2027-03-17T08:52+01:00
because: not mended
ask: loading-dock tidy Attic

Attic is running out of room
24 GB are free, and it should have 30. Everything still works.
END
taken
```

`because` is one of `not mended`, `only you`, `wall`, `no lead`, `trial`. `ask` may be missing. The message that it works again has the same `fault` and one line `over: 2027-03-17T10:36+01:00`, and needs no text.

`taken` means written down, safe from a restart, and not yet seen. The same message sent twice gives `taken` twice and calls once. Anything else is one sentence, the reason:

```
Only Loading Dock can hand in a message.
Nobody has a key on this page yet, so nobody would see it.
This is not a message for this page: the line "fault" is missing.
The text is longer than 4,000 characters.
Mill belongs to Halden. Its messages go to the Front Desk of Halden.
```

`front-desk last-opened` prints when a person last opened such a message, such as `2027-03-17T08:55+01:00`, or `never`. **Opened** means that its text stood on the screen of a device. Both commands end without an error, refusals too.

## 10. One laptop and no phone (not built yet)

1. The start opens the page by itself, in a browser. The first step makes the key, within 15 minutes. `#laptop-start` After that the page gives a sentence for an agent, who starts it again. `#laptop-late`
2. The second step connects a project, with a sentence for its agent. "Later" goes on without one. `#laptop-project`
3. The third step chooses how it calls. A browser shows a notification only while it is open. `#laptop-called` `#laptop-calls`

Then it says what will come here. `#laptop-empty` `#home-first`

## 11. When it does not work

When the page does not know, it says so, with the hour of the last thing it knew. All of this is (not built yet).

| What happened | What the person reads | What the page does by itself |
|---|---|---|
| the device has no network | You see the state of 10:38. You can read and write. | gives the buttons back `#no-network` `#no-network-question` |
| an answer or words wait for the network | It goes out when you open this page with a network. **Take back** | sends it then `#answer-no-network` |
| a part of the page did not arrive | The page did not load. **Try again** | after three tries says so `#not-loaded` |
| Front Desk does not answer | No answer since 10:38. Its computer may be asleep. | asks again `#page-silent` |
| a project is silent | Silent since 9:15. Its questions may be out of date, and new ones do not come. | asks again `#board-silent` |
| an answer to it (`no-network`) | Kept here until Returns portal answers. **Take back** | sends it again `#answer-kept` |
| the page of another area is silent | This page cannot tell whether something waits there. | asks again `#area-silent` |
| nobody knows whether it arrived (`unsure`) | Cannot tell whether it arrived. Nothing can happen twice. | sends the same one until it hears `#answer-unknown` |
| the project takes nothing (`stopped`) | An agent has to look at it there. Your answer stays here. **Send again** **Take back** | nothing `#answer-stopped` |
| the signature is wrong (`bad-signature`) | Nothing was written down. **Answer again** | `#answer-bad-signature` |
| the page asked wrongly (`bad-call`) | This page made a mistake and the answer did not go out. Hanna Wilk has been told. | tells Hanna, with **Copy for an agent** `#answer-page-fault` `#page-fault` `#page-fault-home` |
| nobody picked the answer up | Nobody has picked it up for 10 minutes. The project tells everybody who leads it. | `#answer-not-taken` |
| a board is older than the page (`unknown-form`) | Not signed. Returns portal is older than this page and cannot read its signature. Your answer works all the same. | sends it again without the signature, whatever it is about, and calls nobody `#answer-older-board` |
| a computer cannot check the page (`cannot-check`) | Not signed. From 9:36 Attic could not check whether this page was still the real one. Your answer works all the same. | `#answer-not-checked` |
| the page differs from the one it knows (`page-differs`) | Since 10:38 this page differs from the one Attic knows. Most often that is a newer version. | calls at once, and says it until it is cleared up `#page-differs` `#page-differs-calls` |
| the key of this device was removed | when, and from which device. **Add this device** | forgets what it kept `#device-removed` |
| a project is newer than the page | Its new questions are not shown. | shows them after the update `#newer-form` |

**What was written on this device and never sent,** by an earlier version too. A line below the first question says "5 things were not sent", as long as one is left. `#not-sent` Nothing goes out by itself: words have **Send**, an answer only **Open the question**, where nothing is marked. Where nobody knows yet whether it arrived, it says so, with **Copy** alone, as for a closed question. Of Halden it says only that there is something, until the finger. **Remove** leaves "Bring it back" until the list is closed. `#not-sent-list`

**A page that nobody can vouch for.** Every computer compares the page with the one it knows. A page that differs is in doubt at once, one that could not be compared after an hour. What the answer is about decides:

- **An ordinary answer works at once,** and stands as "Not signed" with the computer, the hour and the reason. No agent is named. A reason the page does not know is "Nobody knows why."
- **What cannot be undone, and a consent, wait:** "This waits, but not for a signature." After `cannot-check` it goes on when that computer has checked the page, or the person confirms it in a chat with an agent. `#irreversible-not-checked` `#consent-not-checked`
- **When the page had differed,** such an answer, given in that time or within two hours after, waits for the person's word in a chat alone. A page that is right again releases nothing. If it was only a newer version, the answer goes on by itself. `#irreversible-page-differed` The question says so before the answer. `#page-differs-question`

A page that differs cannot be trusted to say so, so an agent says it in its chat first. With one computer nobody compares, unless it did so before: then it goes on, and Your keys says "Only Attic compares this page, and Attic also serves it."

## 12. Maya and the keys (not built yet)

### Maya's sign-in (not built yet)

Maya shows a code and opens the page: "Does your Maya show the same code?" She will see how many questions wait and which projects ask, never what they are about, and she cannot answer. `#maya`

**The same code, let it in** needs a finger. `#maya-in` **A different code** lets nobody in. `#maya-other-code` After five minutes the request has ended. `#maya-lapsed`

### Your keys

Every device that opens the page, when it was last used, and who keeps its key. `#keys` `#keys-full`

**Removing** asks once. Answers given with that key still count. `#keys-remove` The page says "removed" when every computer has confirmed it. Until then: "Ended at 10:42. Studio has not confirmed it yet." `#key-ended`

**Adding a device** begins on a device that is already in. A request that nobody began there does not appear. `#keys-add` `#keys-add-new` `#keys-compare`

### A lost key (not built yet)

Somebody who loses their only key cannot come back alone. A second one helps when somebody else keeps it: a password app, a device of another make or a USB key. The page offers it once in the talk, after the first answer. `#second-key` Your keys says it as long as one keeper has them all. `#keys-one`

When no key is left, Hanna uses `front-desk first-key --again`. Omar asks her for a new link.

## 13. Several areas on one list (not built yet)

Halden is an area: work kept apart, with its own computers and its own Front Desk.

**Hanna's page knows only how many questions wait there.** They are one row: "2 questions from Halden". One face or finger opens all of them until the page is closed, for two hours at most. Then the browser fetches them straight from the page of Halden, and the answer goes straight back. `#area-locked` `#area-open`

**The wall holds both ways.** Hanna's page keeps no title, no text and no answer of Halden. Her talk says "You answered a question from Halden". `#area-answered` When her words name Halden, the page asks for whom they are, and nothing goes before she says it: "Send to Halden" or "Send to the coordinator". Words to Halden need the same face or finger. `#area-words` `#area-words-sent` The page of Halden sees nothing of the other projects. `#area-own-page` A notification says only that Halden has a question.
