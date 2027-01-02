# Changelog

## 0.1.29 (2027-01-02)

### Before you upgrade
- The sums of several raises, a job set aside and a fault of Engine Room in itself need Engine Room 0.20.0. With 0.19.0 the page works as in 0.1.28, except that the count of hidden settings stands in "Areas" alone.
- The way back from 0.1.29 leads only to 0.1.28.

### For the agent that updates
- **Why:** the page says what Engine Room 0.20.0 newly tells.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.28 and no older version.
- **Only when:** always. The new things need Engine Room 0.20.0.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- A job that Engine Room has set aside for a fault of its own says so, in its row and in a group of its own.
- When no job begins, or something may be missing, because of a fault in Engine Room, the page says so, with "Copy for an agent".

### Changed
- Several higher limits saved at once ask what they may cost together, and until when the money lasts.
- Engine Room now refuses a change of money whose end was set after the page showed it.
- The count of settings that the page may not show stands only in the form that hides some.

## 0.1.28 (2027-01-02)

### Before you upgrade
- Changing settings needs Engine Room 0.19.0. With an Engine Room before 0.18.0, which has no settings, the card of rented computers says what holds and has no "Change".
- A page of 0.1.27 that is still open cannot change the limits of renting any more. Load it again.
- The way back from 0.1.28 leads only to 0.1.27. There the page "Computers" changes only the number of rented computers and the money for them.

### For the agent that updates
- **Why:** every setting of Engine Room can now be changed on the phone.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.27 and no older version.
- **Only when:** always. Changing settings needs Engine Room 0.19.0.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- "Settings" on the card of each computer and "Areas" at the end of the page "Computers" show the settings that Engine Room lists for them. A setting that Engine Room adds later shows up without a new version of Front Desk.
- "Change" on the card of rented computers shows the settings of renting, with who set each last, until when it holds and a way back to its default.

### Changed
- Any change that lets more be spent asks once more and says what it may cost, as Engine Room reckons it.
- The reason why no computer comes opens the settings that would mend it, each with the lowest value that does.

## 0.1.27 (2027-01-02)

### Before you upgrade
- The way back from 0.1.27 leads only to 0.1.26. There the page "Computers" cannot change how many rented computers there may be or what they may cost, and does not say under the switch why none comes.

### For the agent that updates
- **Why:** the limits of renting can now be set on the phone, and the page says at the switch why no computer comes.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.26 and no older version.
- **Only when:** always. Changing the number of computers needs an Engine Room that says `wanted`. Changing the money needs an Engine Room that already holds a working key of the renting service, as it does once somebody has typed `lease rent limit` at a terminal.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- "Change" on the card of rented computers sets how many there may be, and the money for a day and for a month. A higher limit of money asks once more and says what renting may then cost.
- The card says how many rented computers there may be.
- With renting on and no way for a computer to come, the reason stands under the switch, with "Change" where a setting mends it.

### Changed
- When Engine Room names no day on which the money starts anew, the card says "$41.20 of $60 a month used."

### Fixed
- A project that waited for several reasons had "I am waiting for this" on each of its groups. Now only the first has it.

## 0.1.26 (2027-01-01)

### Before you upgrade
- The way back from 0.1.26 leads only to 0.1.25. There the page "Computers" has no "I am waiting for this", says nothing of a project that keeps off a computer and nothing of the parts of a job.

### For the agent that updates
- **Why:** what changes from day to day about the computers can now be set on the phone, and an agent on a busy computer no longer misses the text at the start of a session.
- **Do:** update the command, the service and the plugin together, in any order of the computers. To go back, install 0.1.25 and no older version.
- **Only when:** always. "I am waiting for this" and a project that keeps off a computer need Engine Room 0.14.0. The parts of a job need 0.15.0.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- "I am waiting for this" on each group of a project in "What waits": its jobs go first for two hours, until this evening or until tomorrow morning. "End it" ends that.
- The card of a computer says which project keeps off it, until when and why, and "End it" lets it back. A group and a job that wait for this reason say it too.
- A job that is cut into parts says how many are done, how many failed or gave no result, how many run, and on which other computers.

