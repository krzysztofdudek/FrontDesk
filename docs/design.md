# Front Desk

Agents work on several projects. Sometimes one needs a person: to choose, to agree to a text, to do what no agent can. Such questions come to Front Desk. The person answers on a phone, and the agent goes on.

`prototype.html` shows all this on invented data. A word like `#question` is an address in it: `prototype.html#question/phone/dark` opens one state on one device, in one look.

**(not built yet)** marks what is still to come, a whole point or row when it stands first. In the tables bold words are buttons.

In the examples Hanna Wilk runs the page, on Attic. Her agents work there, on Studio and others.

**Left for later:**

- Several people on one page, each with their own projects.
- Whether a computer is healthy, which Loading Dock knows.
- A small program on the computer shows how many questions wait.
- The words of the page in another language.
- Whether an agent has begun to read.
- A computer that joins when its agent is told the address of the page.

## 1. What a person does every day

- **See what waits.** The page opens on the talk with the coordinator, an agent who looks after all projects. Above it one card says how many questions wait, and shows the first. `#home` `#home-loading` `#home-empty` `#home-first` `#home-full` Without a coordinator "Your answers" stands there, newest on top. After each answer it is back at the top, with **Take back** in sight. `#home-answers` `#home-answers-undo` `#home-answers-first` `#home-answers-none`
- **Answer with one touch.** A question takes the whole screen of a phone. It has two to four answers, each with what it leads to. The advised one is gold and says why. `#question`
- **Answer in words.** "A, but show the last day as a date too" goes out as A with those words. Only a comma, colon or bracket after the letter makes it a choice: "a.m. is better" is words. `#question-words`
- **Take it back** for ten seconds. Until then no agent sees it.
- **See where the answer is:** in the thread of the project, or why it is not there yet (part 4).
- **Change it later,** or leave it as it was. The old answer stays, struck through. `#answer-change` `#answer-changed`
- **Put it off:** an hour, this evening, tomorrow morning. On a phone also until they sit at a computer with their key. A trace with "Bring it back" stays in the talk. `#question-later` `#put-off`
- **Read a long question.** It says how many screens are left. The answers wait in a drawer below. `#question-long` `#question-long-answers`
- **Agree to a text** letter for letter, with a face or a finger. A tap on a paragraph writes about that paragraph. `#consent` `#consent-remark`
- **Do the steps** that no agent can. `#steps`
- **Find an old answer** under Your answers, by any word in it. `#answers` `#answers-none`
- **Write to the coordinator,** with files. The words say when they arrived, or after a minute what they wait for: "Studio has been silent since 9:15. It goes in once Studio is awake." `#talk-arrived` `#talk-computer-silent` `#talk-no-thread` What they type to the coordinator in T3 stands in the talk too, with keys and passwords blacked out. What the coordinator writes stands with its headings, lists, tables and code, as in a question, and what the person wrote exactly as typed. `#talk-marks`
- **Be called** when something waits, unless the page is before their eyes. From 23:00 to 7:00, by the clock of the device, only for what cannot wait. `#calls-notice` `#calls-off` `#calls-blocked` `#calls-iphone` `#calls-none` The number on the icon says how many wait. The page sets it when it opens, when it comes back and after each answer, and takes away the notifications of what is over. While the page is closed only the next call changes it. A notification the device cannot read says "Something waits. Open the page." `#calls-cannot-read`

Everywhere:

- An open question changes only after "Show the new one". `#question-changed`
- For half a second after a question appears no touch counts, and a quick second touch is never an answer.
- What somebody began to write is never lost. When its question closes, the words can go to the coordinator, or be copied. `#question-withdrawn`
- A device that is in may read. After two hours the page asks who is there before the next answer or words to the coordinator. `#question-confirm`
- What an agent writes is only text, never a button of the page.
- Questions, answers and files stay in the language they were written in. `#question-other-language`

**On a computer** arrows move between questions and Escape goes back. A to D marks an answer, and "Enter sends it" stands beside it. Any further character carries the whole text into the field. A consent is under no key. `#question-key`

The rest is under **More**: Your answers, Messages, Computers, Your keys, Notifications. `#more`

## 2. The look

| Role | Dark | Light |
|---|---|---|
| page, card, raised | `#0B0B0D` `#16151A` `#1B1A1F` | `#FAF6EC` `#FFFDF8` `#F2EADA` |
| line, strong line | `#211F1A` `#332F26` | `#E9E0CD` `#D8CDB6` |
| text, quiet text | `#E7DECB` `#8C8678` | `#2A1F10` `#6B604F` |
| the gold button | `#F8D794` | `#F2CB79` with the edge `#A67C25` |
| arrived, waits, broken | `#45D483` `#E6A15C` `#E5675C` | `#1C7443` `#8F520C` `#B0342A` |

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

**The icon** is the page's desk bell, gold on black with an amber button: `icon.svg`. It stands on the Home Screen and on the tab of a browser.

**Phone.** Everything a person presses is at least 44 points high, and the answers stand near the thumb. **Computer.** The talk and the rooms under More stand on the left, the question on the right, with the answers beside the text when they do not fit under it. **Tablet and a turned screen.** The question stands above, the talk below.

**A line above the talk** says what must not be missed, and stays until opened.

## 3. All that waits

"1 of 6" above a question opens the list. `#list` The card, the list and the tab's title give the same number. What was put off stands at the end with its hour, not counted.

Work that has stopped comes first, then the heavier, then the older.

## 4. A question

It comes from an agent in a thread, most often a project's lead. One that hangs in the repository of a product, from Whycheck, comes the same way and looks the same (part 10).

| Kind | What a person can press |
|---|---|
| a decision | one of its answers |
| a text to agree to | Sign with your face and send; Do not send it |
| steps | a tick on each, then Done `#steps-ticked` |

Every kind takes words and files, and "Not now". Words beside steps go out without "Done". `#steps-trouble`

### What stands where

| Place | What the agent gives |
|---|---|
| the line above | which project, and since when. Before it the area. "Asked before as 121" when the question had another number before `#question-asked-before` |
| amber | what waits for the answer: "The returns form waits for this." |
| "Needed by 16:00" | the hour. Later: "This was needed by 10:30." `#question-deadline` |
| red triangle | "This cannot be undone.", and why |
| an answer | the choice, what it leads to, pairs to compare. Under the gold one, why it is advised. |
| under the text | "After that" at a consent and at steps, "Meanwhile", "Without an answer" |
| "Addresses to look at" | opened outside the page |
| "Technical details" | folded |

**Long texts** have headings, lists, tables and code. In a question a part under a heading opens at a touch; in a text to agree to everything is open. A link shows its address. A table wider than the screen stands as one block for each row. `#question-parts` `#consent-long`

### Pictures and files

- A touch enlarges a picture. `#question-files` `#file-picture`
- A page to click opens inside Front Desk, shut off from everything else. `#file-page`
- Any other file has its name, size, what the agent says about it, and "Look" or "Fetch". A big one shows how much has come. `#file-pieces`
- When 500 MB of files wait to be handed over, the page says when there is room for more. `#no-room`

### Own words

