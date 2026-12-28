# The signed answer

The exact form of what a person signs, for the page that signs and for every computer that checks. The desk checks an answer, and so does each computer that is about to act on it, with the same file, `src/people/domain/signed-checker.mjs`. That file needs only Node, no clock and no network, and other programs may take it as it stands. `test/saved/people/signed/2.json` holds good and bad examples of everything below.

## 1. The four signed texts

Each is one object. Every field is there, and `null` stands where there is nothing. No text is empty. A text with a field missing or a field more is `unreadable`; a newer `form` is `unknown-form` (part 6).

**An answer, `front-desk says 1`**

| Field | Holds |
|---|---|
| `form` | `"front-desk says 1"` |
| `desk` | the name of the desk that asked, as it stands in the settings of that desk |
| `area` | the area that the question belongs to, as the desk names it, or `null` in what a person hands to the desk itself, such as words to the coordinator |
| `item` | the number of the question at that desk, as text |
| `kind` | the kind of the question: `decision`, `consent` or `steps` |
| `print` | the print of the question as it stood on the screen: `1:` and 64 small hex digits, see below |
| `pick` | a number from 1, or `null`. With a decision it is the number of the option. With a consent 1 agrees and 2 does not. With steps 1 says that they are done |
| `agreed` | when a consent is given, the sum of all that goes out, 64 small hex digits, see below; with every other answer `null` |
| `words` | the exact words, or `null` |
| `files` | a list, `[]` when empty. Each file is `{ sha256, bytes, type, name, says }`: `sha256` in 64 small hex digits, `says` a text or `null`. A file whose kind the browser does not know has the type `application/octet-stream` |
| `person` | the name as in the list of keys (part 5), letter for letter |
| `key` | the id of the passkey, also when a session signs |
| `at` | the moment of the answer |

An answer has a pick, words or a file. One with none of the three says nothing and is `unreadable`. Words without a pick choose nothing, agree to nothing and say of no step that it is done. Putting a question off and taking an answer back are no answers and are not signed.

**The print** is `1:` and the SHA-256 of the canonical list `[desk, area, item, project, kind, since, shown]`, where `shown` is the whole question as it was asked, with the sum of each file. Two things that the page says beside it stay out: for whom it waits, and whose agent asks. The page works it out from what it draws, so it names what the person saw. Desk, page and command make it with the same function, `printOf` in `src/shared/both/signed.js`.

**The area** stands in the text and in the print, so a question that somebody moves to another area takes no answer with it.

**A consent** is a question of the kind `consent`. The pick 1 agrees and carries `agreed`. The pick 2 refuses and carries none. **Both take a finger**; in a session they are `finger-needed`. Words without a pick may be signed in a session. A pick 1 without `agreed`, or `agreed` beside anything else, is `unreadable`.

**All that goes out, `front-desk sends 1`.** `agreed` is the SHA-256 of this canonical text, which is not kept anywhere:

| Field | Holds |
|---|---|
| `form` | `"front-desk sends 1"` |
| `text` | the exact text, as it stood on the page |
| `place` | where it goes, in the words of the question |
| `to` | whom it goes to, in the words of the question |
| `files` | the SHA-256 of each file that goes out with it, sorted (`sort()` in JavaScript); `[]` without files. A file that goes twice stands twice. One that was only there to be looked at does not stand here |

So any computer can hold what is about to go out against what was agreed to, without the question: another word, recipient or file gives another sum. The name of a file is not in the sum, only in the print. `agreedOf({ text, place, to, files })` in the checker works it out, takes the files in any order, and says `unreadable` to an empty field, a missing one or one more.

The text is taken as UTF-8. The desk accepts no text to agree to that holds a carriage return or ends with a space or a line break; so a text from a file is compared after one line break at its end is left off. Place and recipient are compared letter for letter. **The sum says what was agreed to, and not where it really went:** whoever sends has to use that place and that recipient.

The checker sees no question. So the desk refuses an answer whose `agreed` is not the sum of what its question shows, and whoever acts compares it once more.

**The opening of a session, `front-desk opens 1`:** `form`, `person`, `key` (the id of the passkey), `session` (the public key of the session, the same characters as `session.public` in part 2), `from`, `until`.

**A key that vouches, `front-desk key 1`:** `form`, `person`, `key` (the id of the new key), `public` (SHA-256 of the DER bytes of its public key, 64 small hex digits), `site` and `pages` (exactly as in the entry, the pages in the same order), `by` (the id of the key that vouches), `at`. This is `vouched` without `signed`. A new address therefore needs a new finger.