### Fixed
- On a busy computer a session could start without the text of Front Desk, because the command got two seconds to answer. It gets seven now, and a command that does not answer in that time is ended.
- A long title of a job was squeezed beside its time. The time now goes under it.

## 0.1.25 (2027-01-01)

### Before you upgrade
- The way back from 0.1.25 leads only to 0.1.24. There the card of rented computers says "This month" for the money of the renting service.

### For the agent that updates
- **Why:** the page "Computers" now says correctly what happens when the money for renting is used up.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.24 and no older version.
- **Only when:** always. The day on which renting goes on needs an Engine Room that says `renews_at`. With an older one the page names no day.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Changed
- The card of rented computers says "$41.20 of $60 used." in place of "This month $41.20 of $60.", for the renting service's month is not the calendar's.
- The page names the day on which that money starts anew, when Engine Room says it.

### Fixed
- With the money used up, the page promised a question about a higher limit, which never came.
- The page could say that the money for renting ends soon when it was already used up.

## 0.1.24 (2027-01-01)

### Before you upgrade
- The way back from 0.1.24 leads only to 0.1.23. There the page "Computers" cannot set how many cores jobs may take.

### For the agent that updates
- **Why:** the page "Computers" can now give jobs more or fewer cores on a computer for a time.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.23 and no older version.
- **Only when:** always. Setting the cores needs Engine Room 0.11.0. With an older one the page works as before.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- The card of a computer offers "Give jobs more cores" or "Give jobs fewer cores" for an hour, until this evening, tomorrow morning or a day you choose, and "End it" ends it earlier.

### Changed
- "You can change that." stands only for whoever may change something on the page.
- When renting is at its limit of computers, the page says "as many are here as may be at once".

### Fixed
- A card said "Jobs 1, at most 0" while a job still ran where jobs may have no cores.
- When the command was slow at the start of a session, the agent was told to write to you about it.

## 0.1.23 (2026-12-31)

### Before you upgrade
- The way back from 0.1.23 leads only to 0.1.22. There the page of the computers has its old form, without "Pause all" and "Resume all".

### For the agent that updates
- **Why:** the page of the computers now says first whether all is well, and can pause all of them at once.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.22 and no older version.
- **Only when:** always. "Pause all", what waits in groups and "Today" need Engine Room 0.11.0. With an older one the page works as before.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- The page "Computers" begins with how all computers stand, how many jobs wait and since when.
- "Pause all" and "Resume all". Running work finishes, and nothing new starts.
- Waiting jobs stand in groups by project, each with one reason.
- "Today" says how many jobs ran, of which projects, and whether that is more than usual.
- Rented computers show what they cost an hour, and by whom and since when renting was switched.
- A computer says when its settings give jobs no cores, and until when.

### Changed
- The bar of a computer shows jobs, other work and free cores. With an Engine Room that tells less, it shows used and free cores.
- The number in use is the median of the last minute, so it no longer jumps.
- A silent or sleeping computer is one line below the others.
- Parts of the new page appear only once your Engine Room tells what they need.

## 0.1.22 (2026-12-31)

### Before you upgrade
- The way back from 0.1.22 leads only to 0.1.21. There the bar shows only the work beside the jobs of Engine Room again.

### For the agent that updates
- **Why:** the bar of a computer said little work where the computer was full.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.21 and no older version.
- **Only when:** always.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Fixed
- The bar of a computer showed only the work beside the jobs of Engine Room, so a full computer could say "2% busy". It now shows how many cores are really in use. Until your Engine Room tells that number, there is no bar.

## 0.1.21 (2026-12-31)

### Before you upgrade
- The way back from 0.1.21 leads only to 0.1.20. There `"yes_everywhere"` in `computer.json` does nothing, and `front-desk status` warns that it does not know the word.

### For the agent that updates
- **Why:** a computer can now tell its agents that your words from the page and from Maya are a yes.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.20 and no older version.
- **Only when:** always for the update. Write `"yes_everywhere": true` into a `computer.json` only when its owner asks for it.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- `"yes_everywhere": true` in `computer.json` tells the agents of that computer that your words from the page and from Maya are a yes, for a client's systems and for a text that goes out: only to one exact text shown just before, and never spoken words for deleting for good, for spending money, or for a password or a key. `front-desk use` and the desk allow and refuse what they did before. Without the word nothing changes.