Words go into the thread of the project as they are. The agent does what they say, or it comes back:

| What the agent does | What stands under the answer |
|---|---|
| it answers beside the question | its words, and **Open the question**. The question waits again, and calls nobody `#words-answered` `#question-answered-back` Words with several lines, a list, a table or code stand below, as in a question. `#words-answered-marks` |
| it writes the question anew | The question was rewritten after your words. **Open it** The device calls again `#words-anew` |

### Where an answer is

| What happened | What stands under the answer |
|---|---|
| ten seconds | Goes out in 7 s **Take back** `#answer-undo` |
| it stands in the thread | In the thread of Returns portal since 10:42 **Change** `#answer-arrived` |
| the computer of that thread is silent | Studio has been silent since 9:15. The answer goes in once Studio is awake. **Take back** `#answer-computer-silent` |
| (not built yet) that computer cannot look into its threads | Studio cannot look into its threads since 9:40. Somebody has to see why, and then the answer goes in. **Tell the coordinator** **Take back** `#answer-computer-blind` |
| the thread that asked is closed, and no other can take it | The thread that asked is closed, and Returns portal has no other for it. **Tell the coordinator** **Take back** `#answer-no-thread` |
| (not built yet) the thread asks something in its own window | The thread waits for an answer in its own window, on Studio. Yours goes in after that. **Take back** `#answer-own-window` |

The last four begin with "Nobody has read your answer yet." The green tick stands only from the thread on. No computer reports when an agent reads, so the page never says it. An answer that has reached nobody for an hour stands in a line above the talk too. `#answer-nobody-home`

### When a question closes by itself

- **The project no longer asks.** The page gives its reason: "You settled it in the talk: 30 days." `#question-withdrawn`
- **It was answered before.** The coordinator closes it with that answer: "You answered this on 12 December: “30 days, also for sale items.”" **Answer anyway** `#question-closed`
- **It was answered on another device.** That answer stands in place of the buttons. `#answered-elsewhere`

An answer that comes too late does not count, and a line above the talk says so. `#answer-old-wording` `#answer-not-needed`

**An answer whose key ended** before it went out does not go out. The question waits again and shows it, with its key and the hour. **Take the words over** puts them into the field. A consent is signed anew. `#answer-key-ended` `#question-key-ended` `#consent-key-ended`

## 5. What cannot be undone, and texts to agree to

An answer marked so by the agent, and every consent, have rules of their own. `#irreversible`

- **Only a touched answer counts,** and each asks for a face or a finger. `#irreversible-finger`
- **Words choose nothing,** not even "A, but later": "Words alone decide nothing here. The agent reads them, and asks you again." `#irreversible-only-words`
- **Words beside a touched answer hold it up:** "Nothing is done until the agent has read them, and it may ask you again." `#irreversible-words` `#irreversible-unread`
- **Until it has begun, the person can answer again or stop it.** "Change" asks for the face or the finger, taking back does not. Both answers stand with their hours. `#irreversible-changed` `#consent-change`
- **The agent asks the desk just before it begins,** and may begin once.
- **Taken back too late:** if the agent never heard the yes, it gets none any more.

| State | An answer that cannot be undone | A consent |
|---|---|---|
| given | Returns portal has your answer. Nothing has been done yet. **Change** **Take the answer back** `#irreversible-given` | Carrier rates has your consent. Nothing has gone out yet. **Change** **Take the consent back** `#consent-given` |
| taken back | Nothing was done. Returns portal hears that you took it back. `#irreversible-taken-back` | Nothing went out. Carrier rates hears that you took it back. `#consent-taken-back` |
| begun | Begun at 10:33. No word since. `#irreversible-going` | the same `#consent-going` When another area took it: Halden began at 10:33. No word since. `#area-took-consent` |
| done | Returns portal says it was done at 10:36. `#irreversible-done` | Carrier rates says it went out at 10:36. **See what you signed** `#consent-went` |
| taken back too late | with the hour it was done `#irreversible-too-late` | with the hour it went out `#consent-too-late` |
| the agent does not know | Nobody knows whether it was done. `#irreversible-unknown` | Nobody knows whether it went out. `#consent-unknown` |

### A text and its files

Files: **Goes out with the text** in amber, **Only for you to look at** in grey. `#consent-files`

Above the button: "Your consent covers the recipients, the way, the text, Volumes 2026.xlsx and Depots.pdf, exactly as they are." `#consent-signing`

**Unseen characters, and those that turn the writing around,** stand as amber marks, and the page counts them. `#consent-unseen`

**Reading comes before signing.** Until the end of the text and of its files has been on the screen, the gold button is "Read on", one screen further. The signing button stands quiet, and works. A short text has it gold at once. `#consent-short`

**"Do not send it"** refuses the text, also with a face or a finger, and the project drops it. `#consent-refusing` `#consent-refused`

While somebody writes a remark, the signing button is gone. When the text comes back, the page marks every difference, also in the recipients, the way and the files. `#consent-remark` `#consent-again`

## 6. How the page knows you

**Only a key lets a person in.** The address of a phone in a network never counts. A key is made once on a device, and a face, a finger or the lock of the device opens it.

| Who comes | Who vouches | How |
|---|---|---|
| the first device, a phone or a laptop | the computer where Front Desk was set up | it shows 8 digits, typed on the device |
| a device that already has the key, from the same account | the key | a face or a finger |
| another device | the person's first device | it opens the address and shows 20 digits, typed on the first |
| a second key on one device | the present key | a face or a finger |

### The first opening on a device

1. **An iPhone or iPad** calls only from the Home Screen, so the page first shows the way there. "Go on in the browser" does without. `#first-open`
2. **One button:** "Open with my key". Below it "Add this device", for one without. `#first-open-key`
3. **The page is open.** Under the card stands: "This device does not call you yet." **Turn on notifications** **Not now** `#first-open-in`

When a browser cannot make a key, the page offers another browser or a device lock. `#first-open-no-key` When the browser refuses keys for the name in the address, as it does for a name that whole networks share, the page says that Front Desk needs an address under a name of its own. `#first-open-no-site` A name of one word is refused before that, when the desk starts.

### Setting it up

Two files say who asks whom, and `front-desk setup` writes both. On each computer where agents work, that of the desk too:

```
$ front-desk setup --desk https://ask.hannawilk.example --name Laptop
Made a key in ~/.config/front-desk/key, for this account alone.
~/.config/front-desk/computer.json says now: this computer is "Laptop" in the area "Home", and its questions go to https://ask.hannawilk.example, the desk "ask".
Every key of a person belongs to the name hannawilk.example, so that one has to stay for good.

Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> --computer "Laptop=BMicdnEYt...@Home"
On that of the desk itself leave its own out.
```

Then on the computer of the desk, with what the others printed:

```
$ front-desk setup ~/desk --person "Hanna Wilk" --computer "Laptop=BMicdnEYt...@Home"
~/desk/desk.json says now: the desk "ask" at https://ask.hannawilk.example listens on port 4600 of this computer and takes questions from Attic, Laptop. Hanna Wilk runs the page.
```

