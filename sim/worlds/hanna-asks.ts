import type { File, Item, Key, Option, Shown } from '../things/given.ts';

/** Kathmandu, 45 minutes beside the full hour, so an hour worked out by the clock of the computer shows at once. */
export const ZONE = 'Asia/Kathmandu';
/** The moment at which the clock of Hanna's phone shows this hour. Day 0 is Wednesday, 23 December 2026. */
export const clock = (hour: string, day = 0): string => { const [h = 0, m = 0] = hour.split(':').map(Number); return new Date(Date.UTC(2026, 11, 23 + day, h, m) - 345 * 60_000).toISOString(); };
export const NOW = clock('10:42');

/** A sum that nobody worked out: the same letters for the same name. */
export const sumOf = (name: string): string => Array.from({ length: 64 }, (_one, at) => ((name.charCodeAt(at % name.length) * (at + 7)) % 16).toString(16)).join('');
const file = (name: string, bytes: number, type: string, says: string, goes = false): File => ({ name, sha256: sumOf(name), bytes, type, says, goes_out: goes });
export const FILES = {
  volumes: file('Volumes 2026.xlsx', 48_000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Parcels from each depot, month by month', true),
  depots: file('Depots.pdf', 1_200_000, 'application/pdf', 'Addresses and opening hours of 14 depots', true),
  lastYear: file('Mail of last year.png', 210_000, 'image/png', 'What went to the carriers a year ago'),
  label: file('Label.png', 96_000, 'image/png', 'The label on paper'), small: file('Label on a phone.png', 88_000, 'image/png', 'The same label on a phone'),
  film: file('From the form to the label.mp4', 153_000_000, 'video/mp4', 'The whole way, 4 minutes'), walk: file('The form to click.html', 320_000, 'text/html', 'Invented orders, nothing is sent'),
};

export const option = (choice: string, leads: string, recommended: string | null = null, preview: [string, string][] = []): Option => ({ choice, leads, recommended, preview });

/** The projects whose agents ask, as a person reads their names. */
export const PROJECTS = { returns: 'Returns portal', rates: 'Carrier rates', recipes: 'Rezepte', garden: 'Garden planner', till: 'Till reports', halden: 'Intake' };
export type Project = keyof typeof PROJECTS;
type Kind = 'decision' | 'consent' | 'steps';
type Given = Partial<Omit<Shown, 'kind'>> & { text: string; context: string; since: string; asks?: string | null; for?: string | null };
export function ask(project: Project, item: string, kind: Kind, { since, for: person = null, asks = null, ...shown }: Given): Item {
  const full: Shown = {
    kind, short: shown.text, details: null, options: [], agree: null, steps: [], does: null, files: [], links: [], weight: 0, stands: null, stands_short: null, meanwhile: null, without: null,
    permanent: kind === 'consent', permanent_says: null, by: null, was: null, ...shown,
  };
  full.files = full.files.map((one) => ({ ...one }));
  return { desk: 'attic', area: project === 'halden' ? 'Halden' : 'Home', item, project: PROJECTS[project], kind, print: `print of ${item}`, asks, since, for: person, shown: full, now: { later: null } };
}
const step = (text: string, more: { open?: string; copy?: string } = {}) => ({ text, open: null, copy: null, ...more });

/** The questions of docs/prototype.html, with the numbers that the desk has given them. The next one that somebody asks is 141. */
export const ASKS = {
  returns: () => ask('returns', '121', 'decision', { since: clock('10:12'), weight: 3, stands: 'The returns form waits for this.', text: 'How long can a customer send things back?', context: 'The form tells a customer how many days are left. The contract with the warehouse allows up to 60.',
    details: '### Where the number is used\n\nIn the form, in the mail after the purchase and on the label.\n\n### What the law says\n\nAt least 14 days from the day the parcel came.',
    options: [option('30 days', 'A later return goes to a person.', 'Nine of ten come within 21 days.'), option('14 days', 'The shortest the law allows.'), option('60 days', 'All that the contract allows.')], meanwhile: 'The other pages of the form are being built.' }),
  mail: () => ask('rates', '122', 'consent', { for: 'Hanna Wilk', since: clock('9:58'), by: clock('16:00'), text: 'Can this mail go to three carriers?', context: 'Three carriers can give a price for 2027. They need our volumes and the list of depots first.',
    agree: { to: 'Alder Parcel, Brook Express, Tern Post', place: 'By mail, from your address', text: ['Rates for 2027', 'Good morning,\nwe are choosing carriers for 2027. The table shows how many parcels left each depot this year.', 'Please send your price per parcel by 15 January, for each depot separately.', 'If you cannot serve a depot, leave its row empty.', 'Kind regards,\nHanna Wilk'].join('\n\n') },
    files: [FILES.volumes, FILES.depots, FILES.lastYear], does: 'The mail goes out at once, one to each carrier.', meanwhile: 'The table for comparing prices is being made.', without: 'Nothing goes out.' }),
  terms: () => ask('returns', '132', 'consent', { for: 'Hanna Wilk', since: clock('10:20'), text: 'Can this page about returns go live?', context: 'Customers read it before they send something back.',
    agree: { to: 'everybody who visits the shop', place: 'On the website, under “Returns”', text: ['# Sending things back', 'You have **30 days** from the day your parcel came. After that, write to us.', '## What it costs',
      '| Parcel | You pay | When the money comes |\n|---|---|---|\n| up to 2 kg | nothing | within 5 working days |\n| up to 10 kg | 4 dollars | within 5 working days |\n| heavier | what the carrier asks | after we have seen it |', '## How it works',
      '1. Open the form and type the number of your order.\n2. Print the label, or show the code at a parcel machine.\n3. Hand the parcel in within a week.', 'What we cannot take back:', '- opened cosmetics,\n- things made to your measure,\n- gift cards.',
      'More about your rights: [the consumer office](https://consumer-office.example/returns).', 'The answer of our form looks like this:', '```\nOrder 2041, 2 items\nReturn until 14 April\n```'].join('\n\n') },
    does: 'The new page is there within a minute.', without: 'The old page stays.' }),
  texts: () => ask('returns', '123', 'steps', { since: clock('9:30'), weight: 2, stands: 'Messages to customers wait for this.', text: 'Switch on text messages at the provider', context: 'Customers should get a text when their money is on the way. The provider lets only you sign in.',
    steps: [step('Open the settings and sign in.', { open: 'https://textprovider.example/settings' }), step('Turn on “Outgoing messages”.'), step('Paste this as the sender name and save.', { copy: 'ReturnsPortal' })], does: 'One message goes to your own phone as a trial.', without: 'Customers get a mail, as today.' }),
  label: () => ask('returns', '124', 'decision', { since: clock('9:12'), short: 'The line to cut on the label', text: 'Is the line to cut easy to find on this label?', context: 'A customer prints this label and sticks it on the parcel. The lower part stays with the customer.',
    options: [option('Yes, print it so', 'The label goes into the form today.', 'Five of five people found the line at once.'), option('Make the line thicker', 'The label is drawn anew and comes back here.')], files: [FILES.label, FILES.small, FILES.walk, FILES.film], meanwhile: 'The code for a parcel machine is being added.' }),
  photos: () => ask('returns', '131', 'decision', { since: clock('8:55'), short: 'Photographs of returned goods', text: 'How long do we keep photographs of returned goods?',
    context: ['A clerk photographs each thing that comes back damaged. Nobody has thrown a photograph away so far, and 41,000 have gathered.',
      '## What each way costs', '| Kept for | Photographs | A month |\n|---|---|---|\n| 3 months | 6,000 | 2 dollars |\n| a year | 24,000 | 7 dollars |\n| for good | grows by 24,000 a year | 7 dollars more each year |',
      '## Who looks at them', 'The warehouse, in the first week. After that only when a customer complains:', '- 212 complaints this year,\n- 209 of them within **three months**,\n- the latest after seven months.',
      '## What the law says', 'A photograph with a name or an address on it may not be kept longer than it is needed.'].join('\n\n'),
    details: '### Where they lie\n\nIn the storage of the shop, one file for each photograph.', meanwhile: 'New photographs are kept as before.',
    options: [option('A year', 'Older ones are thrown away every night.', 'Every complaint of this year would still have its photograph.'), option('Three months', 'Three complaints a year would have none.'), option('For good', 'Somebody has to cover names and addresses first.')] }),
  idea: () => ask('returns', '125', 'decision', { since: clock('15:00', -1), asks: 'Depots • Lead', text: 'Print the label at a parcel machine', context: 'One customer in six has no printer. A parcel machine can print the label from a code.\n\nTwo carriers have such machines today.', options: [option('Build it', 'It comes after the form.'), option('Leave it', 'A customer without a printer writes to somebody.')] }),
  merge: () => ask('returns', '126', 'steps', { since: clock('10:20'), weight: 1, stands: 'The form goes live with this.', text: 'The returns form is ready to go live', context: 'Everything is checked. It goes live when you let it in on GitHub, under your own name there.',
    steps: [step('Look through the change on GitHub.', { open: 'https://github.com/hannawilk/returns-portal/pull/31' }), step('Let it in.')], does: 'The form goes live.' }),
  recipes: () => ask('recipes', '127', 'decision', { since: clock('14:00', -1), meanwhile: 'Die Liste zeigt jede Zutat bei ihrem Rezept.', short: 'Zutaten zusammenfassen?', text: 'Soll die Wocheneinkaufsliste gleiche Zutaten zusammenfassen?', context: 'Zwei Rezepte derselben Woche brauchen rote Bohnen. Die Liste kann Bohnen einmal zeigen, mit der Summe, oder zweimal, bei jedem Rezept.',
    options: [option('Einmal, mit der Summe', 'Eine kurze Liste. Ein Tippen zeigt den Rest.', 'So kauft niemand die Bohnen zweimal.'), option('Bei jedem Rezept', 'Eine lange Liste, gut bei Lebensmittelallergien.')] }),
  halden: () => ask('halden', '90001', 'decision', { since: clock('9:41'), meanwhile: 'Both lists stay.', text: 'Which list of carriers is the right one?', context: 'Two lists came by mail, from March and from May. They differ in four addresses.', options: [option('The one from May', 'The March list is put aside.', 'Two of the four addresses were checked by phone.'), option('The one from March', 'The four new addresses are dropped.')] }),
  halden2: () => ask('halden', '90002', 'decision', { since: clock('10:05'), meanwhile: 'Drivers call the depot.', short: 'The phone number of a customer', text: 'May a driver see the phone number of a customer?', context: 'Drivers ask for it when nobody opens the door.', options: [option('Only on the day of delivery', 'It disappears in the evening.', 'A driver needs it for one day.'), option('No', 'The driver calls the depot.')] }),
  money: () => ask('returns', '128', 'decision', { since: clock('10:38'), weight: 3, stands: 'The payments wait for this.', permanent: true, permanent_says: 'Money that was paid back stays with the customer.', text: 'Pay back the delivery too?', context: 'When a customer returns the whole order, the law asks for the delivery as well. When only a part comes back, the shop decides. 14 returns wait for their money.',
    options: [option('Only for a whole order', 'What the law asks for.', 'The law asks for no more.'), option('Always', 'About 4 dollars more on every second return.')] }),
  pay: () => ask('returns', '129', 'consent', { for: 'Hanna Wilk', since: clock('10:05'), text: 'Can this go to the 14 people who wait?', context: 'They asked when their money comes.', without: 'Nothing goes out.', agree: { to: '14 customers', place: 'By mail, from your address', text: 'Your money is on the way. It arrives within five working days.\n\nReturns portal' } }),
  contract: () => ask('rates', '130', 'decision', { since: clock('8:20'), meanwhile: 'The other parts of the contract are being written.', permanent: true, short: 'Paying the carriers in 2027', permanent_says: 'The contracts hold for a year.', text: 'Which way of paying the carriers for 2027 should the contracts say?',
    context: ['Every carrier will get the same contract, so there is one way of paying for all. It holds for a year.', 'This year each parcel had its own price, and the bill had 41,000 lines. Checking it took one person four days every month, and 212 lines were wrong.', 'A price for each depot makes the bill one page long. It costs a little more when a month is weak, because the price is set for the volumes of a usual month.', 'A flat price for a month is the easiest to plan. Two of the three carriers will not sign it for more than 10,000 parcels a month, and in December there are 14,000.', 'The contracts go to a lawyer on Friday. After that a change costs a new round with all three.'].join('\n\n'),
    details: '### How the numbers were counted\n\nFrom the bills of January to November, all three carriers.', links: ['https://alder-parcel.example/terms-2027'],
    options: [
      option('A price for each depot', 'The bill is one page long, and checking it takes an hour. A weak month costs a little more, because the price is set for the volumes of a usual one. Counted from the bills of January to November, that is about 300 dollars a year. All three carriers agree to it, and nothing has to change in the way parcels are packed or handed over.', 'It saves four days of work every month.', [['Bill', '1 page'], ['Checking', '1 hour a month'], ['Carriers', '3 of 3']]),
      option('A price for each parcel', 'As this year. It is exact to the cent, because every parcel is counted alone. The bill has about 41,000 lines, and one person checks it for four days every month. This year 212 lines were wrong, and most of them were found only after the money had left. A tool that checks the lines would have to be built first.', null, [['Bill', '41,000 lines'], ['Checking', '4 days a month'], ['Carriers', '3 of 3']]),
      option('A flat price for a month', 'The easiest to plan, because every bill is the same. Two of the three carriers will not sign it for more than 10,000 parcels a month, and in December there are 14,000. So one carrier would take everything, and there is no other when that one fails.', null, [['Bill', '1 line'], ['Checking', 'none'], ['Carriers', '1 of 3']]),
      option('Let each carrier choose', 'Three kinds of bills to check, and three kinds of contracts for the lawyer. The carriers would be glad, and the contracts could go out a week earlier. Comparing the carriers at the end of the year becomes hard.', null, [['Bill', '3 kinds'], ['Checking', '2 days a month'], ['Carriers', '3 of 3']]),
    ] }),
};
export type Name = keyof typeof ASKS;
/** By which name each of them stands in the list of the page: by its number. */
export const ROW = Object.fromEntries(Object.entries(ASKS).map(([name, make]) => [name, make().item])) as Record<Name, string>;

/** More of them, for the page on its worst day. */
const MORE = ['On which day should the weekly report come?', 'May the old depot list be thrown away?', 'What should a customer see when the parcel is lost?', 'Is the word “refund” right for a change of size?', 'Who may see the addresses of customers?', 'Should the till report count gift cards as sales?', 'Can the watering plan use the forecast?', 'Which beds stay empty this year?', 'Does a parcel machine need a code of its own?', 'Is a parcel without a label a return?', 'Should Saturday count as a working day?', 'What happens to a return without an order number?'];
export const more = (at: number): Item => ask((['garden', 'till', 'returns', 'rates'] as const)[at % 4]!, `${200 + at}`, 'decision', {
  since: at < 6 ? clock(`8:${10 + at * 5}`) : at < 14 ? clock('11:00', -1) : clock('11:00', -2), weight: at % 9 === 0 ? 3 : 0, stands: at % 9 === 0 ? at === 0 ? 'The report waits for this.' : 'Work has stopped.' : null, short: 'More', meanwhile: at === 0 ? null : 'It stays as it is today.', text: MORE[at % MORE.length] as string,
  context: at === 0 ? 'The report counts the seven days before it.' : 'The project can go two ways here and needs one word from you.',
  options: at === 0 ? [option('Monday morning', 'It covers the whole week before.', 'Most orders come at the weekend.'), option('Friday afternoon', 'It leaves the weekend out.')] : [option('The first way', 'As the project has it today.', 'Nothing has to be built.'), option('The second way', 'A little more work, once.')],
});

/** The desk gives them in the order of docs/design.md, part 3: where work has stopped, then the heavier, then the older. */
export const inOrder = (items: Item[]): Item[] => items.toSorted((a, b) => Number(b.shown.stands !== null) - Number(a.shown.stands !== null) || b.shown.weight - a.shown.weight || a.since.localeCompare(b.since));

export const key = (device: string, keeper: string | null, more: Partial<Key> = {}): Key => ({ id: `key of ${device}`, name: null, device, keeper, here: false, since: clock('9:00', -50), used: null, copies: true, why: null, vouched: null, ended: null, ...more });
