# Front Desk

Agents work on several projects. Sometimes one needs a person: to choose, to agree to a text, to do what no agent can. Such questions come to Front Desk. The person answers on a phone, and the agent goes on.

**It is for one person in a private network, and never for the open internet.** Whoever is in that network can open the page, read everything and answer. Nobody logs in, and nothing is signed (part 6).

A word like `#question` is the name of a state on invented data. The gallery draws it with the views that ship, on each device and in each look: `node test/gallery.mjs <folder> question`. What the device draws itself, and what stands before the page has loaded, is in no gallery, and tests alone hold it: `#calls-notice` `#calls-cannot-read` `#area-notice` `#fault-call` `#not-loaded`

**(not built yet)** marks what is still to come, a whole point or row when it stands first. In the tables bold words are buttons.

In the examples Hanna Wilk runs the page, on Attic. Her agents work there, on Studio and others.

**Left for later:**

- Several people, each with a login and projects of their own. That is another design, and nothing here prepares it.
- Whether a computer is healthy, which Loading Dock knows.
- The words of the page in another language.
- Whether an agent has begun to read.
- A computer that joins when its agent is told the address of the page.

## 1. What a person does every day

- **Talk with any agent that they see in T3** (part 15), and see what was sent in their name. On a page without T3, the rest of this list holds as it stands.
- **See what waits.** The page opens on the talk with the coordinator, an agent who looks after all projects. Above it one card says how many questions wait, and shows the first. `#home` `#home-loading` `#home-empty` `#home-first` `#home-full` Without a coordinator "Your answers" stands there, newest on top. After each answer it is back at the top, with **Take back** in sight. `#home-answers` `#home-answers-undo` `#home-answers-none`
- **Answer with one touch.** A question takes the whole screen of a phone. It has two to four answers, each with what it leads to. The advised one is gold and says why. `#question`
- **Answer in words.** "A, but show the last day as a date too" goes out as A with those words. Only a comma, colon or bracket after the letter makes it a choice: "a.m. is better" is words. `#question-words`
- **Take it back** for ten seconds. Until then no agent sees it.
- **See where the answer is:** in the thread of the project, or why it is not there yet (part 4).
- **Change it later,** or leave it as it was. The old answer stays, struck through. `#answer-change` `#answer-changed`
- **Put it off:** an hour, this evening, tomorrow morning. On a phone also until they sit at a computer. A trace with "Bring it back" stays in the talk. `#question-later` `#put-off`
- **Read a long question.** It says how many screens are left. The answers wait in a drawer below. `#question-long` `#question-long-answers`
- **Agree to a text** letter for letter, with one touch. A tap on a paragraph writes about that paragraph. `#consent` `#consent-remark`
- **Do the steps** that no agent can. `#steps`
- **Find an old answer** under Your answers, by any word in it. `#answers` `#answers-none`
- **Write to the coordinator,** with files. The words say when they arrived, or after a minute what they wait for: "Studio has been silent since 9:15. It goes in once Studio is awake." `#talk-arrived` `#talk-computer-silent` `#talk-no-thread` What they type to the coordinator in T3 stands in the talk too, with keys and passwords blacked out. What the coordinator writes stands with its headings, lists, tables and code, as in a question, and what the person wrote exactly as typed. `#talk-marks`
- **Be called** when something waits, unless the page is before their eyes. When a project answers beside your answer, the device calls once, and answers to one question within ten minutes of the first one call once. `#calls-notice` `#calls-off` `#calls-blocked` `#calls-iphone` `#calls-none` The number on the icon says how many wait. The page sets it when it opens, when it comes back and after each answer, and takes away the notifications of what is over. While the page is closed only the next call changes it: no system lets a call take a notification away without showing another. An iPhone may also ignore the page that takes one away (WebKit bug 258922), and then it stays until you touch or clear it. Whatever you touch, it opens the question. A notification the device cannot read says "Something waits. Open the page." `#calls-cannot-read`

Everywhere:

- An open question changes only after "Show the new one". `#question-changed`
- For half a second after a question appears no touch counts, and a quick second touch is never an answer.
- What somebody began to write is never lost. When its question closes, the words can go to the coordinator, or be copied. `#question-withdrawn`
- What an agent writes is only text, never a button of the page.
- Questions, answers and files stay in the language they were written in. `#question-other-language`

**On a computer** arrows move between questions and Escape goes back. A to D marks an answer, and "Enter sends it" stands beside it. Any further character carries the whole text into the field. A consent is under no key. `#question-key`

The rest is under **More**: Your answers, Messages, Computers, Notifications. `#more`

## 2. The look

| Role | Dark | Light |
|---|---|---|
| page, card, raised | `#0B0B0D` `#16151A` `#1B1A1F` | `#FAF6EC` `#FFFDF8` `#F2EADA` |
| line, strong line | `#211F1A` `#332F26` | `#E9E0CD` `#D8CDB6` |
| text, quiet text | `#E7DECB` `#8C8678` | `#2A1F10` `#6B604F` |
| the gold button | `#F8D794` | `#F2CB79` with the edge `#A67C25` |
| arrived, waits, broken | `#45D483` `#E6A15C` `#E5675C` | `#1C7443` `#8F520C` `#B0342A` |

Type is Inter. Short labels, commands and digits are JetBrains Mono. Every size, colour and distance stands in `src/page/page.css`.

**One gold button on a screen:** what most people will press.

**A sign is a shape first and a colour second.**

| Sign | Says |
|---|---|
| amber square | waits for you |
| two amber bars | work has stopped until you answer |
| ring with a number | seconds left to take it back |
| open grey circle | on its way, or waiting |
| dashed amber circle | nobody can tell |
| green tick | arrived, done, healthy |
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
| a text to agree to | Agree and send; Do not send it |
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
| it answers beside the question, and the person has to answer again | its words, and **Open the question**. The question waits again, and the device calls once `#words-answered` `#question-answered-back` Words with several lines, a list, a table or code stand below, as in a question. `#words-answered-marks` |
| it answers beside the question, and nothing is left to answer | its words. The question stays over and counts nowhere. The device calls once, and a touch on the call opens it as over, with the words under the answer and neither options nor a field: "Returns portal says it is settled. Nothing is left for you to answer." `#words-settled` `#question-over` |
| the person has nothing more to say | A question that waits again because of a reply has **Nothing more to say** beside "Not now". It is closed as it was answered before, and agrees to nothing that was not agreed to then. The agent hears in a short letter that its last answer stands. |
| "Nothing more to say" pressed late | When a later answer stands in its place, nothing changes and the question opens with that answer. When the agent has said more than the page showed, nothing changes and the question waits. |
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

- **The project no longer asks.** The page gives its reason: "You settled it in the talk: 30 days." `#question-withdrawn` When you had answered it in words, or the project had answered you, the reason stands in a line above the talk too, for a day or until you touch it.
- **It was answered before.** The coordinator closes it with that answer: "You answered this on 12 December: “30 days, also for sale items.”" **Answer anyway** `#question-closed`
- **It was answered on another device.** That answer stands in place of the buttons. `#answered-elsewhere`

**Opened after its end,** from an old notification or a link, however long ago it ended, a question stands with its text, and above it how it ended: withdrawn and when, with the project's reason; closed by the coordinator; or answered. A question of an area that you do not see opens nothing.

An answer that comes too late does not count, and a line above the talk says so. `#answer-old-wording` `#answer-not-needed`

## 5. What cannot be undone, and texts to agree to

An answer marked so by the agent, and every consent, have rules of their own. `#irreversible`

- **Only a touched answer counts.**
- **Words choose nothing,** not even "A, but later": "Words alone decide nothing here. The agent reads them, and asks you again." `#irreversible-only-words`
- **Words beside a touched answer hold it up:** "Nothing is done until the agent has read them, and it may ask you again." `#irreversible-words` `#irreversible-unread`
- **Until it has begun, the person can answer again or stop it.** Both answers stand with their hours. `#irreversible-changed` `#consent-change`
- **The agent asks the desk just before it begins,** and may begin once.
- **Taken back too late:** if the agent never heard the yes, it gets none any more.

| State | An answer that cannot be undone | A consent |
|---|---|---|
| given | Returns portal has your answer. Nothing has been done yet. **Change** **Take the answer back** `#irreversible-given` | Carrier rates has your consent. Nothing has gone out yet. **Change** **Take the consent back** `#consent-given` |
| taken back | Nothing was done. Returns portal hears that you took it back. `#irreversible-taken-back` | Nothing went out. Carrier rates hears that you took it back. `#consent-taken-back` |
| begun | Begun at 10:33. No word since. `#irreversible-going` | the same `#consent-going` When another area took it: Halden began at 10:33. No word since. `#area-took-consent` |
| done | Returns portal says it was done at 10:36. `#irreversible-done` | Carrier rates says it went out at 10:36. **See what you agreed to** `#consent-went` |
| taken back too late | with the hour it was done `#irreversible-too-late` | with the hour it went out `#consent-too-late` |
| the agent does not know | Nobody knows whether it was done. `#irreversible-unknown` | Nobody knows whether it went out. `#consent-unknown` |

### A text and its files

Files: **Goes out with the text** in amber, **Only for you to look at** in grey. `#consent-files`

Above the button: "Your consent covers the recipients, the way, the text, Volumes 2026.xlsx and Depots.pdf, exactly as they are."

**Unseen characters, and those that turn the writing around,** stand as amber marks, and the page counts them. `#consent-unseen`

**Reading comes before agreeing.** Until the end of the text and of its files has been on the screen, the gold button is "Read on", one screen further. "Agree and send" stands quiet, and works. A short text has it gold at once. `#consent-short`

**"Do not send it"** refuses the text, and the project drops it. `#consent-refused`

While somebody writes a remark, "Agree and send" is gone. When the text comes back, the page marks every difference, also in the recipients, the way and the files. `#consent-remark` `#consent-again`

## 6. Who can open the page

**Whoever is in the network of Front Desk.** The page opens at its address at once, with the questions of every area. What anybody answers there stands as the word of Hanna Wilk, who runs the page, and no computer checks it. That holds for programs too: an agent in this network could click yes in her place. So nobody may be in it who must not answer, but for the computers that the desk refuses (below).

**One person runs the page.** `desk.json` may still name others, from before. They open the same page as she does, and nothing is kept apart for them. Their names stay on what they answered, and a question that waited for one of them waits for her.

### The first opening on a device

1. **An iPhone or iPad** calls only from the Home Screen, so the page first shows the way there. "Go on in the browser" does without. `#first-open`
2. **The page is open.** Under the card stands: "This device does not call you yet." **Turn on notifications** **Not now** `#first-open-in`