It goes on with what is left to do, in order: the web server with its certificate, the start, the first key, the other computers, and the copy (part 12). What somebody typed wrong is named, and then nothing is written. So is a computer of another area than that of the desk: a new desk has one area, and what is kept apart never comes into it without a word. **A file that is there is never changed:** it ends with 1, and the same line typed again says the same as before. More areas, a coordinator and leads are written into the files by hand.

**For a computer alone** nobody needs a name in a network or a certificate. The page stands at `http://localhost` and a port, on a computer that one person uses, and no phone and no other computer reaches it:

```
$ front-desk setup --desk http://localhost:4710 --name Laptop
~/.config/front-desk/computer.json says now: this computer is "Laptop" in the area "Home", and its questions go to http://localhost:4710, the desk "Laptop", which serves this computer alone.
That is for a computer that one person uses: whoever else has an account on it could show another page there while the desk is off.

Next, on this computer:
  front-desk setup <folder> --person <name>
```

Such a desk takes one computer, the port in its address and no other page, and does not start with anything else. It calls the browser of that computer, but Safari may refuse the call, for a desk there has no address to give as its contact. In Safari the switch under More says so, and names another browser as the way out. Whoever moves to a server later makes a new first key: a key belongs to its name.

### The very first device

Whoever sets Front Desk up types there:

```
$ front-desk first-key
ask.hannawilk.example  4821 9035  10:57
```

Hanna types the digits on her phone. When they are right, she touches **Make my key**. `#first-phone` `#first-phone-right` They work once, for 15 minutes, and five wrong tries end them. `#first-phone-wrong` `#first-phone-ended` **I have a key already** is for anybody else with a key. `#first-phone-own-key`

When somebody else was faster, the computer says:

```
$ front-desk first-key
Somebody has run this page since 10:44, with 1 key. Nothing was changed.
To take away all keys and begin again: front-desk first-key --again

$ front-desk first-key --again
The key made at 10:44 is taken away. It had answered nothing.
ask.hannawilk.example  7310 2284  11:02

On each computer that acts by their answers that key counts until it is ended there, with their own words:
front-desk distrust 4471 0926 3380 5512 7043 --quotes "..."
```

Every device that lost its key says when. One types the new digits and lets the others in. `#keys-taken-away`

### Another device

**The 20 digits are typed, never confirmed.** The side that lets in does not show them. After five wrong tries that device cannot let the new key in; another still can. `#keys-compare` `#keys-compare-wrong` `#keys-compare-ended` "Not my device" takes it off this screen alone.

Adding begins on a device that is already in. No other request appears, and the new device says where to begin. `#keys-add` `#keys-add-new` `#first-open-early` The other devices hear of every new key: "If it was not you, remove it." `#key-added`

### The computers check for themselves

**Each computer where agents work keeps its own list of keys.** A new key counts there when a key in that list has signed it, as the person lets the device in. The 20 digits of the first key are typed once on each computer. Until then every answer waits there: "Studio does not know this key yet." `#answer-new-key` `#consent-new-key` Your keys shows the digits and which computer lacks them. `#key-not-known`

### Your keys

Every device that opens the page, its last use, and who keeps its key. `#keys` `#keys-full` **Removing** asks once. Answers a project already has still count. `#keys-remove`

- **One key can be on many devices.** The page says before: "This key is on every device with your Apple account."
- **The page says "removed" when every computer that it hears from has confirmed it,** and names them. Until then: "Studio has not confirmed it yet. There the key still works." `#key-ended` After ten minutes, in amber: "Somebody has to look there. Tell the coordinator." `#key-end-late`
- **The keys that it let in:** "It let in Tablet on 12 December, and that key stays. If it was not you, remove it." Afterwards that key says it too. `#keys-let-in`
- **The last key has no Remove.** A key that waits for its digits is no second one. `#keys-last`

**A lost key.** With no key left, `front-desk first-key --again` helps. A second key helps when another keeper has it, such as a password app. The page offers it once, after the first answer, `#second-key` and in Your keys as long as one keeper has them all. `#keys-one`

### What stops a stranger

With the address they read "This page opens with a key", and nothing else. With an unlocked phone and the page open they can read, and for two hours at most answer ordinary questions and write to the coordinator. Part 5 and keys still ask for the face or the finger.

## 7. Several areas on one list

Halden is an area: work kept apart, on computers of its own.

**Each of its questions says whose it is.** "Halden" stands in a small frame before the project, and in the talk before the question. Hanna's own has none. `#area-open` `#area-answered` A notification says nothing more: "Halden. A question waits for you." `#area-notice`

**The coordinator belongs to Hanna's own projects** and hears nothing of Halden. When her words to it name Halden, the page says so, and they go out only with **Send to the coordinator**. `#area-words` Where others have "Tell the coordinator", a question or an alarm of Halden has **Copy for an agent**. `#area-no-thread` `#area-fault`

**The computers of one area learn nothing of the other.** A computer asks, reads, finds and gets letters for its own area alone, which the settings of the desk name. Any other number is "not here", and each area has its own numbers. Only a consent reaches across (part 10). The one computer that keeps the copies of the desk can read every area (part 12).

**This page opens the questions of every area.** Somebody who changed it for minutes could have read them, and the comparison finds that only afterwards.

## 8. Computers

One card for each computer, or for two that share a processor: working, free, silent or paused, and what runs there. `#computers` `#computers-first` It comes from Engine Room, the queue for heavy work.

With one of the two at work it says "Working", and a silent one is named. `#computers-one-works` When a pause also stops a computer of another area, the card says so first. `#computers-other-area`

- **Pause** one computer, or both on one card. Running work finishes, and nothing new starts until "Resume". A paused computer that falls silent leaves the page until it answers. `#computers-paused`
- **Rent on or off,** where computers can be rented. The card gives today's and this month's cost, both limits, how long the money lasts, and what runs there. `#computers-rent-off`
- **See what waits** for a computer, why, and since when. Work without a name: "And 1 more, without a name here". `#computers-full` This part always stands in its place: when nothing waits it says "Nothing waits.", as high as with one job. `#computers-first` While Engine Room is silent it says "Nothing waited then." Whoever has scrolled down keeps before them what they read, whatever comes or goes above.

Who may only look sees no button. Without Engine Room, More has no row "Computers". `#computers-none`