**The end of a key, `front-desk end 1`:** `form`, `person`, `key` (the id of the key that ends), `by` (the id of the key that signs), `at`. It names no desk and no computer: one finger ends the key everywhere, also on a computer that hears of it later. `by` may be `key` itself, for one key from a cloud lies on several devices.

**A moment** is UTC with whole seconds, `2031-03-10T09:12:41Z`, always 20 characters, and one that exists: no 30 February, no hour 24, no second 60. `at` and the hours of a session are written by the page, and the page reckons them from the hour that the desk told it last, not from the clock of the phone. They are wrong only when the clock of the phone was moved since then, or when the page was opened without a network. What happens then stands at the end of part 6.

## 2. `signed`

```json
{ "key": "…",
  "proof": { "authenticatorData": "…", "clientDataJSON": "…", "signature": "…" },
  "session": null }
```

| Field | Holds | Encoding |
|---|---|---|
| `key` | id of the passkey, `credential.id` | base64url |
| `proof.authenticatorData` | the bytes as the browser gave them, at least 37 | base64url |
| `proof.clientDataJSON` | the same, never written anew | base64url |
| `proof.signature` | the signature of the passkey: DER for P-256, the plain bytes for RSA | base64url |
| `session` | `null` for a finger; for a session the object below | |
| `session.public` | the public key of the session: a point on the curve P-256, 65 bytes, the first one 4 (`exportKey('raw')`) | base64url |
| `session.from`, `session.until` | as in the opening | moment |
| `session.signature` | 64 bytes, r and s, as WebCrypto gives them; not DER | base64url |

No field may be missing, and no value is empty. **base64url** is without `=`, and only the spelling an encoder would give counts: decoded and encoded again, it must be the same characters.

- **Finger:** `session` is `null`, and `proof` signs the answer, or `vouched` or `ended` without `signed`.
- **Session:** `proof` signs the opening, and `session.signature` signs the answer: ECDSA P-256 with SHA-256 over the bytes of its canonical text.

The signed texts are not kept. The checker builds them from the entry, with `key` out of `signed` and form 1. `signed` holds no number, so a later form has to write its own there.

**A letter** carries an answer to the computer that asked. In it stands `{ "text": { … }, "signed": { … } }`, with `text` the answer of part 1. A computer acts on what stands in `text`, never on words beside it.

## 3. Canonical JSON

RFC 8785, cut down to what we use. No space or line break stands outside a text. The fields of every object, also of inner ones, are sorted by name, by UTF-16 units (`sort()` in JavaScript). Lists keep their order. A number is whole, from 0 to 9007199254740991, written in plain digits; any other number is refused, also minus nought. `null`, `true` and `false` are written so. In a text only these are escaped: `"` and `\` with a backslash; backspace, tab, line feed, form feed and carriage return as `\b \t \n \f \r`; every other character below U+0020 as `\u00xx` with small hex digits. Everything else stands as itself, also `/`, U+007F and all letters outside ASCII. Nothing is normalized: an accented letter written as one character or as two gives two different texts. A broken surrogate, in a text or in a name, is refused before anything is signed. The result is turned into bytes as UTF-8, without a mark at the beginning.

Whoever checks says `unreadable` to a value that is refused here. It looks at values as `JSON.parse` gives them: `1.0` in a file is the number 1, and of a name that stands twice in one object the last one counts.

## 4. The challenge

The challenge is the SHA-256 of the canonical bytes, 32 bytes, given to `navigator.credentials.get`. In `clientDataJSON` it stands as base64url and is compared as text. The passkey signs `authenticatorData` followed by the SHA-256 of the bytes of `clientDataJSON`. The page asks with `userVerification: "required"` and `rpId` equal to `site`.

## 5. Public keys

Every computer that checks has its own list of keys. The checker gets it as `{ "people": [{ "name", "keys": [entry, …] }] }`. How a computer comes to its list, and why nobody can hand it a key, stands in `docs/architecture.md`. Each key is one entry. All its fields but `vouched` and `ended` are always there:

| Field | Holds |
|---|---|
| `id` | the id of the passkey, in base64url |
| `public` | the key as SubjectPublicKeyInfo in DER, in base64url: what `getPublicKey()` gives in the browser |
| `site` | the name the passkey belongs to, without a port (`example.com`) |
| `pages` | a list of at least one origin (`https://desk.example.com:8443`) |
| `from` | the moment the key was made. An entry written anew keeps it. No signature and no digits cover it: a computer has it from its desk |
| `until` | `null`, or the moment at which this list ended the key. In what a computer hands to another program the signed moment stands there when that is earlier |
| `vouched` | the text of `front-desk key 1` with `signed` beside its fields. A first key has no such field; it is never `null` |
| `ended` | who ended the key. It is there exactly when `until` is not `null`, and is never `null` itself |