### What the desk refuses

Hanna sees nothing of either.

**Another web page.** A page of the internet that is open in the same browser could send a yes to the desk. So a call counts only when its `Origin` is the desk's own address. The browser writes there under which name the page was opened, and no page can change it. A foreign name that somebody turns to the desk stays a foreign name. Only what stands at the same name and the same port, under another path, the browser takes for the desk's own page: so nothing else may be served there. No other page can show this one in a frame, and a page to click (part 4) can send nothing.

**A computer that must not see the page,** such as one on which a client's work is done. `desk.json` names it by its address in the network:

```json
"no_page_for": ["192.0.2.31", "2001:db8::31"]
```

There the browser finds nothing, as if no desk had ever been at that address. The agents there ask and get their answers as before, for the command has the key of its computer (part 7). One thing answers a refused computer too: `/health`, with the hour and nothing else.

- **How the desk knows the address.** It listens on its own computer alone, so only the web server beside it speaks to it. That one writes the address of the device at the end of `X-Forwarded-For`, and only this last one counts, never what the device wrote there itself. Caddy does so by itself. Another web server has to be told.
- **When a desk with several areas has no list, the page opens for nobody.** `[]` says that every computer may see it. With an entry that is no address the desk does not start, and names its line.
- **When the desk cannot tell from where a call comes, that call finds no page:** one without an address, or with that of the desk's own computer in itself, `127.0.0.1`, as from a second web server in between. Every other call goes on as before. This holds as soon as a computer stands in the list.
- **For a computer alone** there is no web server and no list. Only that computer reaches the page.

`front-desk status` on the computer of the desk then ends with 5, and the log of the service has the same, only that `status` says "several areas" where the log has their number. The second one goes away with the next call that has an address, and by itself ten minutes after the last call without one, for a single call of a program beside the web server is no fault of the web server:

```
The page opens for nobody: this desk has 2 areas, and ~/.oma/front-desk/data/desk/desk.json does not say which computers must not see it. Write "no_page_for" with their addresses in the network, or [] when all may. Then start the desk again.

The page did not open: the last call came without the address of its device, so nobody knows whether "no_page_for" names it. The web server in front of the desk has to write that address into X-Forwarded-For.
```

**When the list may have forgotten a computer.** The desk sees from where each computer calls for its agents. When one of another area than the page's own calls from an address that the list does not name, `front-desk status` on the computer of the desk says so. It still ends with 0, for somebody may want it so, and with `[]` it says nothing. The desk keeps these addresses nowhere, and no other computer hears of them:

```
The page opens on "Mill" (area "Halden") too: it calls from 192.0.2.40, and "no_page_for" does not name that address. Add it, unless Mill may see the page.
```

**Where the list does not help:**

- **A container or a virtual machine without an address of its own** comes under that of the computer on which it runs. What must not see the page needs its own address there, or a place from which nobody reaches the desk.
- **A computer often has several addresses,** one of each kind, or one in each network. Each has to stand in the list, and the network has to leave them as they are.
- **A program on the computer of the desk** can name any address. It could read the files there too.

**With part 15 whoever reaches the page can also give orders.** Without it they can answer what an agent asks. With it they can tell every agent on every computer that lets the page in what to do, and read what it answers. So can a program in this network, and an agent on a computer that the list does not name. The `Origin` stops other web pages and no program, for a program writes there what it likes. Three things keep this small, and none of them is a login:

- **`"no_page_for"` should name each computer on which only agents work,** also those of the person's own area. The agents there lose nothing.
- **Each computer says for itself whether the page may talk with its agents:** `"talks": true` in its `computer.json`. Without that word it gives no name of a thread and takes no words, whatever the desk says.
- **The page can only talk.** It starts no agent, stops none, closes or deletes no thread, chooses no model, and passes on no permission that an agent asks for in its own window.

### Setting it up

Two files say who asks whom, and `front-desk setup` writes both. On each computer where agents work, that of the desk too:

```
$ front-desk setup --desk https://ask.hannawilk.example --name Laptop
Made a key in ~/.oma/front-desk/data/computer/key, for this account alone.
~/.oma/front-desk/config/computer.json says now: this computer is "Laptop" in the area "Home", and its questions go to https://ask.hannawilk.example, the desk "ask".

Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> --computer "Laptop=BMicdnEYt...@Home"
On that of the desk itself leave its own out.
Changed: yes
```

Then on the computer of the desk, with what the others printed:

```
$ front-desk setup ~/.oma/front-desk/data/desk --person "Hanna Wilk" --computer "Laptop=BMicdnEYt...@Home"
~/.oma/front-desk/data/desk/desk.json says now: the desk "ask" at https://ask.hannawilk.example listens on port 4600 of this computer and takes questions from Attic, Laptop. Hanna Wilk runs the page.
Changed: yes
```

It goes on with what is left to do, in order: the web server with its certificate, the start, the page on each device, the other computers, and the copy (part 12). What somebody typed wrong is named, and then nothing is written. So is a computer without an area, for nobody guesses to which one it belongs. The folder may be any other, and the start of the desk names the same one (part 13).

**The same line typed again** changes nothing and ends with 0, also when somebody has added more to the file by hand:

```
$ front-desk setup --desk https://ask.hannawilk.example --name Laptop
~/.oma/front-desk/config/computer.json says that already, and nothing was changed.
For the computer of the desk: --computer "Laptop=BMicdnEYt...@Home"
Changed: no
```

On such a computer nothing is left for a person to do.

**A new computer comes in by its line**, with its key and its area. The computers that this line does not name stay:

```
$ front-desk setup ~/.oma/front-desk/data/desk --person "Hanna Wilk" --computer "Mill=BGf20sLqe...@Halden"
~/.oma/front-desk/data/desk/desk.json has "Mill" now, in the area "Halden". Nothing else in it was changed.
This desk has 2 areas now, "Home" and "Halden", and the computers of one learn nothing of the other. The questions of "Halden" begin at 100001.
The page opens for nobody until "no_page_for" stands there: the addresses of "Mill" in the network, or [] when it may see the page.
Start the desk again, for it reads this file only then.
Changed: yes
```

**A line that says something else than the file** changes nothing and ends with 1:

```
$ front-desk setup ~/.oma/front-desk/data/desk --person "Hanna Wilk" --computer "Laptop=BTq81xWz0...@Home"
~/.oma/front-desk/data/desk/desk.json says something else, and nothing was changed:
- "Laptop" has another key there.
With --exactly the file says what this line says: "Laptop" gets this key, and "Mill" goes, for the line does not name it.
Changed: no
```

- **`--exactly`** changes a key and the port, takes out each computer that the line does not name, but never that of the desk itself, and says each change on a line of its own. What somebody wrote by hand stays, and an area stays without computers too, for its questions are there.
- **It never changes** who runs the page or to which area a computer belongs, and it takes out no computer that stands elsewhere in the file, such as under `"copies"`. Then nothing is written, and it names the place for somebody to change by hand.
- **`--no-page-for <address>…`** writes `"no_page_for"` (part 6), and `--no-page-for nobody` writes `[]`. A word that is no address is refused by name, and nothing is written. Where the desk has a list already, the line adds the addresses that lack and takes none out; with `--exactly` the list is what the line says. Without the option the list stays as it is.
- **The last line of `setup` is always `Changed: yes` or `Changed: no`,** for a script. The codes are the same with either.
- **`computer.json` has no such word.** Whoever wants another desk there moves the file away and types the line. The key stays.
- **A second folder** for a desk that lies on this computer already is refused. It names the first one and says how to bring it here (part 13). Otherwise an empty desk would stand at the address of the one in use.

**For a computer alone** nobody needs a name in a network or a certificate. The page stands at `http://localhost` and a port, on a computer that one person uses, and no phone and no other computer reaches it:

```
$ front-desk setup --desk http://localhost:4710 --name Laptop
~/.oma/front-desk/config/computer.json says now: this computer is "Laptop" in the area "Home", and its questions go to http://localhost:4710, the desk "Laptop", which serves this computer alone.
That is for a computer that one person uses: whoever else has an account on it can open the page and answer.

Next, on this computer:
  front-desk setup <folder> --person <name>
Changed: yes
```

Such a desk takes one computer, the port in its address and no other page, and does not start with anything else. It calls the browser of that computer, but Safari may refuse the call, for a desk there has no address to give as its contact. In Safari the switch under More says so, and names another browser as the way out.

## 7. Several areas on one list

Halden is an area: work kept apart, on computers of its own.

**Each of its questions says whose it is.** "Halden" stands in a small frame before the project, and in the talk before the question. Hanna's own has none. `#area-open` `#area-answered` A notification says nothing more: "Halden. A question waits for you." `#area-notice`

**The coordinator belongs to Hanna's own projects** and hears nothing of Halden. When her words to it name Halden, the page says so, and they go out only with **Send to the coordinator**. `#area-words` Where others have "Tell the coordinator", a question or an alarm of Halden has **Copy for an agent**. `#area-no-thread` `#area-fault`

**The computers of one area learn nothing of the other.** A computer asks, reads, finds and gets letters for its own area alone, which the settings of the desk name. Any other number is "not here", and each area has its own numbers. Only a consent reaches across (part 10). The one computer that keeps the copies of the desk can read every area (part 12).

**An area begins with its first computer**, when somebody types it beside that computer's key (part 6). A misspelt one opens nothing: it is an area of its own, and `setup` prints it. When `computer.json` of that computer names another area, no answer counts there, and `front-desk status` says so, as today. Its row of numbers begins 100,000 above that of the last area.

The rest is written by hand, and until then:

| What is missing | What holds |
|---|---|
| `"coordinator"` of the area in `desk.json` | Where others have "Tell the coordinator", the page has **Copy for an agent**. No agent closes a question there with an earlier answer |
| `"lasting"` in `computer.json` of its computers | No thread counts as a lead, so each question names its project |
| `"no_page_for"` | The page opens for nobody (part 6) |
| `"confirms"`, `"answers"`, `"alarms"` | No consent crosses, no program fetches its answers, and no alarm comes from there |

**In two cases somebody has to write first**. `setup` writes nothing then, ends with 1 and shows the line that is missing:

- `desk.json` names `"copies"`, and the area is new: `"Studio" keeps the copies of this desk and would read "Halden" too. When it may, write { "name": "Halden", "first": 100001 } into "areas" and type the same again.`
- `desk.json` lists the areas of whoever runs the page, and this one is not among them: `Hanna Wilk would not see the questions of "Halden". Write it into "areas" of Hanna Wilk and type the same again.` Whoever has no list there sees all.