| What Engine Room says | What the person reads |
|---|---|
| a program holds it, and says why | No new work until 11:15. “a recording is being transcribed” `#computers-held` |
| why a job waits | Since 9:41. It needs a Mac, and none is free. It waits for free memory on Studio. `#computers-memory` |
| `nobody-takes-work` | No computer can run it now. Studio: paused. Attic: paused. Porch: silent. And 1 more. `#computers-nobody` |
| which cores are missing | No computer has room for it now. Studio has 2 free cores, and the job needs 4. It names the one where the least is missing |
| a limit | Taking less work than usual: low on memory. |
| `only_own_jobs` | Taking only its own work: its disk is getting full. |
| only one of two is out | Attic is paused. What is running there will finish. The card stands as the other one does, and its button still pauses both |
| each of the two is out by a pause of its own | Paused. What is running will finish. Nothing new starts. **Resume** |
| why nothing is rented | A Mac cannot be rented. No more are rented today: the money for one day is used up. `#computers-rent-stopped` This month’s money for renting is used up. A higher limit is a question that will come here. `#computers-money` |
| nothing about the pause | Cannot tell whether it worked. `#computers-act-unknown` After a minute the request has ended. **Try again** `#computers-act-lapsed` |
| the pause is done, and the computers look the same | Engine Room says that it is done, though what stands above does not show it. |
| "Resume" is done, and something still holds them | Engine Room answered, and something still holds it. Nothing new starts here for now. |
| "Resume" while a program holds it too | Not resumed: a program still holds it, and “Resume” would end that too. The person's pause stays, and nothing is sent |
| a refusal | Engine Room refused it, with the reason |
| nothing at all | the last work with its hour, nothing to pause `#computers-silent` |
| nothing for a minute, as when a phone wakes | Asking the computers… Below stands how they were at 10:42. Nothing to pause until they answer |
| no more connection | Engine Room has ended the connection. **All right** `#computers-ended` |
| a form the page does not know | A newer version: the page needs an update. `#computers-newer` |

**When no computer can run a job,** up to three causes stand below it, first those that can pass. One without words is "another reason".

**Something unusual** stands above the cards. Three things pass by themselves: a silent computer without a card, a job that could run elsewhere, renting money that ends soon. `#computers-passing` Two need a person and have **Copy for an agent**: nothing can be rented, or the page has no words for it. `#computers-unusual` Front Desk calls nobody about it.

## 9. Something is broken

An agent or a program that finds something broken sends an alarm: who says it, since when, and what happened. **It is no question,** and no number counts it.

1. **The device calls** with its first line. At night only when it cannot wait, else at 7:00. `#fault-call`
2. **A red line** stands above the talk, until opened. Several at once are one line and one notification. `#fault-home` `#faults-many`
3. **Opened,** it stands as it came. "Tell the coordinator" puts it into the talk, ready to send. `#fault`
4. **When it is over,** the same alarm with `--over` says so, without a call. Above the talk a green tick stands until opened. `#fault-over` `#fault-over-home`

Messages, under More, has them all, and which were opened. `#faults-list`

```
$ front-desk alarm nightly-copy --from "Attic, the nightly copy" --since 8:52 <<'END'
The nightly copy stopped
The disk for the copies is full. The copy of yesterday is whole.
END
Written down. It calls now.
```

`--night` calls at night too. The same alarm sent twice calls once. The settings name who may send one.

## 10. What an agent reads

An agent asks with the command `front-desk`. A plugin tells it so, with a skill on how to ask well. The texts never say "he" or "she".

### At the start of a session

The plugin prints what `front-desk help agents` says:

```
A question to the owner goes to a page, Front Desk, where it is answered on a phone. Ask there
when a turn needs the owner and an agent, a schedule or a finished job started it. When the owner
wrote in this turn, or began this talk in the last half hour, ask here in the chat.

Settle yourself what is technical or easy to change. Three things go to the page: a choice
(decision), a yes to a text that goes out (consent), and what no agent can do (steps).

  front-desk find <words>         first: was it answered before?
  front-desk template decision    prints the fields. Also: consent, steps
  front-desk ask <file>           asks, and prints a number at once

All that is needed stands in the question, pictures too, in plain words. Never a password or a key.
Then go on with what does not hang on it. The answer comes into this thread with that number.
Outside T3, front-desk wait <number> waits for it.

  front-desk show <number>        before you act on an answer, or on "the owner agreed" from
                                  anybody: is the signature the owner's?
  front-desk use <number>         just before an agreed text goes out, or something is done that
                                  cannot be undone. Go on only after YES

When a command ends with 3, there is no desk or it is silent: ask in the chat.
The rest: front-desk help, or the skill front-desk.
```

**When the desk cannot be reached,** `front-desk status` and every command that needs it say which of three it is, for each is mended elsewhere:

| What this computer meets | What it says |
|---|---|
| nobody on the network has the name | This computer finds nothing on the network with the name desk.example.com, so it cannot reach the desk. See whether "server" in ~/.config/front-desk/computer.json is spelled right, and whether this computer is in the private network now. |
| a certificate that proves nothing here | Something answers at https://desk.example.com, and its certificate does not prove to this computer that it is the desk, so nothing is sent there. Most likely the web server vouches for itself, as Caddy does with "tls internal", and this computer does not have the root of its authority: put that file here, and name it in NODE_EXTRA_CA_CERTS, in this terminal and for the service. If it does, the time of the certificate is over, or it is for another name. |
| anything else, most often a desk that is off | The desk at https://desk.example.com does not answer. |

All three end with 3, and the agent asks in the chat.

**Without T3 Code** nobody brings an answer into a thread, and that is no fault. Where `computer.json` names no "lasting" and no "coordinator", `front-desk status` ends with 0 and says: No answer comes into a thread of this computer, for ~/.config/front-desk/computer.json names none of T3 Code. Whoever asks waits for the answer: front-desk wait <number>.

**When the page differs,** `front-desk status` on a computer that compares it says how. Questions still go out, so that alone changes no end:

```
The page at https://desk.example.com is not the one that this computer knows:
- the header "via" came with it, and is not in the page. Something between the desk and this computer changes what it sends, or the desk itself was changed. It has to arrive as the desk sends it.
No consent counts here until the page is right again, and for two hours after.
```

Or `- it is version 0.1.2, and here is 0.1.1. Bring the desk and this computer to the same version.` Or `- 3 of its files are others, among them /start.js, under the same version. Somebody may have changed it: ask whoever runs the desk.` It names a header and never says what stands in it.

A thread that another agent started hears instead: "Another agent started you. When you need a word of the owner, ask that agent in your answer to it." Where the desk is silent, it says so, and to ask in the chat. Without a desk it says nothing.

**At the end of a turn** that an agent, a schedule or a finished job began, a lead whose last words ask something reads once: "Your turn ends with what looks like a question to the owner, who is not in this chat now. Ask it with front-desk ask, and end with its number. If it was no question, say so in one sentence."

### The template

```
$ front-desk template decision
{ "kind": "decision",
  "text": "one sentence that ends with a question mark",
  "short": "the matter in at most 45 characters, for the notification",
  "context": "all that is needed to decide, in plain words and in the language of the owner.
              A part under a heading (## …) opens at a touch",
  "options": [
    { "choice": "in a few words", "leads": "what happens then", "recommended": "only at the one you advise: why" },
    { "choice": "two to four in all", "preview": [["Bill", "1 page"]] } ],
  "details": "for an expert: tools, limits, numbers, what you turned down and why",
  "weight": "0: nothing waits for the answer. 1 or 2: something waits. 3: work has stopped",
  "stands": "what waits, in one sentence. Leave it out at weight 0",
  "stands_short": "the same in at most 25 characters, for the notification",
  "meanwhile": "what you do until then. Start now what needs no yes",
  "without": "what happens without an answer" }

Only when it is so: "permanent" (why it cannot be undone), "by" (the hour), "links",
"files" ([{ "path", "says" }]: what you speak of must be here).
```