`ended` has one of two shapes:

- **With a finger:** the text of `front-desk end 1` with `signed` beside its fields, like `vouched`.
- **On the person's word:** `{ "words", "at", "on" }`: the exact words, the moment, and the name of the computer where it was written down. It has no `form` and no `signed`, so nobody can take it for the person's signature.

**`until` alone ends a key.** The checker of an answer does not look at `ended`, only at `until`, and never says `good` once it is not `null` (part 6, checks 18 and 19). A bad, missing or newer `ended` brings no key back and makes no old answer unreadable. `front-desk status` tells of a bad `ended`, and the key stays ended. An entry without `ended` that has an `until` has ended too.

**The list never goes into a repository or a message.** It holds a person's words and the names of computers beside the addresses of the pages.

`site` and `pages` are spelled as a browser spells them, also in `vouched`: small letters, no slash at the end, the port only when it is not the usual one. Any other spelling is `unreadable`. Whether `site` fits the pages is not checked, for the browser sees to it.

**The kind of the key decides the algorithm;** no field names it. The kind is read from the DER itself, so the word does not depend on what a library knows.

| Key | |
|---|---|
| P-256, long form, exactly 91 bytes | allowed: ECDSA with SHA-256 |
| RSA from 2048 bits | allowed: PKCS #1 v1.5 with SHA-256, for Windows Hello |
| everything else: Ed25519, other curves, shorter RSA | `refused-algorithm` |

`refused-algorithm` is only for a key of another kind, a curve with another name, or an RSA key that is too short. `unreadable` are bytes that are no key and an allowed key in another spelling: a short point, a point off the curve, any curve with its numbers written out in place of its name. The DER is exactly as an encoder writes it: a SEQUENCE over all the bytes, in it the SEQUENCE that begins with the name of the kind, and one BIT STRING, every length in its shortest form and nothing after it. This much is looked at in a key of any kind, before the kind itself.

The page offers `-7` and `-257` when a key is made. A session is always P-256.

### The 20 digits of a first key

They are made from the canonical text `{ "form": "front-desk digits 1", "key", "public", "site", "pages" }`, with the fields as in `front-desk key 1`. They name no person: whoever types them says whose key it is. Its SHA-256, all 32 bytes, is read as one whole number, the first byte the highest. The digits are its remainder after division by 10^20, with noughts in front up to 20. They are shown in five groups of four, `3447 7640 7652 7131 4412`; typed, the spaces may be missing. An entry that is `unreadable`, `refused-algorithm` or `id-taken` (part 6) gets that word and no digits.

Whoever compares the digits of a first key takes `site` and `pages` with it, and a computer that has seen them once treats any other as a first key again. This holds only because the digits cover both: digits of the public key alone would stay the same when somebody adds a page.

## 6. What is checked, in this order

The first check that fails gives the word. 

| | Check | Word |
|---|---|---|
| 0 | `form` is `front-desk says` with the number 1, not another. Nothing else is looked at, not even whether `signed` is there | `unknown-form` |
| 1 | form of the text and of `signed`, as in parts 1 and 2, with the point of a session | `unreadable` |
| 2 | `key` in the text is `key` in `signed` | `mismatch` |
| 3 | `session` is `null`, when `agreed` is not or when a consent has a pick | `finger-needed` |
| 4 | the person has this key among the keys that count | `unknown-key` |
| 5 | the entry of the key has every field of part 5, each spelled as said there, and no other. `ended` is not looked at | `unreadable` |
| 6 | its public key, part 5 | `unreadable` or `refused-algorithm` |
| 7 | `clientDataJSON` is UTF-8 and a JSON object, not a list. A mark at its beginning is passed over | `unreadable` |
| 8 | its `type` is `webauthn.get` | `wrong-kind` |
| 9 | its `challenge` is that of the text | `other-text` |
| 10 | its `origin` is one of the key's `pages`, character for character; `crossOrigin` is absent or `false`, not `null` | `wrong-page` |
| 11 | the first 32 bytes of `authenticatorData` are the SHA-256 of `site` | `wrong-site` |
| 12 | presence (bit 1) and verification (bit 4) are both set | `not-verified` |
| 13 | the signature of the passkey | `wrong-signature` |