**No number is given out twice across areas**. When the next number of an area was given out in another one, because its row was written too low by hand, the desk takes no question there. It says so at its start, with the line in `desk.json`, and all else goes on.

**This wall holds between the computers, and not on the page.** The page opens the questions of every area, on each computer that `"no_page_for"` does not name.

## 8. Computers

The page begins with the answer: is all well, and if not, why. It comes from Engine Room, the queue for heavy work. In this order, on a phone in one column; on a computer the cards of 3 stand beside the rest, also when no question waits `#computers-without-questions`:

1. **The first line,** with its sign, how many jobs wait and since when the oldest of all of them waits: "13 jobs wait, the first since 10:01." An Engine Room that does not say that hour leaves the page with the hours of the jobs that have a name here, and the line says so.
   - All is well. `#computers-well` `#computers-nothing`
   - Work waits longer than usual, because jobs already have all the cores that they may have. `#computers-slow` "It passes by itself." stands there only while no group below needs somebody, and else nothing does, for the group says it. With the money for renting used up, which holds only work that no computer here could ever do, it may say "It needs you." `#computers-money-used-up`
   - Paused since 9:50, with how many jobs still run and when new work starts again. Who paused is said only of a program: whatever is typed, by an agent too, counts as a person's. When the hour at which the pause ends has passed and no newer answer is there, it says "It should have ended at 10:42." `#computers-all-paused` `#computers-all-paused-by-program`
   - Something has been broken since 10:19, and who sees to it: you, or its project. `#computers-broken` Where the page has no words for what is broken, it says "What Engine Room says of it stands below." `#computers-broken-otherwise` A pause beside it is said there too. `#computers-broken-paused`

   - No job begins, because Engine Room has a fault in itself: "No job begins since 10:40: Engine Room has a fault in itself.", with **Copy for an agent** beside it. Nothing else about what is broken stands beside it. While no job begins, what this part says of a pause of everything holds too for what comes: nothing of a computer that comes, of "names no reason" or of a next try stands under the switch of renting. "I am waiting for this" is not offered, no job is said to start about an hour, and a pause of everything beside it leaves out "Nothing new starts until you resume it." `#computers-no-job-begins` When the fault only keeps something out of the list, a note above the cards says "Engine Room has a fault in itself, and something may be missing here.", with **Copy for an agent**. With both faults at once the note says only "Something may be missing here too.", and the one **Copy for an agent**, beside "No job begins …", says both. `#computers-list-incomplete`

   "Probably done about 11:17" stands there only when Engine Room reckons it. While Engine Room is silent, the line speaks of then: "All was well at 10:14." `#computers-anew-silent`
2. **What waits,** in groups: how many jobs of which project, the first since when, and one reason. A person can change some of these, and whoever may steer reads that it says so. Why no rented computer takes work, in a group and in the row of a job: "Rented computers may not take this work.", "This work cannot run on a rented computer." or what else keeps it away, such as "It needs a graphics card, and no rented computer has one."; a reason of this kind without words is left out of the row. While everything is paused the groups do not repeat it. A reason of renting never names a computer of one's own, even where the page knows of one alone. A reason without words is "The reason is not known." What may not be seen is a count. A job that Engine Room has set aside says "Engine Room has a fault and cannot place this job. All others go on." in its row, in place of why it waits. Such jobs of a project are a group of their own with the same words, for several "… cannot place these jobs.", without "I am waiting for this", and nothing about them is a reason that a computer or renting could mend. While no job begins, or while everything is paused, "All others go on." is left out. `#computers-set-aside` "Show the 9 jobs one by one" opens each job, and "Hide the 9 jobs" folds them again. `#computers-each-job` `#computers-much`
3. **Computers here:** each processor, alone or with the computers that share it: "8 of 14 cores in use.", a bar, the jobs that run there, one line each, and its pause. In the bar jobs are full, other work is striped and free cores are empty, with the words and numbers below. "Jobs 5, at most 8" says why jobs wait while cores are free; where jobs may have none and one still runs, it is "Jobs 1" alone. When nobody knows how many are in use, it says "Cores in use: not known." and draws no bar. `#computers-cores-unknown` While the settings of a computer give jobs no cores there, its card says "No jobs run here until 6:00.", or "No jobs run here for now." when no end is set, and the bar tells only the cores in use and the free ones. Where it holds for some computers of a card, each is named: "No jobs run on Mill until 6:00." `#computers-no-jobs` One that is silent or asleep is one quiet line after the cards, never an alarm. `#computers-away`

   **The numbers stand still.** One measurement of Engine Room covers a few seconds and jumps. The desk keeps in memory what the answers of the last minute said of each group, and gives the page the middle one: of an even number of them the mean of the two middle ones, for all that is in use and for what jobs use, each by itself. The first answer counts at once. A number that is not known now, or a computer of the group that stops answering, forgets what came before. Where no job runs on a computer, named or not, jobs use no core at once. A group without a name is shown as the last answer says, for it cannot be told from another.
4. **Rented computers:** the switch, and under it why nothing comes, then "3 rented computers work now.", or "2 rented computers are here, 1 works now." when not all that are there work, "At most 2 computers.", the money, what all that are there cost an hour ("The rented ones cost $1.20 an hour." where Engine Room does not say how many are there), until when it lasts, and by whom and since when it was switched. `#computers-rented-on` `#computers-rented-off` While renting is broken the card says that nothing can be rented, and since when, in place of "Rents when nothing here is free". `#computers-unusual` Each number stands once: the limits of money are in the lines "Today $0.10 of $2.80." and "$2.80 of $5 used. It starts anew on 22 January.", and "a month" stands in the second one where no day is known. What Engine Room does not say is left out. `#computers-rent-limits` `#computers-rent-most` The first limit of all is still typed at a terminal, for Engine Room shows no renting before there is one.

   **Why nothing comes** stands directly under the switch while renting is on: "None comes: at most 0 computers may be here.", "None comes: no limit of money is set yet.", "None comes: the money for the month is used up.", or what Engine Room says of the money of the day, of the money set aside and of the starts of the day. That as many are here as may be at once is nothing wrong and says nothing there, for "At most 2 computers." says it; an Engine Room that says no number and says this while none is there means at most 0. Three more stand there only while none is there: "None comes: the waiting job may cost more than the limit leaves.", "None comes: nobody can say now what is already spent." and "None comes for now: the last starts failed, and the next try comes by itself." `#computers-rent-over-limit` `#computers-rent-unknown-money` `#computers-rent-pauses` A reason that the page has no words for counts as none. With none there and no reason, a waiting job that could go to a rented computer makes it "None came yet, and Engine Room names no reason." `#computers-rent-unnamed` A job that may not go there makes nothing of it, and neither does one without a name here. Only where no job waits at all it is "One comes when a job waits that may run there." During a pause of everything nothing speaks of a computer that comes, not the next try either. Where Engine Room names what would mend it, **Change** stands under the reason and opens the settings that it names, in its order, each with what it takes ("For one to come it takes at least $5.50."). No sum is filled in by itself, and the first field gets the keyboard. A reason that nothing mends has no button. `#computers-rent-none-wanted` `#computers-rent-no-limit` `#computers-rent-set-aside` `#computers-rent-starts` `#computers-rent-none-yet` `#computers-rent-mends`

**The settings.** Every setting that Engine Room lists is drawn and changed here, and one that Engine Room adds later needs no new version of the page. One mechanism draws them all. **Change**, on the card of rented computers, on a line of its own at the left (under the reason where a setting mends it, else under the last line of what holds), opens those of renting. A small **Settings** on the card of each computer opens those of that computer. A quiet **Areas** at the end of the page opens those of the areas. All three are for whoever may steer, and one form is open at a time. The settings need Engine Room 0.19.0, and what is said below of 0.20.0 needs that one. One before 0.18.0 has none: the card says what holds and offers no "Change". The page cannot tell which part of the installation is the old one, so it says "Engine Room is too old somewhere between this page and the queue, so nothing can be set from here. All of its parts need the same version." `#computers-rent-limits` `#computers-rent-older`

In a form, the settings for day to day stand first, in the order of the list, and the rest behind "More settings", which is "Fewer settings" at the end of what it opened; no heading stands twice; where none is for day to day, all stand first. Renting on and off is the switch, and whether a computer takes jobs is "Pause" and "Resume", so the form has neither. What Engine Room hides is a count, in the form of the kind that hides something: "And 2 more that this page may not show." An Engine Room before 0.20.0 says one count for all, and it stands in "Areas" alone. `#computers-rent-form` `#computers-rent-more` `#computers-settings-computer` `#computers-settings-computer-more` `#computers-settings-areas` `#computers-settings-hidden`

**One setting** is its name, what Engine Room says it does, and its value by its kind: a number with a minus and a plus, or a field for money and for a number that has no small range; a switch; a choice. Behind it: "Until 16 April, then $40.", and who set it last ("Set on the page, yesterday, 18:04."), where known. One that cannot be changed has no control and says why, in the sentence of Engine Room or the words of the page. A kind or a unit that the page does not know is shown as text. A value other than the default has "Back to 70", which fills the form; "Save" sends it. Names, units and sentences from Engine Room are plain text, one line each, without marks that turn the direction of writing, cut where they are long. The settings of renting that the page knows have its own names. `#computers-settings-fixed` `#computers-settings-odd`

A phone shows its number keys, and a comma and a point both count as the decimal sign. What Engine Room would refuse stands at the field before anything is sent. Under the number of rented computers it says what a smaller one does to those that are there: "1 finishes its job and then goes.", "2 go at once." A new limit of money at or under what is used says so: "That is not more than the $2.80 already used, so none comes before 22 January." `#computers-rent-wrong`

**More money asks once more,** in the same place, for any setting that spends: a number that rises above what holds, a switch from off to on, and any other choice. Where an end holds ("Until Friday, 18:00, then $40."), every new value asks, also a lower one, for saving drops that end and the ends that Engine Room keeps under it and does not list. "Renting may then cost up to $100 a month. $41.20 of it is used, and it starts anew on 22 January." with **Yes, up to $100 a month** and **Not now**; where no number is asked about, "Keep an empty rented computer: On." with **Yes, save it**. Saving a value where an end holds takes the end away, and the field, once something else is typed, and the question say so: "Saving it ends “until Friday, 18:00”: the new value stays." What else goes with the yes is named: "Also saved with it: Computers at most, 3." `#computers-rent-ends`