A consent has `agree` in place of `options`: the path of the text, `to` and `place`. A file with `"goes_out": true` goes out with it. Steps have `steps`, each with `text`, and `copy` or `open`, and need no `details`. Both have `does`: what happens after that.

### Asking

```
$ front-desk ask question.json
141. Go on with what does not wait for it. The answer comes into this thread.
```

What does not fit comes back at once, all of it:

```
Not asked. 4 things to mend:
"details" is missing.
"short" has 61 characters, and 45 fit.
"options": two are recommended. Advise one.
"context" holds a file name, label.css. Say it in plain words.
```

With `--check` it only tries. The program refuses a missing or unknown field, a text over its limit, a key or a password, and a character that cannot be seen or turns the writing around. **What depends on a language or a house** stands in `wording.json`, beside the computer's settings: patterns, each with what the agent hears, and the phrases that make the end of a turn a question. Without the file none is looked for. `leads`, `recommended`, `stands` and `without` hold 400 characters, a text to agree to 200,000.

A thread cannot ask the same question twice: "138. You have asked this already, and it still waits."

### After asking

| Command | What it does or says |
|---|---|
| `change 141 <file>` | changes the wording, until something is chosen; for the asker alone |
| `reply 141 "…"` | Your words stand beside question 141, which waits again. They call nobody. |
| `withdraw 141 --why "…"` | takes the question back; for the asker alone |
| `list` | the questions of this thread, each with its state; with `--all` those of every thread of the area |
| `show 141` | the question, its technical details, the exact words, and "The signature is that of Hanna Wilk, checked on this computer." Words from the talk are "never a consent." |
| `find <words>` | earlier answers, with number, day and mark |
| `files 141 <folder>` | puts the answer's files there |
| `status` | where questions go, whether the desk answers, and whether this computer can look into its threads |
| `say <file>`, `close 141 --cites 96` | for the coordinator: puts words into the talk; closes a question that was answered before |
| `release 141/2` | sends a letter again, after somebody saw that it is not in the thread |
| `answers --since 8:00 --json` | for another program, on a computer that the settings name: the answers of its area, each with its signature and with what this computer makes of it, and the keys that count here or did |

### Before what cannot be undone

```
$ front-desk use 144 --for "the mail to three carriers" \
    --text mail.txt --file "Volumes 2026.xlsx" --file Depots.pdf
YES. Hanna Wilk agreed at 10:21 to exactly this text and these 2 files,
by mail to Alder Parcel, Brook Express, Tern Post. Checked on this computer.
It answers question 144: A mail to three carriers
This counts once, and it was now, 10:33. Afterwards: front-desk done 144

$ front-desk done 144
Noted: it went out at 10:36.
```

A choice is named: `front-desk use 152 --pick A --for "…"`. A yes says which question it answers, in the words that were signed, so that nobody acts by the number of another one. When nobody can tell whether it worked: `front-desk done 144 --unknown`. Without YES nothing may begin:

```
NO. mail.txt is not the text that was agreed to. The first difference is in line 4.
NO. Hanna Wilk chose B, Always.
NO. It was used at 10:33 on Studio, for "the mail to three carriers".
NO. From 7:50 to 8:15 the page was not the real one. Nobody can tell what was signed then from
what was signed later, so this does not count, even if it was given on the right page. Ask anew
from 10:15 on, and say in it why it comes again: with the same words it stays in doubt.
NOT YET. Hanna Wilk wrote beside it: "but only for this week." If that changes nothing,
add --words-read. If it does, change the question.
NOT YET. From 9:36 this computer could not check the page. Wait for a second letter.
NOT YET. Since 10:38 the page is not the one this computer knows. Wait for a second letter.
NOT YET. Since 10:38 a file of the page stays away, so this computer cannot check all of it.
Wait for a second letter.
```

**A consent of another area** takes the same command, with `--place "…"` and `--to "…"` too, on a computer that the settings name. When anything does not fit: "not here". Words beside the pick are shown first, as at home. With a file beside them: "Terms.pdf is with it. Ask Halden's thread what it says." After a refusal: "NO. It was refused."

`done` comes from the computer that heard YES. The one that asked can only say `--unknown`.

### What comes into the thread

```
[front-desk 141/2] Act on it. Hanna Wilk answered question 141 at 10:41.
How long can a customer send things back?

Chosen: A, 30 days
Words: "but show the last day as a date too."

To check it: front-desk show 141
```

| What happened | The letter begins | and adds |
|---|---|---|
| a choice, or steps that are done | Act on it. | |
| words alone | Act on the words. | Nothing was chosen. If the words ask you something: front-desk reply 141. If the question needs other words: front-desk change 141. |
| "Do not send it" | Act on it. | The text is refused. Nothing goes out. |
| another answer than before | Act on this one. | It replaces the answer of 10:36. If you have begun, say what is done. |
| a consent, or a choice that cannot be undone | Look first. | Just before it goes out: front-desk use 144. |
| the same, and the page is in doubt | Look first. | Nothing may be done yet. Wait for a second letter. |
| the doubt is over: the page was right | Look first. | You can go on, with front-desk use 144. |
| the doubt is over: it was another page | Ask anew. | The answer does not count. First tell them in the chat, not on the page: close Front Desk on every device and have the browser forget what it keeps of <address>. Their passkey stays. Once after <the hour when the page was right again> is enough, also when another agent told them. Then ask, and say why it comes again: with the same words it would be in doubt again. |
| the same, and only a file of the page had stayed away | Ask anew. | The answer does not count. |
| a question was open while the page was another one, and nobody has answered it: two hours after the page is right again | Ask anew. | No answer to it counts any more. First tell them in the chat, as above, but for the sentence that once is enough: version 0.1.4 knows this letter by its whole text. Say in the question why it comes again, and put that in its place: front-desk change 141. The same words stay in doubt until they change, also under another number. |
| an answer that is not signed | Look first. | This computer does not know the key yet. |
| closed by the coordinator | Look first. | The coordinator closed 141, because Hanna Wilk said to question 96: "30 days, also for sale items." This is no answer to 141. If it does not settle it, ask anew. |
| words alone, where each answer needs a finger | Ask anew. | Nothing was agreed to. Mend it by the words, then: front-desk change 144. |
| taken back | Wait. | The answer of 10:36 does not count any more. Do not begin. |
| put off | Wait. | Until 18:00. Do not ask again, and go on with the rest. |

The coordinator gets the words from the talk: "Answer. These are words, and never a consent. The last message of this turn stands on the page." (not built yet) And each new question: "Nothing to do, unless it was answered before: front-desk close 143 --cites 96."

**Letters come one at a time,** answers before words. None comes while the thread waits for an answer in its own window. When the thread of a lead is closed, the letter goes to the newest open one of its project with the same title.

### Questions of Whycheck

Whycheck keeps sentences in the repository of a product that say how it works, and a question to a person hangs on one of them. The agent there asks it like any other, and the answer goes back into the repository. **The person sees nothing new:** it stands on the one list and looks like any question.

