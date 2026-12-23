// The faults that test/planted.mjs plants, one at a time: one for each promise of the piece, one for each line of a contract,
// and a few in the lines that join the parts. Those of the law stand in .lawcheck/faults/.
//
// `add` puts lines at the end of a file or makes a new one, `swap` replaces a text that must be there, `drop` removes
// the file, `files` writes several, `rename` renames a word in every file of `within`. A fault without `by` is a clean case,
// which must be left alone.

const PAGE = 'src/print/domain/page.ts';
const HEADERS = 'src/print/domain/headers.ts';
const DOUBT = 'src/print/domain/doubt.ts';
const MEMORY = 'src/print/domain/memory.ts';
const KNOWN = 'src/print/domain/known.ts';
const COMPARE = 'src/print/acts/compare.ts';
const BEGIN = 'src/print/acts/begin.ts';
const WRITE = 'src/print/acts/write-down.ts';
const AGAIN = 'src/print/acts/read-again.ts';
const LIST_FORM = 'src/print/forms/list.ts';
const DOUBTS_FORM = 'src/print/forms/doubts.ts';
const LOOK = 'src/print/acts/look.ts';
const CARRIER = 'src/apps/carrier.ts';
const FILES = 'src/careful/files.ts';
const ASKS = 'src/careful/asks.ts';
const PHONE = 'src/print/adapters/served-page/phone.ts';
const FOLDERS = 'src/print/adapters/page-files/folders.ts';
const PRINTS = 'src/print/forms/prints.ts';
const DRIVER = 'test/driver/folder.ts';
const CLOCK = 'src/shared/adapters/clock/system.ts';

const COVERS = ['test/behaviour/print/covers.test.ts'];
const DIFFERENCES = ['test/behaviour/print/differences.test.ts'];
const MOMENTS = ['test/behaviour/print/moments.test.ts'];
const STARTS = ['test/behaviour/print/starts.test.ts'];
const ALONE = ['test/behaviour/print/alone.test.ts'];
const CLOCKS = ['test/behaviour/print/clocks.test.ts'];
const TRACES = ['test/behaviour/print/traces.test.ts'];
const JOURNAL = ['test/behaviour/print/journal.test.ts'];
const ENTRIES = ['test/behaviour/print/entries.test.ts'];
const FORMS = ['test/behaviour/print/forms.test.ts'];
const CUT = ['test/behaviour/print/cut.test.ts'];
const contractOf = (path) => [`test/contracts/${path}.test.ts`];