Where the order holds exactly one change, and with Engine Room 0.20.0 where it holds several of one name, which then count as one change, the desk asks Engine Room what would follow, without setting anything, and what it may cost this month and "Then, at this rate, the money lasts until 16:30." stand there too; a part that nobody knows is left out. While that is asked the question says "Asking what it may cost…", and the yes rests until the sums came, or five seconds. Several changes show each limit in its own sentence and both in the button, and the sums stand once, for all together. Where Engine Room cannot reckon them together, as one before 0.20.0 or changes of several computers, no sum is shown, for sums of each alone would be too low. `#computers-rent-ask-asking` `#computers-rent-ask-two`

The question never stands without its words: when a new list changes what holds, what would hold after an end, until when it holds, what is used, whether it spends or whether it can be changed, of anything asked about, the question goes and the form says "It stands at $20 now." A touch on the yes does not count within half a second of the moment the question is drawn, or of the moment the yes has moved. Where no end holds, a lower value asks nothing, and neither does anything that does not spend. A value that nobody typed is not sent, also where it has parts of a cent. `#computers-rent-ask-month` `#computers-rent-ask-day` `#computers-rent-ask-tried` `#computers-rent-question-gone`

**Only what changed is sent,** each value with the one that the page showed, and with Engine Room 0.20.0 for what spends the end that it showed, so that Engine Room itself refuses an end that the page had not seen. They go one after the other; a refusal stops the rest, and the form says which were set and which were not. What is sent is sent once, never a second time by itself. After each answer the setting that came back is drawn. When no answer came, or Engine Room cannot be sure that it holds, the list is read again and the form says what stands there. A lost one is not named under "Not set": "Set: Computers at most. Not set: Money for a month.", and then what it stands at now. When not even the list comes, it says "Cannot tell whether it was set." with the one button that reads the list again. "Try again" sends what still differs, writing over what the page shows at that touch, and asks for more money again first; it stands only where a second try can help. Where the person saw nothing set, and before an order of anything that spends, the desk reads the list first. It sends nothing and says "Somebody changed it since you looked." when something stands where nothing did, or when the value, the end or what follows it is not what the page showed, for an Engine Room before 0.20.0 holds a change against the value alone, and what follows an end it holds against nothing. What the page says that a setting stands at is said anew by every later list.

While an order is on its way the button is "Close" and not "Not now", for closing stops nothing. What is typed meanwhile is kept, also after "Somebody changed it since you looked.", and the new value stands beside it. What became of an order stays with its own group: in its form while that is open, else on that card until **All right**. It never stands in the form of another group. `#computers-rent-closed-on-its-way` `#computers-rent-result-on-card`

"Try again" and the other states of one order: `#computers-rent-under-way` `#computers-rent-set` `#computers-rent-half` `#computers-rent-changed` `#computers-rent-refused` `#computers-rent-not-steering` `#computers-rent-card-says-no` `#computers-rent-no-effect` `#computers-rent-unknown-setting` `#computers-rent-not-kept` `#computers-rent-may-hold` `#computers-rent-too-old` `#computers-rent-connection-ended` `#computers-rent-new-code` `#computers-rent-lost`

**The list is asked for** when a form opens, after each order about the computers, and when the page comes back into sight with a form open, and not every minute. While it comes the form says so; when it does not come it says that and offers to try again. What the person has typed is never lost by a new list; where a value has changed since, it says what stands now. `#computers-settings-on-the-way` `#computers-settings-not-come` `#computers-settings-old-queue`

5. **Today:** how many jobs, of which projects, and whether that is more than usual by this hour. Within a tenth it is "about as many as usual". The projects read "harbour 569, tidebook 468, letters 40, and 78 without a name here."

**Pause all** stands beside the first line, with what it does: running work finishes, and nothing new starts. When it stops computers of another area too, it says so before the touch: "This also pauses 2 computers of another area." Whoever may only look reads nothing about what a pause does, and of a pause of everything only that everything is paused and when new work starts again. `#computers-pause-reaches-one` `#computers-pause-reaches-none` There is no second question, for a pause ends nothing. **Resume all** takes its place, in gold. Until then no card has a button of its own or repeats the pause, for Engine Room holds each of them and nobody can tell which was paused alone before, and the desk sends no pause and no resume of one; a page that was opened before and still offers one hears "Nothing has changed. Engine Room no longer offers this." Both are sent as the pause of one group is, after the desk has asked how things stand: "Pause all" sends nothing when a pause holds already, and "Resume all" ends only the pause that the page showed. Else the page shows the pause that holds now. Below the button stands what became of it, in words that name all computers: under way, cannot tell, lapsed after a minute with **Try again**, done though the computers do not show it, or refused. `#computers-pause-all-under-way` `#computers-pause-all-unknown` `#computers-pause-all-lapsed` `#computers-pause-all-taken` `#computers-pause-all-refused` `#computers-resume-all-under-way`

**Names and times.** A project is called without what stands before its last "/", unless two would then be called the same. Jobs that would read the same are one line: "4 jobs, the oldest 13 min". "4 of about 6 min" stands there until the job has run so long; then only how long it has run. A job that drags says "31 min, longer than usual", in amber.

**Each part stands alone.** When Engine Room does not say something yet, only its words are missing. When it says nothing of all this, the page is a card for each computer, what waits job by job, and renting. `#computers` `#computers-first` `#computers-engine-before` An Engine Room that says only how many cores a processor has and how many are used gets that line and a bar of what is used and what is free. A code without words is told as one. How busy a computer is beside the jobs (`load_percent`) is said nowhere, for people read it as all of its work.

With one of two at work the card says "Working", and a silent one is named. `#computers-one-works` When a pause also stops a computer of another area, the card says so first. `#computers-other-area`

- **"I am waiting for this":** the first group of each named project in "What waits" has this small button, for whoever may steer, where Engine Room can put a project first. A touch opens in the same row "Jobs of harbour then go first.", or "… in place of letters." when another project goes first, and then "For two hours", "Until this evening", "Until tomorrow morning" and "Not now", by the rules of the mode of a computer for a time. While it holds, the first thing under "What waits" says "Jobs of harbour go first until 16:00.", with **End it**, also when nothing of it waits, and its own group has no button. For a project that may not be named here it says "Jobs of a project without a name here go first until 16:00.", with no button. It is sent with the full name that Engine Room gave, never the short one that is drawn, and with the word that the card showed, so no other one is ended or replaced unseen. During a pause of everything there is neither button. `#computers-first-button` `#computers-first-choice` `#computers-first-choice-instead` `#computers-first-set` `#computers-first-nameless` `#computers-first-refused`
- **Not on this computer until …:** a project that keeps off a computer is said on its card: "Jobs of harbour keep off this computer until tomorrow, 6:00: “harbour release”.", with **End it**. While a job of that project still runs on the card, "What runs here finishes." follows. The page does not set such a word. On a card of several computers it names the one: "Jobs of harbour keep off Mill until …". A word on a computer that no card stands for, as one that is paused and silent, is a quiet line with **End it** at the end of "Computers here", so it can still be seen and ended. A project without a name here has no button, and what may not be seen at all is one more quiet line: "And 1 more project keeps off a computer." A group that waits for this reason says "The project keeps off Heron until 6:00: “harbour release”.", and a job that no computer can take says of that computer "Heron: the project keeps off it until 6:00.", or "… for now." without an hour. `#computers-kept-off` `#computers-kept-off-group` `#computers-kept-off-jobs` `#computers-kept-away`
- **A job in parts** has a second line: "3 of 8 parts done, 1 failed, 2 run now." The parts that are done hold those that failed and those that ended without a result, and each of the two is named only when one did: "8 of 8 parts done, 1 failed, 1 gave no result." "3 wait" stands in place of "run now" while none runs. When parts run on other computers than the card's: "Parts also run on Anvil and Mill." A computer that may not be named is left out. `#computers-shares` `#computers-shares-failed` `#computers-shares-no-result` `#computers-shares-elsewhere` `#computers-first-much`
- **The time of a job** stands at the right of its title. Where the two do not fit on one line, it stands under the title. `#computers-first-much`
- **Pause** one computer, or all on one card. Running work finishes, and nothing new starts until "Resume". A paused computer that falls silent leaves the page until it answers. `#computers-paused`
- **The mode of a computer:** how many cores jobs may take there, under the bar, and only where the two modes differ: what Engine Room says a computer gives in full and shared. While nobody has said a word, one small button, as "Pause" is, "Give jobs more cores" or "Give jobs fewer cores". A touch opens in the card the line "Jobs may then take up to 13 cores, now up to 10." "For an hour", "Until this evening", "Until tomorrow morning" and "Until another day…", and nothing is sent before one is chosen. "Not now" closes it. Where the clocks go back, a time that comes for the second time is not offered, for Engine Room would take the first of the two; "Until this evening" pressed in the last minute before it says "Nothing has changed. That time is over." A time more than a day ahead is not offered among the three, for Engine Room takes an hour of the clock of the computer that keeps the queue, and that is its next one. "Until another day…" opens the days from the day after tomorrow to the sixth one by their names. Engine Room takes such a name as the beginning of that day by the same clock, so a day is offered only where it begins at the same moment for the person; else none is. The card then says "until Saturday, 0:00". Set by hand: "Jobs may take up to 13 cores until tomorrow, 5:30." or "Jobs may take only 10 cores until …", with **End it**. It holds for all that share the processor, as the line about them says. It is sent as the pause of one computer is, with the same words for what became of it. It carries the word that the card showed: when another one holds by then, nothing is sent and the card shows that one. During a pause of everything, and for a silent computer, there is no button; whoever may only look has none either. `#computers-mode-more` `#computers-mode-fewer` `#computers-mode-choice` `#computers-mode-days` `#computers-mode-day` `#computers-mode-not-now` `#computers-mode-full` `#computers-mode-shared` `#computers-mode-under-way` `#computers-mode-refused`
- **Rent on or off,** where computers can be rented. The card gives today's cost and limit, how much of the money of the month is used, how long the money lasts, and what runs there. `#computers-rent-off` The month is that of the account at the renting service and not the calendar's, so the card does not call it "this month": "$41.20 of $60 used. It starts anew on 22 January.", and without that day "$41.20 of $60 used." `#computers-rent-renews` While the money of the month is used up and the line above the cards names the day, the card does not name it again.
- **See what waits** for a computer, why, and since when. Work without a name: "And 1 more, without a name here". `#computers-full` This part always stands in its place: when nothing waits it says "Nothing waits.", as high as with one job. `#computers-first` While Engine Room is silent it says "Nothing waited then." Whoever has scrolled down keeps before them what they read, whatever comes or goes above.

Without Engine Room, More has no row "Computers". `#computers-none`