A person's name and the id of a key each stand once in the list. When the name in the text or the id in `signed` stands there twice, also under two people, check 4 says `unreadable`: nobody can tell which one is meant.

For a session, checks 9 to 13 are about its opening. Then:

| | Check | Word |
|---|---|---|
| 14 | `until` is at most 7200 seconds after `from` | `session-too-long` |
| 15 | `at` lies between `from` and `until`; both ends count. In a session that ends before it begins no moment does | `outside-session` |
| 16 | the signature of the session | `wrong-session-signature` |

Last come the two dates of the key. They are looked at only when everything above holds, so each of these three words also says that the signature is genuine:

| | Check | Word |
|---|---|---|
| 17 | `at` is not more than 60 seconds before the `from` of the key | `before-key` |
| 18 | `until` is `null`, or a moment that `at` does not pass by more than 60 seconds. An `until` that is no moment fails here | `after-end` |
| 19 | `until` is `null` | `key-ended` |

The 60 seconds are those that the desk allows too: the hour on a page lags by as long as the last word of the desk was on its way. Checks 17 to 19 are for answers alone. Whoever checks a vouching or an ending asks first whether the key in `by` counts.

**Another program acts on `good` alone.** The programs of Front Desk hand over only keys that count, and what they do with `before-key` stands at the end of this part. `key-ended` says that the answer names an hour at which the key still counted, or at most 60 seconds after, and not that it was given then: whoever holds an ended key can write an earlier hour. An archive may take it knowingly, when it saw the very same signed words while the key still counted.

**The checker answers** with the word and, for `good`, `before-key`, `after-end` and `key-ended`, also with the strength (`finger` or `session`) and the page (`origin`). The checker itself asks a finger only for a consent. Every pick at a question that cannot be undone needs one too. The desk asks for it, and so does whoever acts, for the checker says the strength.

**A new key** (`vouched`) is checked so. "Keys that count" are those that counted before it.

| | Check | Word |
|---|---|---|
| 0 | `form` in `vouched`, if there is one, is `front-desk key` with the number 1, not another | `unknown-form` |
| 1 | form of the entry, part 5, and of `vouched` | `unreadable` |
| 2 | public key of the new key, part 5 | `unreadable` or `refused-algorithm` |
| 3 | its id stands in no other entry of the list: not under the same person, not under another, and not in an entry that has ended | `id-taken` |
| 4 | there is a `vouched` | `not-vouched`: a first key, which waits for its 20 digits |
| 5 | `person`, `key`, `public`, `site` and `pages` fit the entry it stands beside, `by` is `signed.key` | `mismatch` |
| 6 | `by` is not the new key itself | `unknown-key` |
| 7 | `session` is `null` | `finger-needed` |
| 8 | checks 4 to 13 above, for the key in `by` | the same words |

An entry with the same id is no other entry, but this one written anew, when three things hold: it stands under the same person, it has the same `public`, and it has not ended or has the same `until`. When the id stands twice already, it is taken.

**An address is changed** by writing the entry anew in its place, with the same id and public key and the new `pages`. Another key of the person vouches for it. **A first key changes its address by new digits alone:** it stays without `vouched` and is compared again on each computer. If a key that it once vouched for vouched for it, the two would hold each other up, and a computer that reads the list for the first time would find no first key.

**Only addresses at which the person may still sign stand in `pages`.** One that is given up goes out of every entry: whoever can open it later could collect a finger there, and it would count. From then on whatever was signed there is `wrong-page`. So each key gets its new entry vouched for at an address that stays, an answer that still waits is given again, and what a computer has already found good stays good there (below). An ending that was signed at the old address is handed to every computer first.

**The end of a key** is checked so, before it is written:

| | Check | Word |
|---|---|---|
| 0 | `form` is `front-desk end` with the number 1, not another | `unknown-form` |
| 1 | form of the text and of `signed`, parts 1 and 2 | `unreadable` |
| 2 | `person` is the one whose key is to end, `by` is `signed.key` | `mismatch` |
| 3 | the person has the key that ends, in the whole list. Of its entry only `id` and `until` are looked at, so a key vouched for in a newer form can be ended too | `unknown-key`, or `unreadable` when the id stands twice or `until` is missing |
| 4 | its `until` is `null` | `already-ended` |
| 5 | `session` is `null` | `finger-needed` |
| 6 | `by` is among the person's keys that count, with an entry as in part 5 | `unknown-key` or `unreadable` |
| 7 | another key of the person counts, beside the one that ends | `last-key` |
| 8 | checks 6 to 13 of an answer, for the key in `by` | the same words |