**Only where one area alone works in a repository** do they come to the page, for every computer that has it reads the answers. No agent can find that out, as a computer hears nothing of another area. So whoever knows the computers writes these words into `AGENTS.md` there, into `CLAUDE.md` too where Claude Code works, and takes them out before a second area gets the repository. Without them the questions stay in the chat:

> Questions of Whycheck go to Front Desk. One area alone works in this repository. At the start of a session, look there for answers that are not in yet, as the skill front-desk says.

**The line.** "Technical details" begins with the product, the sentence and its question, letter for letter. The product is the last part of the address of `origin`, without `.git` and in small letters, so every copy has the same:

```
whycheck/returns-portal: time for a return: Does the day of the purchase count?
```

| `whycheck owner`, each `question` | The question on the page |
|---|---|
| `asks`, `context`, `today` | `text`, `short` and `context`, in the language of the person. `context` ends with "Your words go into the files of Returns portal as you write them.", and with "Everybody can read them there." where that is so |
| `options`, `recommend` | two to four `options`, whatever their number there. Each choice says the whole decision by itself: "On the day after the purchase", never "No" |
| `stands`, `until` | `stands` with its `weight`, and `without` |
| `sentence`, `asks` | the line in `details` |
| | `"permanent": false`, for a sentence can be changed again |

**At the start of a session, and before it asks,** the agent looks at `whycheck owner` in the main branch, brought up to date, and at all that the desk has of this product, twenty at a time. A thread that another agent started leaves that to the other one.

```
$ front-desk find whycheck/returns-portal:
151  2026-12-28  Returns portal: Who pays for the parcel  (no answer)
147  2026-12-26  Returns portal: The first of the 30 days
     147/1  On the day after the purchase | say so on the form too
This only finds. Before you act on one: front-desk show <number> checks its signature.
```

`front-desk show` prints the line of each and what became of it. The rows go from top to bottom, and the first that fits holds:

| What the agent sees | What it does |
|---|---|
| an answer that settles it and is not in | puts it in |
| the coordinator closed it with an earlier answer, which `show` names | when that one settles it and this sentence does not quote it yet, puts it in here, under its own mark. Else the last row holds, and the question says why it is not enough |
| it waits, and the repository has another line by now, or none | the thread that asked changes it, or takes it back |
| it hangs in the repository, and none waits with its line | asks it. When an answer to the same line is in already, it says what is new |

At most three of a product wait at a time, first those that hold something up.

**An answer is in** when a sentence quotes a source with its mark, or a file in `.whycheck/cuts` has the mark in its name. There `147/1` reads `147 1`. This looks at both, and prints nothing when it is not in:

```
$ { cat .whycheck/graph/*.yaml; ls .whycheck/cuts 2>/dev/null; } | grep -w "147 1"
```

**To put it in,** `front-desk show 147` has to end with 0. The words come from files, for the shell changes a `$50` between double quotes:

```
$ whycheck add "Hanna Wilk" "time for a return, 147/1" --where "Front Desk, 147/1" \
    --answers "$(cat asked.txt)" < words.txt
kept as   sources/2026-12-28 Hanna Wilk, time for a return, 147 1.md
unread    On the day after the purchase say so on the form too
```

`asked.txt` holds the question as the person saw it. `words.txt` holds the choice and, on the next line, what they wrote, letter for letter. In the same commit the agent quotes it in the sentence that says it now, and changes that. `asks` goes out only when the answer settles that very question.

**The later word of the person holds.** `show` gives the hour of an answer, and its source only the day of writing. When the sentence already stands on a later word, the older answer goes into a cut that quotes the later one. When nobody can tell which is later, the agent asks.

**Words without a choice settle it when they say what shall hold:** "from the day after, please". A question or "looks fine" goes its usual way (part 4). The skill says so, for elsewhere such words agree to nothing.

**No answer gets lost.** It stays at the desk for good, and every session there looks for it, also when the thread that asked has ended or its computer is off. A letter whose mark is in asks for nothing.

**The signature stays at the desk,** and covers the question with its line. The repository keeps the name, the words and the mark, never the area or the address of the page. In another area `find` and `show` know nothing of it (part 7).

What waits for later:

- What an agent chose without a yes, and stories, the two other kinds of `whycheck owner`, stay in the chat.
- Two threads that look at the same moment both ask. So does one that finds words which settle nothing before the first has replied.
- When the thread that asked is gone for good, only the coordinator can close its question. Until then it is one of the three, and the page says that nobody has read the answer, even when it is in.
- An answer in a branch is put in once more from the main one.
- When an answer is taken back that is in, the thread that asked hangs the question there anew. Without that thread nobody notices.
- A file beside an answer stays at the desk, until 90 days after the end of the question.

## 11. When it does not work

The page says what it does not know, with the hour of what it knew last.

| What happened | What the person reads | What the page does by itself |
|---|---|---|
| the device has no network | You see the state of 10:38. You can read and write. | gives the buttons back `#no-network` `#no-network-question` |
| an answer or words wait for the network | It goes out when you open this page with a network. **Take back** | sends it then `#answer-no-network` |
| a part of the page did not arrive | The page did not load. **Try again** | tries three times first `#not-loaded` |
| Front Desk does not answer | No answer since 10:38. Its computer may be asleep. | asks again `#page-silent` |
| nobody knows whether an answer reached the thread | Cannot tell whether it arrived. Nothing can happen twice. | the computer looks in the thread, and sends it again only when it is not there `#answer-unknown` |
| the signature is wrong | Nothing was done with it. **Answer again** | `#answer-bad-signature` |
| the hour of the answer cannot be right | The hour on your answer cannot be right, so the answer was not taken. Nothing was done with it. **Answer again** | reckons from the hour of Front Desk again `#answer-wrong-hour` |
| another answer to the question bears a later hour, as when it was given and taken back on another device meanwhile | Another answer to this question bears a later hour, so this one was not taken. Nothing was done with it. **Answer again** | dates the next one after it `#answer-older` |
| the same, and that later hour is still to come, for Front Desk had a wrong clock | The clock of Front Desk was wrong, so you can answer again only from 10:52 on. **Answer again** | `#answer-older-ahead` |
| an answer was refused for a reason that is newer than this page, which stood open while Front Desk got a new version | Your answer does not count, and this page has no words for the reason. Front Desk may be newer than this page. Close the page, open it once more, and answer again. **Answer again** **Copy for an agent** | |
| the page asked wrongly | This page made a mistake and the answer did not go out. **Answer again** **Copy for an agent** | `#answer-page-fault` |
| the desk cannot read the talk | The talk cannot be read, and no alarm either. **Copy for an agent** | `#talk-cannot-read` |
| a computer cannot check the page | Not signed. From 9:36 Studio could not check whether this page was still the real one. | `#answer-not-checked` |
| the page differs from the one it knows | Since 10:38 this page differs from the one Studio knows. Most often that is a newer version. | calls at once, and says it until that is clear `#page-differs` `#page-differs-calls` |
| the key of this device was removed | when, and from which device. **Add this device** | forgets what it kept `#device-removed` |