### Fixed
- One call without the address of its device made `front-desk status` say "The page did not open" until a call with an address came. It now stops saying so ten minutes after the last such call.

## 0.1.20 (2026-12-29)

### Before you upgrade
- `front-desk reply <number> "..."` now needs `--waits` or `--settled`. Without one it sends nothing. A script that calls it has to say which. Words with a mark such as W12 take neither.
- A desk of 0.1.19 refuses `--settled`, so update the desk first.
- The way back from 0.1.20 leads only to 0.1.19. There a question that was settled or closed with "Nothing more to say" waits for you again.

### For the agent that updates
- **Why:** an answer of an agent no longer has to bring the question back.
- **Do:** update the desk first, then the other computers. To go back, install 0.1.19 and no older version.
- **Only when:** always.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- The agent that asked, or the coordinator of its area, can say that nothing is left to answer, with `--settled`. The question stays over, your device calls once, and the call opens the question with the agent's words.
- A question that waits again after an agent's reply has the button "Nothing more to say". It keeps your last answer and tells the agent.

## 0.1.19 (2026-12-29)

### Before you upgrade
- The way back from 0.1.19 leads only to 0.1.18. There the page shows no agent of another area and nothing that was said to one, and files that you sent to such an agent are deleted from the desk.
- A computer of another area that already has `"talks": true` in its `computer.json` shows its agents on the page after the upgrade. Take the word out first if you do not want that.

### For the agent that updates
- **Why:** the page shows the agents of your other areas.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.18 and no older version.
- **Only when:** always for the update. For the agents of another area, `"talks": true` in the `computer.json` of each of its computers.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- You can talk with the agents of your other areas, once their computers have `"talks": true`. Each bears the name of its area. The call on your device says only that name.
- The list for a program beside the page names the area of each agent.

### Fixed
- An alarm now reaches a phone that saves power at once.
- On a tablet, the button "Tell the coordinator" of an opened alarm now stands below its text.

## 0.1.18 (2026-12-29)

### Before you upgrade
- The way back from 0.1.18 leads only to 0.1.17.
- Front Desk now calls your devices at any hour. To keep them quiet at night, use the night mode of the phone or computer.

### For the agent that updates
- **Why:** the silence from 23:00 to 7:00 is gone, for a phone and a computer have a night mode of their own.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.17 and no older version.
- **Only when:** always for the update. Nothing has to be written into a config file.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Changed
- A call that waited for 7:00 now goes at once: a question that is not urgent, a reply beside an answer, an answer of an agent in a talk, and an alarm.
- `front-desk alarm` no longer needs `--night`. A script that still types it works as before.

### Fixed
- The bar at the top now begins and ends where what stands below it does. On a wide window with no question open, "More" stood in the middle of the window, above a list that went over all of it. On a tablet the bar was wider than the page below.

## 0.1.17 (2026-12-29)

### Before you upgrade
- The way back from 0.1.17 leads only to 0.1.16.

### For the agent that updates
- **Why:** files go both ways in a talk with an agent, writing opens a closed thread again, and the page has an arrangement for tablets.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.16 and no older version.
- **Only when:** always for the update. Nothing has to be written into a config file.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- You can add files to what you write to any agent, not only to the coordinator. A picture shows itself in the talk.
- An agent can send you files with a later answer: `front-desk reply W12 "..." --file <path>`. They stand under its words with "Look".
- Writing to a closed thread opens it again, once its computer runs this version. An archived thread does not open this way, nor one whose place another thread took.
- From 600 to 1180 points the page has its own arrangement: the question above, the agents below, and a talk or a sent text on the whole screen.

### Changed
- What you did last, an answer or "not now", stands above the agents with "Take back", and the page opens there after an answer. It no longer stands in the talk with the coordinator.

## 0.1.16 (2026-12-28)

### Before you upgrade
- The way back from 0.1.16 leads only to 0.1.15.