The last key that counts ends only on the person's word.

**What an ending could be misused for.** Used again, it is `already-ended`: an ended id never comes back, so `at` needs no window and nothing is worked out from it. For another person or key it is `mismatch`. As an answer or a vouching it is `unreadable`, and its signature under one of them is `other-text`. Two things stay. Whoever holds one key that counts can end all the others, and a changed page can collect an ending and use it later. Neither brings a key in or signs an answer. Against both helps the person's word, written down on the computer itself, which ends also the last key; then the person adds a new one.

**`ended` in an entry** is read afterwards, to say who ended the key. The word is about `ended` alone; the key stays ended whatever it is.

| | Check | Word |
|---|---|---|
| 0 | form of the entry, part 5, with no `ended` beside an `until` of `null` | `unreadable` |
| 1 | `form` in `ended`, if there is one, is `front-desk end` with the number 1, not another | `unknown-form` |
| 2 | `ended` is there and does not hold the person's words | `not-signed` |
| 3 | form of the text and of `signed` | `unreadable` |
| 4 | `person` and `key` fit the entry, `by` is `signed.key` | `mismatch` |
| 5 | `session` is `null` | `finger-needed` |
| 6 | checks 4 to 13 of an answer, for the key in `by`, which may have ended since | the same words |

### A newer form

A page may get its update before a computer that asks. So `form` is looked at before everything else, also before unknown fields. It is `unknown-form` when it is exactly the name that belongs there, one space and a whole number from 1, of any length, without a nought in front, and the checker does not know that number: `front-desk says 2` for an answer, `front-desk key 2` in `vouched`, `front-desk end 2` for the end of a key. Everything else that is wrong with `form` is `unreadable`: another name, also one that belongs elsewhere, `front-desk says 02`, no form.

- **An answer.** A computer that gets one says `unknown-form` and does not act on it. The program there has to be updated first; the letter stays and is checked again.
- **The opening of a session** has no `form` in `signed`, so a checker cannot see its number. `front-desk says 1` always goes with `front-desk opens 1`. A new form of the opening therefore comes only with a new number of the answer, and then the answer is `unknown-form`. A newer opening under an answer of form 1 is `other-text`: a fault of the page.
- **A key that vouches.** The key does not count on that computer until its program has the update, and an answer signed with it is `unknown-key` there until then. The other keys count as before.
- **The end of a key.** A newer text is refused and nothing is written. In an entry that has ended, a newer `ended` changes nothing: the key is ended.

**What stays outside the checker:** which keys count (first keys, the signature in `vouched`), whether `at` is still to come, whether the answer is about this question and not older than it, whether it is newer than the last one, and doubts about the page.

**What the caller hands over:**

- **For an answer,** only the keys that count, so an ended key is `unknown-key`. Every program of Front Desk does so. An archive that wants to hear `key-ended` hands over one entry at a time, for an id that stands twice is `unreadable`. Under an entry whose address was given up the checker may say `good`, for it cannot see that; the archive takes that as it takes `key-ended`. A key whose `vouched` has a newer form is left out too; one left in is `unreadable`.
- **For a new key and for the digits,** the whole list, with the keys that have ended. From a shorter one the checker cannot see that an id is taken. It then cannot tell either whether the key in `by` counts, so the caller asks that first.
- **For the end of a key,** two lists: the whole list, and the same with only the keys that count. From the first alone the checker cannot see the last key, for a key that has not ended may still wait for its digits. In the examples the second list is `counting`.
- **For `ended` in an entry,** the whole list.

**What falls to whoever writes the list:** the checker sees no history. So an entry that has ended is never written over and never taken out, or the key of a lost phone could come back. An entry written anew takes the place of the old one and never stands beside it. A first key never gets a `vouched`. When a key ends, `until` and `ended` are written together, in the entry as it stands. `until` is the moment of the writing, never something from the text. Both lists are made from the newest state just before the writing, and again when another one came between. Otherwise two keys that end each other at the same time would both go, and none would be left.

**An answer that was found good once stays good on that computer.** The computer writes down the mark of the answer and the SHA-256 of its canonical text. When the key ends later, or gives up the address at which it signed, that note answers in place of the checker, for this very text alone. An answer that comes there for the first time after the end is `unknown-key`. Only the key and its address are settled by the note: a page that differed and a later answer count as before.