**Without a network, or when Front Desk is silent,** a button that needs it rests, with the reason. `#no-network-keys` Taking back what cannot be undone says that it is not sent yet. `#back-no-network` An answer that had arrived shows also after "Take back". `#answer-back-late`

**A page that nobody can vouch for.** Every computer compares the page with the one it knows. One that differs is in doubt at once, one that could not be compared after an hour.

- **An ordinary answer works at once,** and stands as "Not signed", with the reason.
- **What cannot be undone, and a consent, wait:** "This waits, but not for a signature." They go on when that computer has checked the page, or when it was only a newer version. `#irreversible-not-checked` `#consent-not-checked`
- **If the page was another one,** no answer counts to a question that was open then, nor to one from the next two hours, also when it was given on the right page: nobody can tell the two apart. The agent hears that as soon as the two hours are over and asks anew, so that nobody signs in vain. `#irreversible-page-differed` The question says so before the answer. `#page-differs-question`

**What a computer does not take for theirs, and nobody looked at.** `front-desk doubts` says it, for a guard that asks every computer. It ends with 0 and one sentence when there is nothing:

```
Studio takes every answer that came here for theirs, and the page is the one that it knows.
```

Else it ends with 1 and says one thing on each line: what, since when, on which computer, and what to do. Never a word of a question or an answer, for whoever reads it may sit elsewhere:

```
On Studio, since 2026-12-27 17:38 UTC, answer 141/2 is not taken for theirs: the key that signed it does not count on this computer: it has ended, or nobody has let it in here. Ask them whether they gave it. Then: front-desk doubts --settled 141/2 --why "..."
On Studio, since 2026-12-27 16:20 UTC, no answer is taken for theirs that is signed on https://desk.example.com: this computer could not check the page. See that its service runs, that ~/.config/front-desk/computer.json names the "network", and that the page answers.
```

Once a page that differed is right again, it says for two hours what the person does before they sign there again, in the words of the letter:

```
On Studio, since 2026-12-27 07:50 UTC, no answer is taken for theirs that is signed on https://desk.example.com: the page was not the one that this computer knows until 2026-12-27 08:15 UTC, and for two hours after that nothing signed there counts. Find out who changed it. First tell them in the chat, not on the page: close Front Desk on every device and have the browser forget what it keeps of <address>. Their passkey stays. Once after 2026-12-27 08:15 UTC is enough, also when another agent told them. Then ask.
```

Where only a file stayed away and all else was right, nobody is sent to look for whoever changed it:

```
On Studio, since 2026-12-27 07:50 UTC, no answer is taken for theirs that is signed on https://desk.example.com: a file of the page stayed away until 2026-12-27 08:15 UTC, so this computer could not check all of it, and for two hours after that nothing signed there counts. All that came was right.
```

A good answer to the words before a change does not hold any more, and it never stands on this list. An answer leaves the list by itself when this computer finds it good later, and else when somebody says what it was: `front-desk doubts --settled 141/2 --why "They ended that key on Monday, and answered anew."` That answer counts as little as before. A page, a list of keys and a file that cannot be read leave it only when they are right again.

**Where letters stay lying,** `front-desk status` ends with 5 and `front-desk doubts` with 1, before the first one waits too: a file in which each letter is written down first cannot be read, or the disk is full.

```
Since 2026-12-27 17:38 UTC no answer comes into a thread of this computer: ~/.config/front-desk/brought.jsonl cannot be read, and what comes has to be written down there first. Whoever set this computer up has to look at it: take the damaged line out and leave the others, or give this account the right to read and write there. What was answered: front-desk show <number>
```

The same two say it when the service that brings the letters has ended. What it said last counts no more then, and whoever mends a file while it runs reads that it looks again every half minute:

```
No answer comes into a thread of this computer: the service of Front Desk that brings them does not run. Whoever set this computer up has to start it, and they come by themselves. What was answered: front-desk show <number>
```

**On the desk's computer** `front-desk status` ends with 5 as well when the copy of the desk is too old, when the last one failed, or when nobody can tell (part 12).

A key that was added to the settings after the first start stands there too, with its line, and changes no end.

The rest of `doubts` is no part of `front-desk status`: that one ends by whether questions and answers go through and the desk is safe, and a script that asks before it types would take an old doubt for a silent desk.

A page that differs cannot be trusted to say so, so an agent says it in its chat first (not built yet). A computer that slept meanwhile does not notice. With one computer nobody compares. One that did so before goes on, and Your keys says "Only Attic compares this page, and Attic also serves it." (not built yet)

## 12. The copy of the desk

All that the desk keeps lies in one folder on one disk. So another computer fetches a copy every day.

### Who keeps it

Both say yes in their own file, by hand. In `desk.json` on Attic, where the desk runs, stands `"copies": "Studio"`, and in `computer.json` on Studio `"copies": "/srv/copies/front-desk"`. The service on Studio fetches the copy, and no other computer gets it. The folder has to be there already, for a disk may not be plugged in. Only the account of Front Desk can open what Studio writes there.

### What a finder can do with it

In it are the questions, the signed answers, the talk, the people with the public halves of their keys, the files, and `desk.json`. No key that signs or calls is in it, and no address of a device. On a disk that knows no accounts, such as most sticks, everybody on Studio can read it.

**It is not locked: whoever finds it can read every question of every area, and can answer none.** So every area must be allowed on Studio, and the system there locks the disk. A lock would need a key that a person keeps for years, and nobody would notice its loss in time.

### How it is made

- **Once a day,** as soon after midnight as Studio is awake and the desk answers. After a failure it tries again every hour.
- **Whole, while the desk goes on working.** The desk first says of what the copy consists, up to the last whole line, with the sum of each piece. When a piece changed on the way, Studio begins again with a new list.
- **Tried every time.** Studio reads the copy back from its disk and holds every sum against it. It counts only when all four journals read whole, `desk.json` reads and fits their people and keys, and no line is missing against the one before, or the one from which the desk went on.
- **Fourteen stay,** with each file once, also what the desk throws away meanwhile. An older one goes only when a new one has held. When less than 5 GB would stay free, there is no new one.
- **When a line is missing that the last copy has, no copy holds any more,** and `status` on Studio says so. After somebody took a line out on purpose, they move the older copies to another place, and the next try begins anew.

### Who hears of it

**On the computer of the desk** `front-desk status` ends with 5 when the last good copy is older than 50 hours, when the last try failed, or when nobody can tell. It says from when the last good one is, where it should lie, and that questions go out all the same. When `desk.json` names Studio, it adds "front-desk status on Studio says why", and a copy that never came is a fault too.

Else it says from when the copy is, or that nobody has told it of any, which is no fault.

**On Studio** it says one of these, the second with 5. For a file that is damaged on Attic it gives its name, its sum and the question beside which it stands, for until that file is whole again no copy holds. When a file is missing on Attic, the copy counts without it, for otherwise none would ever hold again:

```
This computer keeps 14 copies of the desk "ask" in /srv/copies/front-desk. The last one is of 2026-12-28 00:03 UTC and was read back whole.
On a disk that knows no accounts, such as most sticks, everybody on this computer can read them.

No copy of the desk "ask" since 2026-12-28 00:03 UTC: /srv/copies/front-desk is not there. Is its disk plugged in?
```