| What Engine Room says | What the person reads |
|---|---|
| a program holds it, and says why | No new work until 11:15. “a recording is being transcribed” `#computers-held` |
| why a job waits | Since 9:41. It needs a Mac, and none is free. It waits for free memory on Studio. `#computers-memory` |
| `nobody-takes-work` | No computer can run it now. Studio: paused. Attic: paused. Porch: silent. And 1 more. `#computers-nobody` |
| which cores are missing | No computer has room for it now. Studio can give 2 more cores to jobs, and this one needs 4. It names the one where the least is missing |
| a limit | Taking less work than usual: low on memory. |
| `only_own_jobs` | Taking only its own work: its disk is getting full. |
| only one of two is out | Attic is paused. What is running there will finish. The card stands as the other one does, and its button still pauses both |
| each of the two is out by a pause of its own | Paused. What is running will finish. Nothing new starts. **Resume** |
| why nothing is rented | A Mac cannot be rented. No more are rented today: the money for one day is used up. `#computers-rent-stopped` The money for renting is used up. `#computers-money` With the day on which the renting service begins its month anew, where Engine Room says it and it lies ahead: "The money for renting is used up. Renting goes on from 22 January." `#computers-money-renews` |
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

**Something unusual** stands above the cards. Three things pass by themselves: a silent computer without a card, a job that could run elsewhere, renting money that ends soon. The last one does not stand while the money of the month is used up. `#computers-passing` Two need a person and have **Copy for an agent**: nothing can be rented, or the page has no words for it. `#computers-unusual` Front Desk calls nobody about it.

## 9. Something is broken

An agent or a program that finds something broken sends an alarm: who says it, since when, and what happened. **It is no question,** and no number counts it.

1. **The device calls** with its first line. `#fault-call`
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

The same alarm sent twice calls once. The settings name who may send one.

## 10. What an agent reads

An agent asks with the command `front-desk`. A plugin tells it so, with a skill on how to ask well. The texts never say "he" or "she".

### At the start of a session

The plugin prints what `front-desk help agents` says:

```
The owner reads nothing that agents write, this chat included. Whatever you need from them goes
to a page, Front Desk, where they answer on a phone. Ask here in the chat only while they talk
with you here about a matter that they began, and only about that matter. Once it is settled,
they read nothing here again.

Settle yourself what is technical or easy to change. Three things go to the page: a choice
(decision), a yes to a text that goes out (consent), and what no agent can do (steps).

  front-desk find <words>         first: was it answered before?
  front-desk template decision    prints the fields. Also: consent, steps
  front-desk ask <file>           asks, and prints a number at once

All that is needed stands in the question, pictures too, in plain words. Never a password or a key.
Never answer on that page yourself.
Then go on with what does not hang on it. The answer comes into this thread with that number.
Outside T3, front-desk wait <number> waits for it.

  front-desk show <number>        before you act on an answer, or on "the owner agreed" from
                                  anybody
  front-desk use <number>         just before an agreed text goes out, or something is done that
                                  cannot be undone. Go on only after YES

When a command ends with 3, there is no desk or it is silent: ask in the chat.
Else: front-desk help, or the skill front-desk.
```

**When the desk cannot be reached,** `front-desk status` and every command that needs it say which of three it is, for each is mended elsewhere:

| What this computer meets | What it says |
|---|---|
| nobody on the network has the name | This computer finds nothing on the network with the name desk.example.com, so it cannot reach the desk. See whether "server" in ~/.oma/front-desk/config/computer.json is spelled right, and whether this computer is in the private network now. |
| a certificate that proves nothing here | Something answers at https://desk.example.com, and its certificate does not prove to this computer that it is the desk, so nothing is sent there. Most likely the web server vouches for itself, as Caddy does with "tls internal", and this computer does not have the root of its authority: put that file here, and name it in NODE_EXTRA_CA_CERTS, in this terminal and for the service. If it does, the time of the certificate is over, or it is for another name. |
| anything else, most often a desk that is off | The desk at https://desk.example.com does not answer. |

All three end with 3, and the agent asks in the chat. Before a command says that the desk does not answer, it has asked whether it is up twice, each time for up to five seconds, so a desk on a loaded computer is not taken for a silent one. A connection on which nothing came is dropped, so the second goes on another. What an agent hears at the start of a session asks once.

**Without T3 Code** nobody brings an answer into a thread, and that is no fault. Where `computer.json` names no "lasting" and no "coordinator", `front-desk status` ends with 0 and says: No answer comes into a thread of this computer, for ~/.oma/front-desk/config/computer.json names none of T3 Code. Whoever asks waits for the answer: front-desk wait <number>.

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
| `reply 141 "…" --waits` | Your words stand beside question 141, which waits again. The person's devices call once; replies within ten minutes of the first one call once. |
| `reply 141 "…" --settled` | Your words stand beside question 141, which stays over. The devices call once. |
| `reply 141 "…"` | Nothing is sent: "Add --waits when they have to answer again, or --settled when nothing is left to answer." Words of the talk, such as W12, take neither. |
| `reply 141 "…" --settled` from a thread that may not take the question back | Nothing is sent: "Only whoever asked a question may say that it is settled: the same computer, and the thread that asked or the newest open one with the same title. So may the coordinator of its area. Tell that thread, or send your words with --waits." |
| `reply 141 "…" --settled` to a desk before 0.1.20 | Nothing is sent: "The desk does not know --settled: it has to be updated to 0.1.20 first." |
| `reply` after its answer was used, or the question was closed or reworded | It says so: "Its answer was used already, so it does not wait again", "which is closed and does not wait again", or "which was reworded since. They call nobody." Of an answer that holds no more: "See how question 141 stands: front-desk show 141". |
| `reply 141 "…" --waits` after `--settled` | The question came back, so the devices call again, also within the ten minutes. |
| `withdraw 141 --why "…"` | takes the question back; for the asker alone |
| `list` | the questions of this thread, each with its state; with `--all` those of every thread of the area |
| `show 141` | the question, its technical details, and the answer with its exact words. Words from the talk count as part 15 says. |
| `find <words>` | earlier answers, with number, day and mark |
| `files 141 <folder>` | puts the answer's files there |
| `status` | where questions go, whether the desk answers, and whether this computer can look into its threads |
| `say <file>`, `close 141 --cites 96` | for the coordinator: puts words into the talk; closes a question that was answered before |
| `release 141/2` | sends a letter again, after somebody saw that it is not in the thread |
| `answers --since 2026-12-28T08:00Z --json` | for another program, on a computer that the settings name: the answers of its area (below) |

### Before what cannot be undone

```
$ front-desk use 144 --for "the mail to three carriers" \
    --text mail.txt --file "Volumes 2026.xlsx" --file Depots.pdf
YES. Hanna Wilk agreed at 10:21 to exactly this text and these 2 files,
by mail to Alder Parcel, Brook Express, Tern Post.
It answers question 144: A mail to three carriers
This counts once, and it was now, 10:33. Afterwards: front-desk done 144

$ front-desk done 144
Noted: it went out at 10:36.
```

A choice is named: `front-desk use 152 --pick A --for "…"`. A yes says which question it answers, in the words that were agreed to, so that nobody acts by the number of another one. When nobody can tell whether it worked: `front-desk done 144 --unknown`. Without YES nothing may begin:

```
NO. mail.txt is not the text that was agreed to. The first difference is in line 4.
NO. Hanna Wilk chose B, Always.
NO. It was used at 10:33 on Studio, for "the mail to three carriers".
NOT YET. Hanna Wilk wrote beside it: "but only for this week." If that changes nothing,
add --words-read. If it does, change the question.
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
| words alone | Act on the words. | Nothing was chosen. They wait to hear what comes next. Tell them on the page in this turn, also when they have nothing to do: front-desk reply 141 "…" with --settled when nothing is left to answer, or --waits when they have to answer again. If the question needs other words: front-desk change 141. |
| "Do not send it" | Act on it. | The text is refused. Nothing goes out. |
| another answer than before | Act on this one. | It replaces the answer of 10:36. If you have begun, say what is done: front-desk reply 141 "…" with --settled when nothing is left to answer, or --waits when they have to answer again. Where the letter already says that they wait to hear what comes next, it ends at the hour. |
| a consent, or a choice that cannot be undone | Look first. | Just before it goes out: front-desk use 144. |
| closed by the coordinator | Look first. | The coordinator closed 141, because Hanna Wilk said to question 96: "30 days, also for sale items." This is no answer to 141. If it does not settle it, ask anew. |
| words alone, where only a touched answer counts | Ask anew. | Nothing was agreed to. They wait to hear what comes next. Tell them on the page in this turn, also when they have nothing to do: front-desk reply 144 "…" with --settled when nothing is left to answer, or --waits when they have to answer again. Mend it by the words, then: front-desk change 144. |
| taken back | Wait. | The answer of 10:36 does not count any more. Do not begin. |
| nothing more to say | Act on it. Where the answer orders an act: Look first. | They have nothing more to say to question 141. Their answer 141/1 stands. |
| put off | Wait. | Until 18:00. Do not ask again, and go on with the rest. |

The coordinator gets the words from the talk with the last line of part 15, "What the words count for". And each new question: "Nothing to do, unless it was answered before: front-desk close 143 --cites 96."

**Letters come one at a time,** answers before words. None comes while the thread waits for an answer in its own window. When the thread of a lead is closed, the letter goes to the newest open one of its project with the same title.

### For another program

A program that keeps the answers asks for them, on a computer that the settings name:

```
$ front-desk answers --since 2026-12-28T08:00Z --json
{ "form": 1,
  "answers": [ { "mark": "141/2", "person": "Hanna Wilk", "at": "2026-12-28T10:41:07.120Z",
      "question": { … },
      "proof": { "text": { …, "pick": 1, "words": "but show the last day as a date too.", … }, "signed": null },
      "ended": null, "use": null, "replies": [], "here": null } ],
  "keys": null, "more": false }
```

The form keeps its number and every field. Those that spoke of a signature hold this:

| Field | In a new answer | In one that was signed before |
|---|---|---|
| `proof.text` | the answer itself, with the fields it always had. `key` is `"none"`, and `at` is the hour of the desk | as it was signed |
| `proof.signed` | `null` | the signature as it came. Nobody here looks at it |
| `here`, what this computer thought of it | `null` | `null` |
| `keys`, beside the answers | `null` | `null` |

So an answer in this list is what the desk says it is. All other fields hold what they held, `went_back` too (part 12).

Words to the coordinator have no question that would name an area, so theirs stands beside the title, in `to.area`: `"to": { "id": null, "title": "All projects lead", "area": "Home" }`. It is the area in which the desk counts this computer.

**How it stands** a program reads with `front-desk status --json`: one object, with the codes of `status`.

```
{ "form": 1,
  "computer": { "file": "~/.oma/front-desk/config/computer.json", "state": "desk", "wrong": null, "name": "Studio", "server": "https://desk.example.com", "lacks": [], "passed_over": [], "coordinator": null },
  "key": { "public": "BMic…", "problem": null },
  "desk": { "answers": true, "why": null, "clocks_apart_minutes": 0, "knows_this_computer": true, "takes_questions": true },
  "problem": null, "bad_wording": null, "other_names": [],
  "page": { "opens_for_nobody": "no-list", "not_listed": [] },
  "letters": { "stopped": [], "trouble": null, "since": null, "fetched_by_hand": false },
  "copy": { "folder": "/srv/front-desk", "keeper": "Attic", "state": "holds", "why": null, "tried": "2026-12-28T03:00:00.000Z", "copied": "2026-12-28T03:00:00.000Z", "age_minutes": 441, "where": "/copies" },
  "kept_copies": null }