**An hour that cannot be right.** The desk refuses an answer while the person still has the page before them, and the page says why.

| `at` | The desk | Allowed |
|---|---|---|
| is still to come | refuses | 60 seconds ahead of the desk |
| is before the key was made (`before-key`) | refuses, unless the desk's own hour is before it too | 60 seconds |
| is before the question was asked, its `since` | refuses, unless the desk's own hour is before it too | 60 seconds |
| is before any other answer to the same question that the desk took, whatever its wording, also one that was taken back | refuses | nothing, for a computer allows nothing either |

- **The desk's own hour** may be earlier than `from` or `since` when its clock was set back, or when somebody typed a `from` by hand. Then those say nothing about the person, and nobody could answer until the clock had caught up. The last row has no such exception: a computer would not take that answer either.
- **The person** reads that the hour was wrong and that nothing was done, and answers again. For the last row nothing may be wrong with the hour, as when an answer without a network comes in after one that was given later and taken back. Then the person reads that another answer bears a later hour. The refusal brings the hour of the desk and, for the last row, that of the other answer, and the next text is dated after both. When the other answer is dated by a clock of the desk that was ahead, nothing can be dated after it and be taken until the clock comes near that hour, and the page says from when an answer is taken again. The page forgets the wrong hour whole: a session that was opened by it, and the last second that it gave to a text.
- **Before that** the page takes the hour from everything that the desk says to it, not only from the first word. It signs with no session that begins later than the hour of the text: that would be `outside-session`, and the person would read of a bad signature.
- **What a person hands to the desk itself,** such as words to the coordinator or a sign-in, is held against the first two rows in the same way, with the same exception, and is too late after five minutes. After such a refusal too the page has the right hour.
- **An answer given without a network** is hours old when it comes, and that is right. So an `at` far behind the desk is no reason to refuse.

**A computer does not refuse what the desk took.** When `at` is before `from` or `since`, the answer counts there as before, and the command says beside it that its hour cannot be right. The signature is that of a key that counts now, so it is the person's word now, and only the hour is wrong. To refuse it would keep nobody out. Whoever holds such a key can sign with the right hour, and a desk that lies can write another `from`. Two things an early hour could do beyond that, and neither hangs on this remark. It could lead past a doubt about the page, so the moment when this computer first saw the answer counts there too, and stays the first one however often it looks. And it could let an older answer pass for the newer one, so the desk takes none that is dated before another. Of a consent of another area a computer knows no `since`, and says only what the key shows. An answer that is still to come is `too-early` on a computer too, but only from 6 minutes on: the clocks of desk and computer may be 5 minutes apart, and the page 1 minute ahead.

So nothing that an earlier version took is judged otherwise later, also on a computer that reads its files anew or has lost them. A desk and a computer of two neighbouring versions fit together both ways: the refusal is written into no journal and goes to no computer, and what the command says of the hour goes to no desk.

**What falls to whoever acts on an answer:** it checks the text itself and looks that `desk`, `area`, `item` and `print` are those of its own question, and that every one of the `pages` of the key is an address that this computer knows. When it already has an answer to that question, it takes only one whose `at` is later: an older one was signed too, and somebody could hand it in again.

## 7. Questions a builder will ask

- **A field it does not know.** In the texts, in `signed` with its parts, in `vouched`, in an ending and in the entry of a key it is `unreadable`. Only what stands inside `ended` never makes an entry unreadable. A new field comes with a new number of the form, or an older program would pass over one that takes a right away. Only in `clientDataJSON` are unknown fields passed over, because browsers add them.
- **Presence and verification.** Always both: for a finger, an opening, a vouching, an ending. Answers inside a session need no new touch.
- **Two pages under one name.** Both count when both stand in `pages` of that key. `site` has no port and is the same for both.
- **A key kept by a cloud** is as good as any. Its counter always says 0, so no counter is checked. The marks of a copy (bits 8 and 16) and all other bits are passed over.
- **One answer can have several valid signatures.** Never compare two answers by their signatures.
- **One finger opens a session for one page.** The opening names no desk; each answer does.

## 8. A limit

A changed page can have a session signed for a later date and use it when the page is right again. A session never carries a consent or an answer that cannot be taken back, so what is lost is one ordinary answer. A finger can be prepared the same way, for a question that already stands; there only the message in the talk, before the work begins, shows it.