**A file that is missing on Attic** is named under these lines, with its question and with the last copy that still has it whole. `status` ends with 5 until a new copy finds the file on Attic again:

```
The file "plan.png" of question 1001 is missing on the computer of the desk. The copy of 2026-12-27 00:02 UTC still has it, until 14 newer ones lie here: copy what begins with 5d1f… in /srv/copies/front-desk/files into the folder "files" of the desk.
The file "list.png" of question 90001 is missing on the computer of the desk. No copy here has it.
```

What the desk threw away by its own rule is not missing: 90 days after the end of a question, or because an answer was taken back. Neither is a file that is still on its way in. Of an answer that the desk refused as it came nobody can tell whether its files ever arrived, so those are not named.

**On the page** stands an alarm of the desk itself (part 9) once the copy is older than 50 hours, never at night. The next good copy ends it:

```
The copy of Front Desk is too old
The last good one is of 25 December, 2:00, on Studio. If the disk of Attic fails now, all that came
since is lost. An agent on Studio sees the reason with front-desk status.
```

When there never was a good copy, it says so, and since when the desk waits for one.

### The way back

Attic is dead. A new computer gets its address, the copies, and Front Desk in the version of Studio. One command does the rest:

```
$ front-desk go-back /srv/copies/front-desk ~/desk --name Attic
The copy of 2026-12-28 00:03 UTC is whole: 152 questions, 148 answers, 31 files. Nothing is written yet.
Here it is 2026-12-28 16:40 UTC. If not, set the clock first.
These keys opened the page then:
  4471  Hanna Wilk, Phone, last used 2026-12-27
  8385  Hanna Wilk, Laptop, last used 2026-12-20
  2206  Omar Lind, Phone, last used 2026-12-22
One that was removed since would open it again. Ask who still has which, and type the same with --keys 4471,2206, or --keys none. Any other ends.

$ front-desk go-back /srv/copies/front-desk ~/desk --name Attic --keys 4471,2206
~/desk is the desk "ask" as it was 2026-12-28 00:03 UTC, and this computer is "Attic". New questions begin at 2150.
2 answers had not reached their agent, and are taken back: 140, 149.
2 open questions would order an act, and are closed: 144, 147.
2 answers order an act and were not used: 146, 150. Nobody can use them now.
3 open questions came from the old Attic, and no thread gets their answers: 139, 142, 151. Whoever leads their area withdraws them, and asks anew what is needed.

Next:
1. The old Attic never starts the desk with its disk again: end its service, or empty that disk.
2. Start the desk: front-desk-service ~/desk
3. Let each key count on this computer: front-desk trust, with the 20 digits that the page shows.
4. On every other computer: front-desk distrust 8385 1174 6620 3391 5048 --quotes "..."
5. Turn on notifications on each device.
```

It makes new keys, writes `computer.json` out of the copied `desk.json`, and puts the new public key there. After `--keys none` the third step is "Let the first key of Hanna Wilk in: front-desk first-key --again". With several areas it says for each where new questions begin.

**In no copy** are the web server with its certificate, the start of the service, and Attic's own `lasting` and `wording.json`. With Caddy's `tls internal` every device and computer has to trust the new root first.

It takes the newest copy that is whole, says so when a newer one is not, and gives the folder its name last. Typed again after a cut, it goes on with the key and the `computer.json` that it wrote; a cut one ends with 5. It writes nothing and ends with 1 without `--keys`, and when the folder holds something, this computer belongs to another desk or has the key of another computer of this one, new questions would begin above 1,000,000,000, the copy is of a newer version or does not know the name, the clock stands before the copy, a desk still answers at that address, or nobody who runs the page could open it with the keys that stay.

### What came after the copy

**No answer that the copy held is an order any more, on any computer.** It may have been used, changed or taken back since, and nobody can tell.

- **`use` says NO** to every answer that the copy held, for good, and to every question of it that would order an act, whatever was answered since: "The desk went back to a copy, and nobody knows whether this was used or taken back. Look whether it was done already, then ask anew." When the copy knows for what it was used, it says that, as ever.
- **`show` and `wait` end with 1.** They print the question, the words and the signature as before, and add: "This is of the copy of 2026-12-28 00:03 UTC. A later answer may be lost. To act on it, ask anew." `close --cites` takes no such answer.
- **An open question whose answer would order an act is closed,** such as a consent, and its thread hears so. A yes that was not used counts as used, and the page says "Nobody knows whether it went out."
- **An answer whose letter had not arrived, or had come in doubt, is taken back.**
- **The desk takes no new answer to a question of the copy that would order an act,** such as a no that somebody turns into a yes. The page says: "Front Desk went back to a copy, and nobody knows whether this was already done. Nothing was done with your answer. Have it asked anew." `#consent-refused-went-back`
- **Any other open question waits on,** and an answer given now counts, also for `use`. `change` cannot make a consent of it.
- **The same words asked anew get a new number,** unless their question still waits.

**No number is given out twice,** not after a second return to the same copy either. Questions go on 1,000 higher, the letters to a question 100, and both by one more for each minute since the copy: after 141/1 comes 141/1099.

**Each computer tells its threads what they lost,** out of its own files, also days later. Without T3 Code `list` prints it.

```
[front-desk back] Look first. At 2026-12-28 16:40 UTC the desk went back to its copy of 2026-12-28 00:03 UTC. It has lost what this thread had since:
141/2, an answer
144/1, an answer, used here for "the mail"
153, a question
The answers still stand in this thread. Before you do what cannot be undone, look whether it was done already, then ask anew. front-desk list shows what waits: take back what you need no more.
```

**A computer that has heard of a return believes no desk that does not know it.** Most often the old computer runs again. Nothing is brought, nothing is a yes, no copy is made of it, and every command that needs an answer ends with 5, as `status` does: "The desk that answers now is older than the one that went back at 2026-12-28 16:40 UTC. Nothing it says counts here. Most likely the old computer runs again: end the desk there. Whoever wants that one after all goes back to a copy of it."

**The person reads above the talk,** until opened: "This page went back to 28 December, 0:03. What you answered, changed, wrote or removed after that is not here. See whether your last answers stand as you gave them." `#home-went-back` Beside each question of the copy that waits, in amber: "If you have answered this already, please answer again." `#question-went-back` At one that was closed: "Front Desk went back to a copy, and nobody knows whether this was already done. Have it asked anew." `#consent-went-back`

### From a program of your own to this one

A program that writes `copied.json` goes on as before until `desk.json` names "copies". To change over, let both run. End your own after two good copies on Studio, and after one `go-back` that worked, on a computer without a network. A version before this one does not start with "copies" in `desk.json`.

What waits for later:

- A copy with one computer alone. Its `status` still says that all lies in one folder.
- `--day`, for an older copy.
- Withdrawing what the dead computer had asked.
- Counts in `status` on Studio.
- A copy every hour.
- A lock, for a folder that a cloud keeps.
- A second computer that keeps copies.
- Handing back the signed answers that the desk has lost.
- Words to the coordinator whose number never comes twice.