### For the agent that updates
- **Why:** a program beside the page can ask what waits, answer a question and list your agents, and a link can open a talk or Sent.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.15 and no older version.
- **Only when:** always for the update. Nothing has to be written into a config file.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- A program beside the page can show which questions wait for you. It can answer one that needs a single choice or your own words, and you can take that answer back for ten seconds. Consents, steps, questions with files and whatever cannot be undone are answered on the page.
- Such a program can list your agents in the order of the page. The list holds no message of a talk.
- A link that ends in `#agent/<environment>/<thread>` opens the talk with that agent, and one that ends in `#sent` opens Sent.

### Fixed
- A link to a question that is not there opened nothing and gave no reason. The page now says that the question is not here.

## 0.1.15 (2026-12-28)

### Before you upgrade
- The way back from 0.1.15 leads only to 0.1.14.

### For the agent that updates
- **Why:** the page shows what agents sent on the person's consent, under Sent.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.14 and no older version.
- **Only when:** always for the update. Nothing has to be written into a config file.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- The page has Sent. It lists what agents sent on your consent, the latest on top, also from consents you gave before this version. Open one to see where it went, the exact text, its files and your yes. You can search it by any word. Where the page talks with agents, Sent is a tab beside Agents. Elsewhere it stands under More.
- Sent says what it cannot know. It does not show what went out in another way, or on a yes in a talk. That something went out, and when, is what the agent said.

### Changed
- The note an agent gets with your words now says that a text sent on a consent stands under Sent.

## 0.1.14 (2026-12-28)

### Before you upgrade
- The way back from 0.1.14 leads only to 0.1.13.
- `front-desk status` prints one more line. It says whether the page may talk with the agents of this computer. A script that compares the whole output has to expect it.
- Words that you write to the coordinator on the page now count as if you typed them in the chat. So "yes, send it" agrees to an exact text that the agent showed you there before. They are still no yes for a client's systems.

### For the agent that updates
- **Why:** the page can talk with agents, and words written there now count like words typed in the chat.
- **Do:** update the command and the service together, in any order of the computers. To go back, install 0.1.13 and no older version. Words to an agent that still wait when a computer goes back are not delivered by it. Let a script of your own that reads `front-desk status` expect the new line.
- **Only when:** always for the update. Nothing of the list of agents and the talks shows until a computer has `"talks": true` in `~/.oma/front-desk/config/computer.json`. Write it only when the person asked for it, after that computer and the desk have 0.1.14.
- **Before you write `"talks": true`:** tell the person what it opens. Whoever reaches the page can then give orders to the agents of that computer and read what they answer. Put every computer on which only agents work into `no_page_for` in `desk.json`.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0. Its new line says whether the page talks with the agents of that computer.

### Added
- With `"talks": true`, the page opens on the list of your agents in the groups of T3. You can talk with any of them: your words go into its thread in T3, and its answer comes back to the page. In this version the page lists the open threads of your own area.
- A device calls when an agent has answered words that you wrote on the page, never at night.
- With `"talks": true`, an agent can add an answer after its turn has ended, with `front-desk reply W12 "…"`. It is reminded once when the result of work that it gave away comes back and it has not told you.

## 0.1.13 (2026-12-28)

### Changed
- A question that was withdrawn or settled in a chat says when.

### Fixed
- Touching the notification of a question that was already over did nothing, or showed another question. The question now opens with its text, and above it how it ended and why.

## 0.1.12 (2026-12-28)

### Changed
- When a project answers you beside your answer, your devices call once, never at night. Answers to one question within ten minutes of the first one call once.
- When your answer is in words, the agent is told that you wait to hear what comes next, and to tell you on the page.

### Fixed
- When a project withdrew a question that you had answered in words, or that it had answered you about, the page gave you no reason unless the question was open. The reason now stands above the talk for a day, or until you touch it.

## 0.1.11 (2026-12-28)

### Before you upgrade
- `front-desk setup` prints one more line, the last one: `Changed: yes` or `Changed: no`. A script that compares its whole output has to expect it.

### For the agent that updates
- **Why:** the answer of `front-desk setup` has one more line.
- **Do:** let a script of your own that reads that answer expect the line. Update the command and the service together, in any order of the computers.
- **Only when:** a script of yours reads what `front-desk setup` prints.
- **Restarts:** the service on each computer.
- **Check:** `front-desk status` ends with 0.