/** `by` is a part of the name of the test that must fail. */
export const APPLICATION = [
  { what: 'the bytes of a file do not count', at: PAGE, swap: ['counted(served), sum(served.bytes)]', 'counted(served)]'], tests: COVERS, by: 'one changed byte in any file' },
  { what: 'only the names of the headers count', at: PAGE, swap: ['[name.toLowerCase(), value] as const)', "[name.toLowerCase(), ''] as const)"], tests: COVERS, by: 'every header that the desk sets' },
  { what: 'only known headers count', at: PAGE, swap: ['!PASSED_OVER.has(name)', "['content-type', 'x-content-type-options', 'referrer-policy', 'cross-origin-opener-policy', 'cache-control', 'content-security-policy', 'permissions-policy'].includes(name)"], tests: COVERS, by: 'a header on neither list' },
  { what: 'one more header is passed over', at: HEADERS, swap: ["'keep-alive',", "'keep-alive', 'link',"], tests: COVERS, by: 'a header on neither list' },
  { what: 'a header of the network counts', at: HEADERS, swap: ["'keep-alive', ", ''], tests: COVERS, by: 'what the network adds' },
  { what: 'a header of the desk is gone', at: HEADERS, swap: ["  ['referrer-policy', 'no-referrer'],\n", ''], tests: COVERS, by: 'every header that the desk sets' },
  { what: 'a file with an unknown ending is left out', at: PAGE, swap: ['for (const { path, bytes } of files) put(', 'for (const { path, bytes } of files) if (/\\.(html|js|css|webmanifest|woff2|svg|png)$/.test(path)) put('], tests: COVERS, by: 'cannot be left out' },
  { what: 'one of two files at one address is left out', at: PAGE, swap: ['if (page.has(address)) throw', 'if (!address) throw'], tests: COVERS, by: 'two files at one address' },
  { what: 'an address is written as the file is', at: PAGE, swap: ['.map(encodeURIComponent)', ''], tests: COVERS, by: 'two files at one address' },
  { what: 'the list does not count', at: PAGE, swap: ['[...page].sort(', '[...page].filter(([address]) => address !== LIST).sort('], tests: COVERS, by: 'a list written in any other way' },
  { what: 'the status does not count', at: PAGE, swap: ['status === 200 ? []', 'status ? []'], tests: COVERS, by: 'no plain "here it is"' },
  { what: 'the form of the print changes unnoticed', at: PAGE, swap: ["createHash('sha256').update(of)", "createHash('sha256').update(of).update('2')"], tests: COVERS, by: 'stays the same in every later version' },

  { what: 'a page that nobody knows is right', at: COMPARE, swap: ['seen !== \'could not ask\' && isKnown(book.memory, seen.print)', 'seen !== \'could not ask\' && (isKnown(book.memory, seen.print) || seen.whole)'], tests: DIFFERENCES, by: 'whatever version it claims' },
  { what: 'the entry gets no end', at: KNOWN, swap: ['until: entry.until ?? high', 'until: entry.until as string'], tests: DIFFERENCES, by: 'when the page is right again' },
  { what: 'an entry with an end goes too soon', at: KNOWN, swap: ['const KEPT_DAYS = 30', 'const KEPT_DAYS = 29'], tests: DIFFERENCES, by: 'stays until 30 more days' },
  { what: 'an entry stays when an update knows its print', at: KNOWN, swap: ['entry.print !== print)', 'entry.print !== undefined)'], tests: MOMENTS, by: 'slept through' },
  { what: 'any update clears every entry', at: KNOWN, swap: ['entry.print !== print)', 'entry.print === undefined)'], tests: STARTS, by: 'does not go with an update' },
  { what: 'since is now on a page never seen right', at: MEMORY, swap: ['unseen(began ?? { low: at, high: at })', 'unseen(began && at ? { low: at, high: at } : { low: at, high: at })'], tests: STARTS, by: 'never seen right' },
  { what: 'each start is the first', at: BEGIN, swap: ['if (memory.began === null) add(', 'if (memory.began !== undefined) add('], tests: STARTS, by: 'never seen right' },
  { what: 'the version before is forgotten', at: MEMORY, swap: ['const KNOWN = 2', 'const KNOWN = 1'], tests: STARTS, by: 'the page that was seen last' },
  { what: 'the page that was seen last goes with the second version after it', at: MEMORY, swap: [' || good.includes(print)', ''], tests: STARTS, by: 'the page that was seen last' },
  { what: 'the journal gives the versions before the pages', at: MEMORY, swap: ['  ...[...memory.pages].map(([page, one]) => ({ kind: \'page\', at, page, ...one }) as const),\n  ...memory.versions,', '  ...memory.versions,\n  ...[...memory.pages].map(([page, one]) => ({ kind: \'page\', at, page, ...one }) as const),'], tests: STARTS, by: 'the page that was seen last' },
  { what: 'the files are believed at each start, also by the version that ran last', at: BEGIN, swap: ['if (known === null || known !== memory.versions.at(-1)) add([versionLine(now.at, installation, network, known?.print ?? ', 'add([versionLine(now.at, installation, network, '], tests: STARTS, by: 'changed in the installation after the first start' },
  { what: 'a version that ran here before is learned anew', at: BEGIN, swap: ['known?.print ?? ', ''], tests: STARTS, by: 'found after a step back' },
  { what: 'silence counts as checked', at: COMPARE, swap: ["if (seen === 'could not ask') return 'nothing';", "if (seen === 'could not ask') return { kind: 'right', prints: [] };"], tests: MOMENTS, by: 'silence: cannot-check' },
  { what: 'an old look is good for a day', at: DOUBT, swap: ['const CHECKED_FOR = HOUR', 'const CHECKED_FOR = 24 * HOUR'], tests: MOMENTS, by: 'silence: cannot-check' },
  { what: 'a look that is still to come vouches', at: DOUBT, swap: ['age >= 0 && ', ''], tests: CLOCKS, by: 'a last good look that lies ahead' },
  { what: 'a good look ahead stays', at: KNOWN, swap: ['one.checked !== null && one.checked > at ? null : one.checked', 'one.checked'], tests: CLOCKS, by: 'a last good look that lies ahead' },
  { what: 'a start does not look at the clock', at: BEGIN, swap: ["  add([{ kind: 'clock', ...now }]);\n", ''], tests: CLOCKS, by: 'a last good look that lies ahead' },
  { what: 'an entry does not grow down', at: KNOWN, swap: ['since: earliest(entry.since, range.low)', 'since: entry.since'], tests: CLOCKS, by: 'from the lowest to the highest' },
  { what: 'an entry ends at the good look, however high the clock was', at: KNOWN, swap: ['until: entry.until ?? high', 'until: entry.until ?? at'], tests: CLOCKS, by: 'from the lowest to the highest' },
  { what: 'the hours go on after a good look', at: KNOWN, swap: ['return { low: at, high: at, checked: at,', 'return { low: one.low, high: one.high, checked: at,'], tests: CLOCKS, by: 'from the lowest to the highest' },
  { what: 'the time that passed does not count: up to the change', at: MEMORY, swap: ['high: later(last.at, passed)', 'high: last.at'], tests: CLOCKS, by: 'from the lowest to the highest' },
  { what: 'the time that passed does not count: since the change', at: MEMORY, swap: ['low: later(now.at, -passed)', 'low: now.at'], tests: CLOCKS, by: 'around a changed page' },
  { what: 'a computer started anew ran for less than no time', at: MEMORY, swap: ['now.passed < last.passed ? now.passed : ', ''], tests: CLOCKS, by: 'that was started anew' },
  { what: 'the hours of a silent page are not written down', at: COMPARE, swap: ["typeof found === 'string' ? { kind: 'clock', ...now } : { ...now, page, ...found }]", "...(typeof found === 'string' ? [] : [{ ...now, page, ...found }])]"], tests: JOURNAL, by: 'silence is written down too' },
  { what: 'the first start stays where it was', at: MEMORY, swap: ['memory.began && wider(memory.began, hours)', 'memory.began'], tests: CLOCKS, by: 'silent since the first start' },
  { what: 'the first look decides', at: COMPARE, swap: ["before?.whole ? { kind: 'differs'", "before !== undefined ? { kind: 'differs'"], tests: MOMENTS, by: 'in the middle of a look' },
  { what: 'a page is forgotten when it falls silent', at: COMPARE, swap: ['if (before?.whole) return patient ? \'again\' : { kind: \'differs\', print: before.print, silent: false };', ''], tests: MOMENTS, by: 'then falls silent' },
  { what: 'the list may be another one the second time', at: LOOK, swap: ['got.set(LIST, list)', 'got.has(LIST) ? got : got.set(LIST, list)'], tests: DIFFERENCES, by: 'in two ways' },
  { what: 'every look adds an entry', at: KNOWN, swap: ['open.length >= OPEN_AT_MOST || ', ''], tests: DIFFERENCES, by: 'fills no disk' },

  { what: 'the same file that fails twice is silence', at: COMPARE, swap: ['before?.print === seen.print ?', 'before?.print === seen.print && !before ?'], tests: TRACES, by: 'the same file fails at both looks' },
  { what: 'any two files that fail are a difference', at: COMPARE, swap: ['before?.print === seen.print ?', 'before ?'], tests: TRACES, by: 'another one each time' },
  { what: 'silence in the middle of a look is passed over', at: LOOK, swap: ['if (served === \'could not ask\') {', 'if (served === \'could not ask\') continue;\n    if (served === \'could not ask\') {'], tests: TRACES, by: 'a file that fails once' },
  { what: 'what was right two seconds later leaves nothing', at: KNOWN, swap: ['one.unsure?.whole && !isUpdate ? opened(now, one.unsure.print, false) : now', 'now'], tests: TRACES, by: 'right two seconds later' },
  { what: 'an update leaves an entry', at: KNOWN, swap: ['one.unsure?.whole && !isUpdate ?', 'one.unsure?.whole ?'], tests: MOMENTS, by: 'in the middle of a look' },
  { what: 'any known page after a strange one is an update', at: KNOWN, swap: ['one.shown.every((before) => isNewer(print, before))', 'one.shown.at(-1) !== print'], tests: TRACES, by: 'newer than any that was shown' },
  { what: 'an update is newer than the page before it, and no more', at: KNOWN, swap: ['one.shown.every((before) => isNewer(print, before))', 'isNewer(print, one.shown.at(-1) as string)'], tests: TRACES, by: 'newer than any that was shown' },
  { what: 'the oldest entry is dropped when they are too many', at: KNOWN, swap: ['join(ended[at] as Ended, ended[at + 1] as Ended)', 'ended[at + 1] as Ended'], tests: TRACES, by: 'none is lost' },
  { what: 'a joined entry goes with the print of its last', at: KNOWN, swap: ['entry.joined || entry.print !== print', 'entry.print !== print'], tests: TRACES, by: 'none is lost' },
  { what: 'any two entries are joined', at: KNOWN, swap: ['gaps.indexOf(Math.min(...gaps))', 'gaps.indexOf(Math.max(...gaps))'], tests: TRACES, by: 'none is lost' },
  { what: 'an answer has no limit of its own', at: LOOK, swap: ['clock.after(ANSWER_MS, async () => resolve(\'could not ask\'));', 'void resolve;'], tests: TRACES, by: 'an answer that never comes' },
  { what: 'the limit counts for each file alone', at: LOOK, swap: ['if (clock.passed() >= end) return \'could not ask\';', 'void end;'], tests: TRACES, by: 'one limit of time' },
  { what: 'the limit of the look blames the file that it cuts', at: LOOK, swap: ['if (clock.passed() >= end) return \'could not ask\';', 'if (clock.passed() >= end) return { print: silentPrintOf(address), whole: false };'], tests: TRACES, by: 'slow at every file' },
  { what: 'a network that is gone blames the file', at: LOOK, swap: ['await ask(LIST) === \'could not ask\' ? \'could not ask\' : ', ''], tests: TRACES, by: 'slow at every file' },
  { what: 'the list is asked for again inside the limit of the look', at: LOOK, swap: ['await ask(LIST) === \'could not ask\' ?', 'clock.passed() >= end || await ask(LIST) === \'could not ask\' ?'], tests: TRACES, by: 'a file that stalls' },
  { what: 'a file that kept silent until an update came stays doubted', at: KNOWN, swap: ['!(isOpen(entry) && entry.silent && between(entry.since, high) <= UPDATE_AT_MOST)', 'entry'], tests: TRACES, by: 'until an update came' },
  { what: 'an update takes every open entry away', at: KNOWN, swap: ['!(isOpen(entry) && entry.silent && between(entry.since, high) <= UPDATE_AT_MOST)', '!isOpen(entry)'], tests: TRACES, by: 'until an update came' },
  { what: 'an update takes a silent file away, however long it was silent', at: KNOWN, swap: [' && between(entry.since, high) <= UPDATE_AT_MOST', ''], tests: TRACES, by: 'keeps another file back' },
  { what: 'an update may take a quarter of an hour', at: KNOWN, swap: ['UPDATE_AT_MOST = 180 *', 'UPDATE_AT_MOST = 900 *'], tests: TRACES, by: 'takes too long for the changed one' },
  { what: 'the hour of a look is its end', at: COMPARE, swap: ['    const found =', '    now.at = ports.clock.now();\n    const found ='], tests: TRACES, by: 'the hour of a look' },
  { what: 'silence after a strange look is a difference at once', at: COMPARE, swap: ["patient ? 'again' :", "patient && !before.whole ? 'again' :"], tests: TRACES, by: 'a known update in the middle' },
  { what: 'patience counts tries and not the time', at: CARRIER, swap: ['ports.clock.passed() < until)', 'ports.clock.passed() < until * 9)'], tests: TRACES, by: 'that then hangs' },
  { what: 'a list may name any number of files', at: LIST_FORM, swap: ['all.length <= MOST && ', ''], tests: TRACES, by: 'at most 1000 files' },
  { what: 'a list may name another computer', at: LIST_FORM, swap: ["typeof one === 'string' && one.startsWith('/')", "typeof one === 'string'"], tests: TRACES, by: 'at most 1000 files' },

  { what: 'two programs write at once', at: CARRIER, swap: ['if (hold !== \'held\')', 'if (hold === \'could not ask\')'], tests: JOURNAL, by: 'two programs never write' },
  { what: 'the journal is read and written before the hold', at: CARRIER, swap: ['    const hold = await ports.doubts.hold(DOUBTS);', '    await begin(ports, pages, network);\n    const hold = await ports.doubts.hold(DOUBTS);'], tests: JOURNAL, by: 'two programs never write' },
  { what: 'a refused start is not told', at: CARRIER, swap: ['trouble: refused ??', 'trouble:'], tests: JOURNAL, by: 'after a start that was refused' },
  { what: 'a start that was refused once is told for ever', at: CARRIER, swap: ['refused = came.ok ? null : came.refused;', 'refused = came.ok ? refused : came.refused;'], tests: JOURNAL, by: 'after a start that was refused' },
  { what: 'a journal that takes no line does not stop the start', at: BEGIN, swap: ['return writeOrRefuse(ports, { memory, lines: 0, behind: true, trouble: null }, pages, []);', 'const begun = { memory, lines: 0, behind: true, trouble: null };\n  const came = await writeOrRefuse(ports, begun, pages, []);\n  return came.ok ? came : done(begun);'], tests: JOURNAL, by: 'cannot be written or read' },
  { what: 'a journal that cannot be read is an empty one', at: BEGIN, swap: ["if (written === 'could not ask') return refuse('no-journal');\n  let memory = NOTHING;\n  for (const [index, text] of (written === 'nothing there' ? [] : written).entries()) {", "let memory = NOTHING;\n  for (const [index, text] of (typeof written === 'string' ? [] : written).entries()) {"], tests: JOURNAL, by: 'cannot be written or read' },
  { what: 'nothing is taken over from the file for Minions', at: BEGIN, swap: ['if (told.ok && told.value) add(takenOver(', 'if (told.ok && told.value && false) add(takenOver('], tests: JOURNAL, by: 'that was taken away' },
  { what: 'only the entries are taken over', at: MEMORY, swap: ['{ ...unseen({ low: checked, high: checked }), checked }', 'unseen({ low: checked, high: checked })'], tests: JOURNAL, by: 'that was taken away' },
  { what: 'a file for Minions is there and this is the first start', at: BEGIN, swap: ['told.ok && told.value ? BEGINNING : now.at', 'told.ok && told.value === undefined ? BEGINNING : now.at'], tests: JOURNAL, by: 'that was taken away' },
  { what: 'an entry is taken over though its print is known', at: MEMORY, swap: ['!isKnown(memory, print)))', 'print))'], tests: JOURNAL, by: 'known by now is not taken over' },
  { what: 'an entry is taken over at each start', at: KNOWN, swap: ['!one.differed.some((entry) => covers(entry, lost))', 'covers && one'], tests: JOURNAL, by: 'is not lost at the next start' },
  { what: 'a damaged file for Minions is believed', at: DOUBTS_FORM, swap: ['!said.pages.every(isCompared)', '!said.pages.every(Boolean)'], tests: JOURNAL, by: 'nobody can read' },
  { what: 'trouble with the file for Minions is not told', at: WRITE, swap: ["put === 'written' ? book :", 'put ? book :'], tests: JOURNAL, by: 'trouble with either' },
  { what: 'trouble with the journal is not told', at: WRITE, swap: ['behind: true, trouble: came };\n  }\n  return', 'behind: true, trouble: null };\n  }\n  return'], tests: JOURNAL, by: 'trouble with either' },
  { what: 'a version that found no room is "done"', at: WRITE, swap: ['return noted.behind ?', 'return noted.behind && !lines.length ?'], tests: JOURNAL, by: 'is read again and finds no room' },
  { what: 'writers do not wait for each other', at: CARRIER, swap: ['const mine = last.then(work);', 'const mine = work();'], tests: JOURNAL, by: 'read again while a look goes on' },
  { what: 'a version is read before the start', at: CARRIER, swap: ['if (!book) return refuse(\'not-started\');', 'if (!book) return done(null);'], tests: JOURNAL, by: 'read again while a look goes on' },
  { what: 'reading the files again changes nothing', at: AGAIN, swap: ['before === now ? []', 'before !== undefined ? []'], tests: STARTS, by: 'in the middle of an installation' },
  { what: 'a version under another name of the network is the same', at: MEMORY, swap: [' && one.network === other.network', ''], tests: STARTS, by: 'another name of the network' },
  { what: 'a later form is read as this one', at: PRINTS, swap: ["said['form'] !== FORM || ", ''], tests: STARTS, by: 'with a damaged line' },
  { what: 'it looks at even moments', at: CARRIER, swap: ['SOONEST + ports.chance.below(SPREAD + 1)', 'SOONEST'], tests: MOMENTS, by: 'at uneven moments' },
  { what: 'a page without a lock is compared', at: CARRIER, swap: ["new URL(text).protocol === 'https:' && ", ''], tests: STARTS, by: 'settings that cannot be meant' },
  { what: 'a damaged line is passed over', at: BEGIN, swap: ['if (!line.ok) return refuse(`${line.refused}:${index + 1}`);', 'if (!line.ok) continue;'], tests: STARTS, by: 'with a damaged line' },
  { what: 'a damaged entry is believed', at: PRINTS, swap: ['listOf(isOf(ENTRY))', 'listOf(Boolean)'], tests: STARTS, by: 'with a damaged line' },
  { what: 'what found no room is forgotten', at: WRITE, swap: ['behind: true, trouble: came };\n  }\n  return', 'behind: false, trouble: came };\n  }\n  return'], tests: STARTS, by: 'a full disk' },
  { what: 'the journal is never written anew', at: WRITE, swap: ['const LINES_AT_MOST = 2000', 'const LINES_AT_MOST = 2e9'], tests: STARTS, by: 'does not grow without end' },

  { what: 'one computer alone writes the file', at: CARRIER, swap: ['desk?.computers.length !== 0', 'desk?.computers.length !== -1'], tests: ALONE, by: 'with one computer nobody compares' },
  { what: 'a computer that became alone stops: the journal', at: CARRIER, swap: [" || await ports.journal.lines() !== 'nothing there'", ''], tests: ALONE, by: 'goes on when no other is left' },
  { what: 'a computer that became alone stops: the file for Minions', at: CARRIER, swap: [" || await ports.doubts.get(DOUBTS) !== 'nothing there'", ''], tests: ALONE, by: 'goes on when no other is left' },
  { what: 'settings that ask for it are not heard', at: CARRIER, swap: ['wanted || desk', 'desk'], tests: ALONE, by: 'only when its settings say so' },
  { what: 'settings that name no desk count as alone', at: CARRIER, swap: ['desk?.computers.length !== 0', 'Boolean(desk?.computers.length)'], tests: ALONE, by: 'no reason to look away' },
  { what: 'the file for Minions is emptied before it is written', at: WRITE, swap: ['  const put = await doubts.put(', "  await doubts.put(DOUBTS, '');\n  const put = await doubts.put("], tests: CUT, by: 'whole after a cut at any step' },

  { what: 'a file is written in place', at: FILES, swap: ["await writeFile(beside, text, { flush: true, mode: FOR_ONE_ACCOUNT.file });\n    await rename(beside, path);", 'await writeFile(path, text, { flush: true, mode: FOR_ONE_ACCOUNT.file });'], tests: contractOf('shared/file-store'), by: 'real file-store: after a cut' },
  { what: 'a file is "written" before the disk has it', at: FILES, swap: ['writeFile(beside, text, { flush: true, ', 'writeFile(beside, text, { '], tests: contractOf('shared/file-store'), by: 'is on the disk before' },
  { what: 'a line is "written" before the disk has it', at: FILES, swap: ['`${line}\\n`, { flush: true, ', '`${line}\\n`, { '], tests: contractOf('shared/journal'), by: 'every line is on the disk before' },
  { what: 'the tests write to the disk', at: DRIVER, swap: ['existsSync(IN_MEMORY) ? IN_MEMORY : tmpdir()', 'tmpdir()'], tests: contractOf('shared/file-store'), by: 'its tests write to memory' },
  { what: 'a full disk is a failure like any other', at: FILES, swap: ["codeOf(error) === 'ENOSPC' || ", ''], tests: contractOf('shared/file-store'), by: 'real file-store: without room' },
  { what: 'a half line stays', at: FILES, swap: ['if (end === text.length) return;', 'if (end <= text.length) return;'], tests: contractOf('shared/journal'), by: 'real journal: a half line' },
  { what: 'a half line is cut by letters', at: FILES, swap: ['Buffer.byteLength(text.slice(0, end))', 'end'], tests: contractOf('shared/journal'), by: 'real journal: a half line' },
  { what: 'others may read the files', at: FILES, swap: ['file: 0o600', 'file: 0o644'], tests: contractOf('shared/journal'), by: 'one account alone' },
  { what: 'others may open the folder', at: FILES, swap: ['folder: 0o700', 'folder: 0o755'], tests: contractOf('shared/file-store'), by: 'one account alone' },
  { what: 'a second program holds the file too', at: FILES, swap: ['if ((error as { errcode?: unknown }).errcode === TAKEN) return false;', 'if ((error as { errcode?: unknown }).errcode === TAKEN) return true;'], tests: contractOf('shared/file-store'), by: 'real file-store: one program holds' },
  { what: 'the hold is let go at once', at: FILES, swap: ['held.push(file);', 'file.close();'], tests: contractOf('shared/file-store'), by: 'real file-store: one program holds' },
  { what: 'without room half a line stays', at: FILES, swap: ['else await truncate(path, before);', ''], tests: contractOf('shared/journal'), by: 'real journal: without room' },
  { what: 'a file that cannot be read is an empty one', at: FILES, swap: ["if (codeOf(error) === 'ENOENT') return null; throw error;", 'return null;'], tests: contractOf('shared/journal'), by: 'is no empty one' },
  { what: 'the clock takes any wait', at: CLOCK, swap: ['if (ms > LONGEST_MS)', 'if (ms < 0)'], tests: contractOf('shared/clock'), by: 'refuses a wait' },
  { what: 'the time that passed is that of the program', at: CLOCK, swap: ['uptime() * 1000', 'process.uptime() * 1000'], tests: contractOf('shared/clock'), by: 'not of this program' },
  { what: 'a hidden file is left out of the installation', at: FOLDERS, swap: ['!one.isDirectory()', "!one.isDirectory() && one.name[0] !== '.'"], tests: contractOf('print/page-files'), by: 'real page-files: leaves out no file' },
  { what: 'a link is left out of the installation', at: FOLDERS, swap: ['!one.isDirectory()', 'one.isFile()'], tests: contractOf('print/page-files'), by: 'a link counts' },
  { what: 'it asks a stranger', at: ASKS, swap: ['request(address, { headers,', 'request(address, { rejectUnauthorized: false, headers,'], tests: contractOf('print/served-page'), by: 'cannot prove its name' },
  { what: 'only the last of two headers is given', at: ASKS, swap: ['...pairsOf(response.rawHeaders)', '...Object.entries(response.headers)'], tests: contractOf('print/served-page'), by: 'a header that comes twice' },
  { what: 'what comes ahead of the answer is passed over', at: ASKS, swap: ['[...ahead, ...', '[...'], tests: contractOf('print/served-page'), by: 'ahead of the answer' },
  { what: 'a page that is too long passes for whole', at: ASKS, swap: ['whole: size <= largest', 'whole: true'], tests: contractOf('print/served-page'), by: 'real served-page: reads no more' },
  { what: 'it reads on after the largest size', at: ASKS, swap: ['if (size > largest) break;', ''], tests: contractOf('print/served-page'), by: 'an answer without an end' },
  { what: 'what came before the limit cut it passes for whole', at: ASKS, swap: ['limit?.throwIfAborted();', ''], tests: contractOf('print/served-page'), by: 'cut by the limit is no answer' },
  { what: 'another way to talk never ends', at: ASKS, swap: [".once('upgrade', () => end('another way to talk')).once('close', () => reject(new Error('it ended without an answer')))", ''], tests: contractOf('print/served-page'), by: 'another way to talk' },
  { what: 'an empty 502 is a page', at: PHONE, swap: ['answer.status === 502 &&', 'answer.status === 1 &&'], tests: contractOf('print/served-page'), by: 'real served-page: silence' },
  { what: 'every empty failure is silence', at: PHONE, swap: ['answer.status === 502', 'answer.status >= 500'], tests: contractOf('print/served-page'), by: 'real served-page: only 502' },
  { what: 'it says that it is a program', at: PHONE, swap: ['...PHONE, ', ''], tests: contractOf('print/served-page'), by: 'the browser of a phone sends' },
  { what: 'the document is asked for like data', at: PHONE, swap: ["'navigate'", "'cors'"], tests: contractOf('print/served-page'), by: 'the browser of a phone sends' },

  { what: 'an open entry grows old', at: KNOWN, swap: ['isOpen(entry) ? entry : { ...entry, days: entry.days + 1 }', '({ ...entry, days: entry.days + 1 })'], tests: ENTRIES, by: 'still open does not grow old' },
  { what: 'two that are joined stay only as long as the older', at: KNOWN, swap: ['Math.min(one.days, other.days)', 'Math.max(one.days, other.days)'], tests: ENTRIES, by: 'when entries are too many' },
  { what: 'what stands before two that are joined is lost', at: KNOWN, swap: ['[...ended.slice(0, at), join(', '[join('], tests: ENTRIES, by: 'when entries are too many' },
  { what: 'an entry covers what began before it', at: KNOWN, swap: [' && one.since <= since', ' && Boolean(since)'], tests: ENTRIES, by: 'is missing only when no entry' },
  { what: 'a strange page is forgotten with any new version', at: KNOWN, swap: ['one.unsure?.print === print ? null : one.unsure', 'null'], tests: ENTRIES, by: 'a strange page of the look before' },
  { what: 'an update takes away what was silent before a good look', at: KNOWN, swap: ['isOpen(entry) && entry.silent', 'entry.silent'], tests: TRACES, by: 'kept silent for a time' },
  { what: 'a version shown long ago counts as new', at: KNOWN, swap: ['one.shown.filter((before) => before !== print)', 'one.shown'], tests: TRACES, by: 'however many looks ago' },
  { what: 'the first good look is an update', at: KNOWN, swap: ['one.shown.length > 0 && ', ''], tests: STARTS, by: 'at the very first look' },
  { what: 'a changed page that then hangs goes with an update', at: COMPARE, swap: ['print: before.print, silent: false', 'print: before.print, silent: true'], tests: TRACES, by: 'that then hangs' },
  { what: 'a page that is never whole is looked at without a pause', at: COMPARE, swap: ['(found.whole || !before)', '(found.whole || found)'], tests: TRACES, by: 'another one each time' },
  { what: 'one page makes the other forgotten', at: MEMORY, swap: ['new Map([...memory.pages, [page, now]])', 'new Map([[page, now]])'], tests: STARTS, by: 'what is known of one page' },
  { what: 'the list stands in the order of the folder', at: PAGE, swap: ['[...page.keys()].sort()', '[...page.keys()]'], tests: COVERS, by: 'in another order' },
  { what: 'a file with an unknown ending has no type', at: HEADERS, swap: ['?? \'application/octet-stream\'', '?? \'\''], tests: COVERS, by: 'every kind of file' },
  { what: 'an entry holds for what was signed before it', at: DOUBT, swap: ['since <= at && (until', 'since && (until'], tests: DIFFERENCES, by: 'whatever version it claims' },
  { what: 'an installation without its document is read again', at: AGAIN, swap: ['if (!page.has(DOCUMENT)) return refuse(\'no-installation\');', 'void DOCUMENT;'], tests: STARTS, by: 'in the middle of an installation' },
  { what: 'what found no room is forgotten when another line is refused', at: CARRIER, swap: ['read.ok ? read.value.book : { ...book, behind: true }', 'read.ok ? read.value.book : { ...book, behind: false }'], tests: STARTS, by: 'a full disk' },
  { what: 'a file for Minions with nothing for an entry stops the program', at: DOUBTS_FORM, swap: ['typeof one === \'object\' && one !== null', 'typeof one === \'object\''], tests: FORMS, by: 'a file for Minions with anything wrong' },
  { what: 'a line with nothing for an entry stops the program', at: PRINTS, swap: ['typeof one === \'object\' && one !== null && ', 'typeof one === \'object\' && '], tests: FORMS, by: 'a line of the journal with anything wrong' },
  { what: 'a list may hold one address of another computer', at: LIST_FORM, swap: ['all.every(isAddress)', 'all.some(isAddress)'], tests: FORMS, by: 'a list with anything wrong' },
  { what: 'an account that may write no more has a broken disk', at: FILES, swap: [' || codeOf(error) === \'EDQUOT\'', ''], tests: contractOf('shared/journal'), by: 'gives this account no more room' },
  { what: 'any failure of the disk is a full one', at: FILES, swap: ['  throw error;\n}\nasync function orNothing', '  return \'no room\';\n}\nasync function orNothing'], tests: contractOf('shared/journal'), by: 'gives this account no more room' },
  { what: 'half of the first line stays without room', at: FILES, swap: ['if (before === null) await rm(path, { force: true });', 'if (before === null) return answer;'], tests: contractOf('shared/journal'), by: 'real journal: without room' },
  { what: 'half of the new file stays without room', at: FILES, swap: ['    await rm(beside, { force: true });\n', ''], tests: contractOf('shared/file-store'), by: 'real file-store: without room' },
  { what: 'a hold ends when nothing names it', at: FILES, swap: ['    held.push(file);\n', ''], tests: contractOf('shared/file-store'), by: 'names it any more' },
  { what: 'whatever stops the hold is another program', at: FILES, swap: ['if ((error as { errcode?: unknown }).errcode === TAKEN) return false;', 'return false;'], tests: contractOf('shared/file-store'), by: 'cannot be written is said' },
  { what: 'others may read the hold', at: FILES, swap: ['  await appendFile(path, \'\', { mode: FOR_ONE_ACCOUNT.file });\n', ''], tests: contractOf('shared/file-store'), by: 'one account alone' },
  { what: 'an answer counts though too much came ahead of it', at: ASKS, swap: ['if (!asked.destroyed) resolve(response);', 'resolve(response);'], tests: contractOf('print/served-page'), by: 'another way to talk' },
  { what: 'the value of a header passes for a name', at: ASKS, swap: ['at % 2 ? []', 'at < 0 ? []'], tests: contractOf('print/served-page'), by: 'real served-page: gives the status' },
];