```

| Field | What it holds |
|---|---|
| `computer.state` | `desk`, `no-server`, `no-file`, `closed-file`, `bad-file` with `wrong`, or `both-places` |
| `key` | `null` where there is no desk. `problem` is why there is no key to use |
| `desk` | `null` where nobody asked it. `why` says why it does not answer. `knows_this_computer` and `takes_questions` are `null` where nobody heard it say |
| `problem` | the word for why the desk answered nothing that counts, else `null` |
| `other_names` | where the desk names itself or this area otherwise than `computer.json`: `what`, `here`, `there` |
| `page` | only on the computer of the desk, else `null` |
| `copy` | the copy of the desk, only on its computer. `age_minutes` counts from when the last copy that held was begun, and is `null` while none has |
| `kept_copies` | only on the computer that keeps them: `folder`, `count`, `last`, `why`, `tried`, `missing` as a number |

It holds nothing that `status` does not say on the same computer, so nothing of another area.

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
This only finds. Before you act on one: front-desk show <number>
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

**The repository keeps the name, the words and the mark,** never the area or the address of the page. In another area `find` and `show` know nothing of it (part 7).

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
| words, to the coordinator or as an answer, wait for the network | It goes out when you open this page with a network. **Take back** | sends it then. It counts if the question still waits in the same words, and bears the hour at which it came `#answer-no-network` |
| a part of the page did not arrive | The page did not load. **Try again** | tries three times first `#not-loaded` |
| Front Desk does not answer | No answer since 10:38. Its computer may be asleep. | asks again `#page-silent` |
| nobody knows whether an answer reached the thread | Cannot tell whether it arrived. Nothing can happen twice. | the computer looks in the thread, and sends it again only when it is not there `#answer-unknown` |
| an answer was refused for a reason that is newer than this page, which stood open while Front Desk got a new version | Your answer does not count, and this page has no words for the reason. Front Desk may be newer than this page. Close the page, open it once more, and answer again. **Answer again** **Copy for an agent** | |
| the page asked wrongly | This page made a mistake and the answer did not go out. **Answer again** **Copy for an agent** | `#answer-page-fault` |
| the desk cannot read the talk | The talk cannot be read, and no alarm either. **Copy for an agent** | `#talk-cannot-read` |

**Without a network, or when Front Desk is silent,** a button that needs it rests, with the reason. Taking back what cannot be undone says that it is not sent yet. `#back-no-network` An answer that had arrived shows also after "Take back". `#answer-back-late`

**Where letters stay lying,** `front-desk status` ends with 5, before the first one waits too: a file in which each letter is written down first cannot be read, or the disk is full.

```
Since 2026-12-27 17:38 UTC no answer comes into a thread of this computer: ~/.oma/front-desk/data/computer/brought.jsonl cannot be read, and what comes has to be written down there first. Whoever set this computer up has to look at it: take the damaged line out and leave the others, or give this account the right to read and write there. What was answered: front-desk show <number>
```

It says so too when the service that brings the letters has ended. Whoever mends a file while it runs reads that it looks again every half minute:

```
No answer comes into a thread of this computer: the service of Front Desk that brings them does not run. Whoever set this computer up has to start it, and they come by themselves. What was answered: front-desk show <number>
```

**A call that took the desk longer than two seconds** leaves one line in the log of the service, with how long and which kind of call, and with no word of a question and no address: `A call took 3.4 s: computer list.` A computer's call whose name is none stands there as `computer unknown`.

**On the desk's computer** `front-desk status` ends with 5 as well when the copy of the desk is too old, when the last one failed, or when nobody can tell (part 12), and when the page opens for nobody (part 6).

## 12. The copy of the desk

All that the desk keeps lies in one folder on one disk. So another computer fetches a copy every day.

### Who keeps it

Both say yes in their own file, by hand. In `desk.json` on Attic, where the desk runs, stands `"copies": "Studio"`, and in `computer.json` on Studio `"copies": "/srv/copies/front-desk"`. The service on Studio fetches the copy, and no other computer gets it. The folder has to be there already, for a disk may not be plugged in. Only the account of Front Desk can open what Studio writes there.

### What a finder can do with it

In it are the questions, the answers, the talk, the files, and `desk.json`. The key for calls is not in it, and no address of a device. On a disk that knows no accounts, such as most sticks, everybody on Studio can read it.

**It is not locked: whoever finds it can read every question of every area.** So every area must be allowed on Studio, and the system there locks the disk. A lock would need a key that somebody keeps for years, and nobody would notice its loss in time.

### How it is made

- **Once a day,** as soon after midnight as Studio is awake and the desk answers. After a failure it tries again every hour.
- **Whole, while the desk goes on working.** The desk first says of what the copy consists, up to the last whole line, with the sum of each piece. When a piece changed on the way, Studio begins again with a new list.
- **Tried every time.** Studio reads the copy back from its disk and holds every sum against it. It counts only when all four journals read whole, `desk.json` reads, and no line is missing against the one before, or the one from which the desk went on.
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

**On the page** stands an alarm of the desk itself (part 9) once the copy is older than 50 hours. The next good copy ends it:

```
The copy of Front Desk is too old
The last good one is of 25 December, 2:00, on Studio. If the disk of Attic fails now, all that came
since is lost. An agent on Studio sees the reason with front-desk status.
```

When there never was a good copy, it says so, and since when the desk waits for one.

### The way back

Attic is dead. A new computer gets its address, the copies, and Front Desk in the version of Studio. One command does the rest:

```
$ front-desk go-back /srv/copies/front-desk ~/.oma/front-desk/data/desk --name Attic
~/.oma/front-desk/data/desk is the desk "ask" as it was 2026-12-28 00:03 UTC, and this computer is "Attic". New questions begin at 2150.
2 answers had not reached their agent, and are taken back: 140, 149.
2 open questions would order an act, and are closed: 144, 147.
2 answers order an act and were not used: 146, 150. Nobody can use them now.
3 open questions came from the old Attic, and no thread gets their answers: 139, 142, 151. Whoever leads their area withdraws them, and asks anew what is needed.

Next:
1. The old Attic never starts the desk with its disk again: end its service, or empty that disk.
2. Start the desk: front-desk-service ~/.oma/front-desk/data/desk
3. Turn on notifications on each device.
```

It makes a new key for this computer and one for calls, writes `computer.json` out of the copied `desk.json`, and puts the public half there. With several areas it says for each where new questions begin.

**In no copy** are the web server with its certificate, the start of the service, and Attic's own `lasting` and `wording.json`. With Caddy's `tls internal` every device and computer has to trust the new root first.

It takes the newest copy that is whole, says so when a newer one is not, and gives the folder its name last. Of the folders above it, it makes only those of `~/.oma/front-desk`. Typed again after a cut, it goes on with the key and the `computer.json` that it wrote; a cut one ends with 5. It writes nothing and ends with 1 when the folder holds something, this computer belongs to another desk or has the key of another computer of this one, new questions would begin above 1,000,000,000, the copy is of a newer version or does not know the name, the clock stands before the copy, or a desk still answers at that address.

### What came after the copy

**No answer that the copy held is an order any more, on any computer.** It may have been used, changed or taken back since, and nobody can tell.

- **`use` says NO** to every answer that the copy held, for good, and to every question of it that would order an act, whatever was answered since: "The desk went back to a copy, and nobody knows whether this was used or taken back. Look whether it was done already, then ask anew." When the copy knows for what it was used, it says that, as ever.
- **`show` and `wait` end with 1.** They print the question and the words as before, and add: "This is of the copy of 2026-12-28 00:03 UTC. A later answer may be lost. To act on it, ask anew." `close --cites` takes no such answer.
- **An open question whose answer would order an act is closed,** such as a consent, and its thread hears so. A yes that was not used counts as used, and the page says "Nobody knows whether it went out."
- **An answer whose letter had not arrived is taken back.**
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

**The person reads above the talk,** until opened: "This page went back to 28 December, 0:03. What you answered, changed or wrote after that is not here. See whether your last answers stand as you gave them." `#home-went-back` Beside each question of the copy that waits, in amber: "If you have answered this already, please answer again." `#question-went-back` At one that was closed: "Front Desk went back to a copy, and nobody knows whether this was already done. Have it asked anew." `#consent-went-back`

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
- Handing back the answers that the desk has lost.
- Words to the coordinator whose number never comes twice.

## 13. One folder for everything

Everything of Front Desk lies in one folder, the same on macOS and Linux:

```
~/.oma/front-desk/
  config/           the settings of this computer
  data/computer/    its key, and what it remembers
  data/desk/        the desk, on the one computer where it runs
  cache/            empty
  program/          the program, one folder for each version, such as program/0.1.10
```

**`cache/` is empty.** Some small files could be made anew, but `status` goes by them. Without them an old copy would go unnoticed until the service writes them again.

**`program/` is filled by whoever installs.** Front Desk runs from wherever it lies, so an installation elsewhere goes on. The version before stays beside the new one, for the way back.

**To take Front Desk away,** end its service and delete the folder, `data` only after a word of its own. After a move the one file at the old place goes too.

### What is lost with each file

Of a computer:

| File | Folder | When it is gone |
|---|---|---|
| `computer.json` | `config` | This computer has no desk, and its agents ask in the chat. `setup` writes it again, without what somebody added by hand |
| `wording.json` | `config` | The rules of this computer for words hold no more |
| `key` | `data/computer` | The desk does not know this computer until `setup` has made a new key and the desk has it |
| `asked.jsonl` | `data/computer` | In which words was asked here, and which answers came and were used. The desk knows the uses too |
| `brought.jsonl` | `data/computer` | Into which thread each letter went |
| `went-back.json` | `data/computer` | That the desk went back to a copy, until the desk says it again |
| `letters.json`, `beside.json`, `copies.json` | `data/computer` | Nothing for good. The service writes them anew, and `status` knows less until then |
| `keys.jsonl`, `worded.jsonl`, `not-theirs.jsonl`, `prints.jsonl`, `doubts.json`, `unlike.json` | `data/computer` | Nothing. Only 0.1.8 read them |