### Added
- `front-desk setup` writes who must not see the page: `--no-page-for <address>…`, or `--no-page-for nobody`. It adds addresses, and with `--exactly` the list is what the line says.
- `front-desk status --json` gives a program what `status` says.
- In `front-desk answers --json`, words to the coordinator name their area in `to.area`.
- The log of the service says which calls took the desk longer than two seconds.

### Changed
- Before a command says that the desk does not answer, it asks a second time whether the desk is up. Each try has five seconds. The start of a session asks once.

## 0.1.10 (2026-12-28)

### Before you upgrade
- The files of Front Desk on a computer move from `~/.config/front-desk` to `~/.oma/front-desk`. The service moves them when it starts. A script of yours that reads the old place has to look at both places.
- After the move nobody goes back to 0.1.8. The way back leads to 0.1.9.

### For the agent that updates
- **Why:** the files of a computer move from `~/.config/front-desk` to `~/.oma/front-desk`.
- **Do:** before the update, let every script of your own that reads the old place look at both, and none write there. Update the command and the service together, in any order of the computers. To go back, install 0.1.9: it finds everything.
- **Only when:** Front Desk 0.1.9 or older runs there.
- **Restarts:** the service on each computer. It moves the files.
- **Check:** the log of the service says that the files lie in `~/.oma/front-desk`, and `front-desk status` ends with 0.

### Changed
- `computer.json` and `wording.json` lie in `~/.oma/front-desk/config`, and all else that a computer keeps in `~/.oma/front-desk/data/computer`. A file at the old place says where they are. The folder of the desk stays where the start of the service names it.

### Fixed
- `front-desk go-back` into `~/.oma/front-desk/data/desk` made no desk on a new computer, for the folder above it was not there.
- After some answers `front-desk show` said that the desk and the program are of different versions. Such an answer is shown now, also when the desk took it before the update.

## 0.1.9 (2026-12-28)

### Before you upgrade
- Front Desk has no login any more. Whoever reaches the page can read every question and answer it, a program too. Keep it in a private network that one person uses, and never open it to the internet.
- A desk with several areas needs the list `no_page_for` in `desk.json`. It names the computers that must not see the page, by their addresses in the network. Until the list is there, the page opens for nobody. A desk with one area needs none.
- With that list, the web server in front of the desk has to write the address of the device into `X-Forwarded-For`. Caddy does so by itself.
- `front-desk trust`, `distrust`, `first-key` and `doubts` are gone, and so is `--keys` of `front-desk go-back`. A script that asked `front-desk doubts` whether all is well asks `front-desk status`. There are no doubtful answers any more, for nothing is signed.
- `front-desk answers --json` keeps its form. In a new answer `proof.signed` is `null`. `here` and `keys` are always `null`.

### For the agent that updates
- **Why:** the page of 0.1.9 opens without a key, and a computer on 0.1.8 does not take an answer without a signature.
- **Do:** update every computer without the desk first, in any order, and the one with the desk last. With several areas, write `"no_page_for"` into `desk.json` together with that last update, not earlier: 0.1.8 does not start with it. Name each address of a computer, IPv4 and IPv6, or write `[]` when every computer may see the page.
- **Only when:** Front Desk 0.1.8 or older runs there.
- **Restarts:** the service on each computer, after its update.
- **Check:** `front-desk status` ends with 0 on every computer. The page opens on the person's phone at once. On a computer in the list it opens nothing.

### Added
- `front-desk setup` takes a computer of a second area, when its line names the area: `--computer "Mill=<key>@Halden"`. The computers of one area learn nothing of the other.
- `front-desk setup` can be typed again. The same line changes nothing and ends with 0. A line that says something else than the file changes nothing without `--exactly`.

### Changed
- The page opens at once. An answer is a click, and so is a consent: "Agree and send". A consent is still for exactly the text on the page and is used once.
- Answers and consents given before the update still count.
- Agents ask on the page. In the chat they ask only about a matter that the person began there.

### Fixed
- When two programs wrote down something at the same moment, one of the two lines could be lost.
