# Changelog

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