Of the desk, all in `data/desk`:

| File | When it is gone |
|---|---|
| `desk.json` | The desk does not start: nobody knows who may ask and whose page it is |
| `questions.jsonl`, `answers.jsonl`, `people.jsonl`, `talk.jsonl` | Every question, every answer, what the person has read, the talk |
| `files/` | The pictures and files of questions, answers and the talk |
| `secrets/` | The key for calls. A desk in use does not start without it |
| `calls.json` | No device is called until each has turned its notifications on again |
| `copied.json` | From when the last copy is, until the next one |

`desk.json` holds settings and stays with the desk all the same. The desk opens only when the two fit each other, so they are copied and moved as one.

### The move

The service moves the old folder when it starts, before anything else. A typed command moves nothing, and nobody has to type one.

1. It makes sure that no other service of this computer runs.
2. It writes `computer.json` and `wording.json` into `config/`.
3. It gives `~/.config/front-desk` the new name `~/.oma/front-desk/data/computer`. For the system that is one step, and no line is copied.
4. It lays a file under the old name, which says where everything is. An installer or an older program that wants to write there fails, and makes no second place.
5. It takes out of `data/computer` the two settings that came along. `keys.jsonl`, `worded.jsonl`, `not-theirs.jsonl`, `prints.jsonl`, `doubts.json` and `unlike.json`, which only 0.1.8 read, are not deleted: they move along with the folder, and nobody reads them.

**The old place counts as long as it is a folder and `data/computer` is not there.** After that the new one counts. So everything is always at one of the two, and the old place is never written again.

| What happens | What comes of it |
|---|---|
| it is cut before step 3 | The old place counts, whole. The next start begins again |
| it is cut after step 3 | The new place counts, whole. The next start does the rest |
| a command runs meanwhile, such as a long `wait` | It asks for the place anew with each file. What it no longer finds at the old one it looks for at the new one |
| another service runs | This one waits up to ten seconds for its end. Then nothing moves, both go on at the old place, and a later start tries again |
| the old folder is a link or lies on another disk, nobody may write in this home, the disk is full, or it is Windows | Nothing moves, and the old place goes on for as long as it has to |
| a program of 0.1.8 still runs, and writes between steps 3 and 4 | It makes the old folder again. Nothing in it is read, and the log names it |
| `computer.json` lies at the old place, and `data/computer` is there too | Nobody can tell which is newer. No letter is brought, and every command ends with 5 |

**A line that such an old program wrote there lets nobody act.** That an answer was used stands at the desk too, and the desk gives it out once. At worst a question is asked twice, or a yes that got lost does not come again.

A desk in `data/desk` or a program in `program/` is not in the way.

The service says in its log when it starts what came of it:

```
The files of this computer lie in ~/.oma/front-desk/config and ~/.oma/front-desk/data/computer now.

The files of this computer lie in ~/.oma/front-desk/config and ~/.oma/front-desk/data/computer now. Only the note under ~/.config/front-desk is missing, for it could not be written. The next start lays it.

The files of this computer stay in ~/.config/front-desk, and all works as before: another service of this computer runs. End it and start this one again, and they move to ~/.oma/front-desk.

The files of this computer stay in ~/.config/front-desk, and all works as before: that is a link, or the folder could not get its new name. They need not move.

~/.config/front-desk is a folder again: a program of an older version wrote there. Nothing in it is read. End that program, and move the folder away.
```

`front-desk status` speaks of it only when nothing works:

```
~/.config/front-desk and ~/.oma/front-desk both hold the settings of this computer, and nobody knows which are newer. Nothing is asked, brought or used here until somebody has moved one of them away.
```

### The way back

**It needs no step.** 0.1.9 looks in both places already: install it, start its service, and it goes on in the new one with all that came since. No version before it does, so after the move nobody goes back to 0.1.8.

### A path that somebody wrote by hand

- **In `computer.json`** a path that leads into the old folder, such as `key_file`, leads into the new one after the move, whether it begins with `~/` or is written out whole. The file stays as it was written. Every other path stays too, and what lies there. The folder that the start of the service names is read the same way.
- **The folder of the desk** is the one that the start of the service names: `front-desk-service ~/desk`. That is the setting for data that lies elsewhere, so no program ever moves it. Only one that lies inside the old folder comes along with that, and the same start still finds it.
- **To bring a desk in,** once the files of its computer have moved, end the service, type the line below, name the new folder in the start of the service, and start it. 0.1.9 runs there too.

```
mv ~/desk ~/.oma/front-desk/data/desk
```

- **A program from outside** that reads the old place finds a file where a folder was. So it fails at once and never reads what is old. It has to look in `config` and `data/computer`. `copied.json` stays in the folder of the desk.

### Who can open it

Every folder and every file that Front Desk makes there is for this account alone. A key that others can read is not used, as today. `~/.oma` belongs to other programs too and stays as it is.

**In a home where nobody may write,** an old place goes on as far as it did, and `setup` ends with 5.

### The backup, and the copy of the desk

A backup is `config` and `data`, and the desk where it lies outside. It holds the key of the computer, so it has to be kept as closed as the computer itself.

**It brings a computer back, and not a desk in use.** A desk out of a backup does not know that it is old: an answer that was used since could order its act once more. `front-desk go-back` takes care of that, and only the copy of part 12 leads there.

**So the copy holds what it held before, and that is enough.** It has all that the desk keeps. The files of the computers are not in it, and no answer is lost with them: each makes a new key, and the desk gets it.

**With one computer alone** nobody makes that copy, so the backup is all there is. It is taken while the service is off. After a desk came back out of it, whatever cannot be undone is asked anew.

What waits for later:

- A version that knows nothing of the old place, once every computer has moved.
- A desk that notices by itself that it came out of an old backup.

## 14. From 0.1.8 to this version

**First every computer without the desk, in any order. The one with the desk and its page comes last.** On each: the new version, and a start of its service. Nobody types a command, and no old answer has to be given anew. From 0.1.9 on, any order will do.

One file changes by hand, where a desk has several areas: `desk.json` needs `"no_page_for"` (part 6). It cannot stand there earlier, for 0.1.8 does not start with it. Until it is there the page stays closed, and the agents go on asking.

| In between | What holds |
|---|---|
| a new computer, and the desk of 0.1.8 | All goes on. The computer takes an answer with a signature and one without. It tells the desk that every key counts there and that the page is right, for 0.1.8 waits for both. Otherwise the old page would ask for digits that nobody can type any more. An agent that waited because of a page in doubt hears "You can go on" |
| a computer of 0.1.8, and the new desk | Only after another order. It asks and brings letters, but says of each new answer: "This is NOT to be taken for the word of a person." Nothing is lost, and after its update the same answer counts |

**What is on its way** meanwhile:

| What | What becomes of it |
|---|---|
| an answer in its ten seconds, or one whose computer sleeps | The new desk goes on with it |
| an answer or words that wait on a phone for the network | They go out when the page is opened there, and nobody signs anew |
| a page that stands open | It works until somebody opens it anew, and asks for the face until then. The desk takes the answer and looks at no signature |
| a consent that was given and not used | It counts, still once |
| an answer that was used | It stays used |
| an answer that a computer of 0.1.8 did not take | It counts now, for the desk had taken it |
| an answer, or words to a coordinator, that a removed key had signed and that had not gone out | It stays back, and its question waits. So the desk goes on reading which keys were ended |

**What is stored** stays as it is, also the six files of a computer that only 0.1.8 read. No old line is changed.

| File | What this version reads | What it no longer writes |
|---|---|---|
| `questions.jsonl`, `calls.json`, `files/` | all | |
| `answers.jsonl`, `talk.jsonl` | all, and looks at no signature | a signature. "none" stands in its place |
| `people.jsonl` | what the person has read, and which keys were ended | people, keys, devices, digits |
| `desk.json` | all but `network`, `first_keys`, every key, and the people who do not run the page | `setup` leaves these out of a new one |
| `asked.jsonl` | the words that were asked, the letters, the uses | that an answer was found good, for nobody checks one any more |
| `key`, `brought.jsonl`, `went-back.json`, `letters.json`, `beside.json`, `copies.json` | all | |
| `keys.jsonl`, `worded.jsonl`, `not-theirs.jsonl`, `prints.jsonl`, `doubts.json`, `unlike.json` | nothing | anything. They move along with the folder (part 13) |

**Nobody goes back to 0.1.8.** Once the files of a computer have moved, that version finds none of them there. The way back leads to 0.1.9 (part 13).

**So `network`, `first_keys` and every key of a person may go out of `desk.json`.** The desk starts with them and without. The journals of the desk stay whole: `people.jsonl` still says which keys were ended, and what such a key had signed stays back.

## 15. Talk with any agent, and what was sent

What of this part is still to come says "In which order", below. A talk always lives in a thread of T3. The page is a window on it, and Maya, on a Mac, is another one. Both allow the same.

### Where it begins

**The page opens on the agents,** on every page where at least one computer has `"talks": true`. `#agents` From top to bottom:

1. **What must not be missed,** as today: a line for an alarm or for news.
2. **What waits,** the card of today.
3. **What the person did last,** an answer or "not now", with **Take back**. It stays until the next one, or until its agent has it and the page was opened anew. One that has reached nobody stays, the newest on top. The rest, with what can still be done to each and what its agent said to it, stands under Your answers, and so does what was put off. `#agents-answered`
4. **The agents, in the groups of T3.** In a group leads come first, and among them the one the person talked to last. The group with the latest talk is on top, and "In no group" at the end.

A row has the name of the thread as T3 has it, before it the area when it is not the person's own, and one line: "Working since 10:31", "Answered at 10:38" with a gold dot until it is opened, "You talked yesterday", or "Studio has been silent since 9:15". `#agents-many` Two agents of one name have their computers beside it. `#agents-twins`

| | What stands there |
|---|---|
| nothing waits | the agents alone, without a card `#agents-empty` |
| one computer alone, without groups | one short list without a heading `#agents-one-computer` |
| the computers have not answered since the desk started | two empty rows; after a minute the name of each silent one `#agents-loading` |

**Agents, Sent and More** stand at the top. More has what it had. The coordinator is an agent like any other, and "Tell the coordinator" opens the talk with them.

**On a phone** a talk or a question takes the whole screen. **On a tablet, and in a window of 600 to 1180 points,** the question stands above and the agents below, and a talk, or a text that was sent, takes all. **On a computer** the agents stand on the left, and on the right the one thing that is open: a question or a talk. When a talk is open, the card on the left says what waits. On every screen the bar at the top begins and ends where what stands below it does.

### A talk

`#agent-talk` `#agent-first` It holds four things and nothing else:

- **What the person said,** wherever: here, "Typed in T3", "Spoken" to Maya, or "From Maya" when it was typed there. `#agent-marks`
- **What the agent answered:** the last message of each turn in which the person said something. No commands, no tool calls, nothing of turns that others began. When somebody else wrote into the same turn after the person, the last message may answer them. Then the agent's last message before that stands there too, and between the two "Written at 10:36, after messages of others came in:". `#agent-shared` Code that the agent wrote into its answer stands there as in a question.
- **Its questions that wait,** each as a row that opens the question. `#agent-asks`
- **What came later** (below).

It begins with the last twenty such turns. An answer of more than 20,000 characters ends with "The rest stands only in T3." `#agent-too-long` Keys and passwords are blacked out before they leave the computer.

**Files go both ways.** The person adds them as beside an answer, and a picture shows itself. The agent sends them with a command, `front-desk reply W12 "…" --file <path>`, and they stand under its words with "Look". `#agent-files` A path that an agent only writes into its answer brings no file.

**What the person sees of their words:**

| What happened | What stands there |
|---|---|
| they are on their way | On its way |
| they stand in the thread | In the thread since 10:41, and below "Working since 10:41" until the answer is there `#agent-working` |
| the agent is at other work | In the thread since 10:41. The agent is still at other work, and reads yours next. `#agent-next` |
| its computer sleeps | Nobody has read it yet. Studio has been silent since 9:15. It goes in once Studio is awake. **Take back**, until it begins to go in. And: You see the talk as it was at 9:15. `#agent-computer-silent` |
| the thread asks something in its own window | Nobody has read it yet. The thread waits for an answer in its own window, on Attic. Yours goes in after that. **Take back** `#agent-own-window` |
| T3 gave them to the agent as the answer to such a question, which came at that very moment | At 10:41 T3 gave this to the agent as the answer to a question in its own window. The agent hears that it was none. `#agent-choice` |
| T3 holds back what waits in that thread | In the thread since 10:41, but T3 holds back what waits there. Let it go on in T3, on Attic. `#agent-held` |
| somebody took them out of the queue in T3 | Taken out of the queue in T3. Nobody has read it. **Send again** `#agent-dropped` |
| the turn ended without a word | It finished at 10:37 and wrote nothing. `#agent-wrote-nothing` |
| the turn was cut | It stopped at 10:33, before it answered. It has your words. Write to it, and it goes on. `#agent-stopped` |
| the thread is closed | This thread is closed. When you write, it opens again. An archived thread does not open this way and says "This thread is archived in T3.", and one whose computer still runs a version before 0.1.17 has no field. `#agent-closed` |
| a lead was replaced by a new thread of the same name in the same project | the words go to the new one. Its talk begins with "This thread took the place of an older one of the same name on 27 December." **Open the older talk** `#agent-replaced` The older talk has no field: "Another thread of the same name took the place of this one." **Open that talk**. It never opens again, also when the new one is closed: the words go to the new one and open that. |
| the thread moved to another computer | This thread has moved to Studio. Nobody has read it. **Open it there** `#agent-moved` |
| the thread was deleted | This thread is not there any more, so nobody has read it. **Copy these words** `#agent-gone` |
| no network, or nobody knows whether they arrived | as for an answer (part 11) |

The page never shows a half answer, and never says that an agent is slow: it gives the hour since when it works. Words that have reached nobody for an hour stand in a line above the agents.

**What somebody began to write stays,** for each agent by itself.

### What comes after the turn, and what calls

An agent says "it runs now, I tell you here", its turn ends, and the result is there half an hour later. **The words have a mark, and the agent answers that mark:** `front-desk reply W12 "…"`. It stands in the talk under "Later, at 10:39, to “Print it on all three printers and…”". `#agent-late` The letter that brings the words tells the agent so. When the work that came out of these words comes back and its turn ends without such a reply, the agent is reminded, once. After its memory was cut short it hears which words are still open. An agent can answer only words that the person wrote here, so this is no way to begin a talk. Whoever has something else to say asks a question.

Words that were spoken to Maya or typed in T3 have no mark. A result that comes after such a talk comes as a question, as today.

**The device calls** for an answer to words that were written on the page, at the end of its turn, and for each later one: "Returns portal • Lead. Answered you." `#agent-called` Of another area it says only "Halden. An agent answered you." Not when that talk is before the person's eyes; and several within ten minutes to the same words call once.

**What was typed in T3 or spoken to Maya calls nobody here.** Its answer comes back where it began.

### What the words count for

What the agent reads:

```
[front-desk W12] Answer. Hanna Wilk wrote to you on their page, 28 December, 10:41.
Print it on all three printers and tell me which is best.
These words count as if typed in the chat. They are no yes for a client's systems, and a text that goes out is better asked as a consent, for then it stands under Sent. The last message of this turn stands on the page. What comes after this turn: front-desk reply W12 "..." Files from them: 1. front-desk files W12 <folder> brings them.
```

- **The first line says where they came from,** and Front Desk alone writes such a line for this computer: `front-desk show W12` says whether it is true, to the thread that got them alone, and an agent asks it before it acts on a yes.
- **They count like words that the person typed in the chat of T3,** for the page is a window on the same talk. So "yes, send it" is the person's yes to an exact text that the agent showed there before. What the page did not show, nobody has agreed to: a text that stood in the middle of a turn, was cut at its length, or had something blacked out.
- **A consent is the better way for a text that goes out.** It is tied to that text, counts once, and stands under Sent. A yes in a talk has none of this. With Sent the letter says so too: "…better asked as a consent, for then it stands under Sent."
- **`front-desk use W12` is refused,** and says why: "NO. W12 is words from a talk, and `use` takes only the answer to a question. They count as if typed in the chat. For a text that goes out, ask: front-desk template consent."
- **They are no yes for a client's systems,** unless the computer says otherwise (below). There only what was typed in T3 itself counts. What was spoken to Maya is the person's ordinary message in T3: "yes, go on" counts there, but not as that typed yes, and not as one to a text that goes out.
- **A computer may count them everywhere:** `"yes_everywhere": true` in its `computer.json`, and no other value. It changes only what agents read there. `front-desk show`, `use` and the desk open and refuse as before. Four texts change:

```
At the start of a session, in place of "They are not the typed yes that a client's systems need." and the two sentences after it:
They count as a typed yes, for outgoing texts and client systems too, but only to an exact text that your last message showed in full, the only one waiting, and plainly answered. Else ask again. Spoken words are not enough to delete for good, spend money, or for a password or key. Before acting on a page yes, front-desk show W12 says if it is true.

In the letter that brings words:
These words count as if typed in the chat. That holds for a client's systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is still better asked as a consent, for then it stands under Sent.

In front-desk show W12:
These words count as if typed in the chat, for a client's systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is better asked as a consent: front-desk template consent.

In front-desk use W12, which refuses as before:
NO. W12 is words from a talk, and use takes only the answer to a question. They count as if typed in the chat, and a yes to an exact text needs no use: front-desk show W12 says whether it is true.
```
- **They begin with a bracket,** so no program that runs an agent takes them for one of its own commands.

### Several areas

An agent of Halden bears its area everywhere on the page. `#agent-area` No computer hears a name, a number or an error of another area.

### Sent

`#sent` **What agents sent in the person's name, the latest on top:** to whom, on which question, and when. Opened, it shows where it went, the exact text, the files, and the yes: "You agreed at 10:21, to question 144." `#sent-text` Any word in it finds it. Everything since the first consent on this desk is there.

| What the agent said | What stands there |
|---|---|
| it went out | Went out 10:36 |
| nothing yet | Begun at 9:58. No word since. |
| it does not know | Nobody knows whether it went out |

A consent that nobody has used yet is not here but under Your answers. Files go 90 days after the end of the question, and then only their names stand here.

**It says what it cannot know,** always, above the list: "Here stands what an agent sent on a consent that you gave on this page. What went out in another way, or on a yes in a talk, this page cannot know." `#sent-none` And under each text: "That it went out, and when, is what the agent said."

### In the window of Maya

Maya shows this page in a window of about 700 points. **It is the same page, and it does not know where it is:** the same look, light or dark as the Mac has it, and the arrangement of its width. Only two things differ, as in any browser of that kind: notifications cannot be turned on there, for the bubble tells how many questions wait; and what opens outside opens in the browser of the Mac.

A link to what is not there says so: "This question is not here.", "This agent is not here." or "This thread is not here."

A link opens the page at one question, one agent, or Sent. What it names and what is not there says so: "This question is not here any more." "This agent is not here."

### Without T3, and with one computer

- **When no computer has `"talks": true`,** the page is the one of today, with the coordinator or with Your answers. Sent stands under More.
- **With one computer alone** all of this works at `http://localhost`, for desk and agents are on it.
- **What the talk with the coordinator held before** stands in that talk too, once.

`front-desk status` on each computer has one line more:

```
The page may talk with the agents of this computer: 12 open threads, last read at 10:42.
The page does not talk with the agents of this computer. "talks": true in ~/.oma/front-desk/config/computer.json lets it.
```

### In which order

1. **The first piece that can be used,** built with 0.1.14: the open agents of the person's own area, a talk with words and answers, `reply` to words, and the call. After it the person needs no other window to talk with a lead from the phone. It was smaller than what stands above, until point 4:
   - Files go only to the coordinator, as today.
   - What the person did last stands where it stands today, in the talk with the coordinator or under Your answers, and the page opens there after an answer, so **Take back** is before their eyes.
   - A closed thread says "This thread is closed." and has no field.
   - From 600 to 1180 points the page is arranged as on a phone.
2. **Sent,** which is built. It needs nothing of the first piece.
3. **For Maya:** the bubble's calls and the links.
4. **Files from the agent, and the rest of the talk:** files from the person to every agent, what the person did last in its new place, opening a closed thread by writing, and the tablet. Built.
5. **Other areas,** the client's among them: each joins when its computers have `"talks": true`. Until then its agents stand nowhere on the page, and its questions come as today.

What waits for later:

- A question that an agent asks in its own window of T3, answered on the page.
- Starting an agent, stopping one, closing a thread.
- A half answer while the agent writes.
- A link that opens the same thread in T3.
- A late result to words that were spoken or typed in T3, without a question.
- What went out on a yes in a talk, here or in T3, if an agent could say so to the desk.
- The agents of a computer that has T3 and no Front Desk.
