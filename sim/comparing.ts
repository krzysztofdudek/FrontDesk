import { doubtOf, type Compared } from '../src/print/domain/doubt.ts';
import { pageOf, printOf, type Installation } from '../src/print/domain/page.ts';
import { changedIn, installationOf } from './things/installation.ts';
import { openWorld, type Computer, type Description, type World } from './world.ts';

/** A round of the carrier and the second look after it, at the latest. */
export const ROUND = 80_000;
export const PLANTED = "import './state/screen.js'; signSomethingElse();";

/** A world in which every computer has seen the right page. */
export async function openedAfterARound(description: Description) {
  const world = await openWorld(description);
  await world.pass(ROUND);
  return { world, desk: world.desk, attic: world.computers['Attic'] as Computer, studio: world.computers['Studio'] as Computer };
}

/** As many files as the real page has, for whatever hangs on how long a whole look takes. Most of them are asked for before `/start.js`. */
export const LARGE = installationOf('1.0.1', Object.fromEntries(Array.from({ length: 74 }, (_, n) => [`src/page/draw/part-${n}.js`, `export const part = ${n};`])));
/** The same, and the page is that large. */
export async function openedWithMany(description: Description) {
  const opened = await openedAfterARound(description);
  for (const computer of [opened.attic, opened.studio]) await computer.install(LARGE);
  serve(opened.world, LARGE);
  await opened.world.pass(2 * ROUND);
  return opened;
}

/** What a computer wrote into `doubts.json` about its one page. */
export function pageAt(computer: Computer): Compared {
  const [page, ...more] = computer.doubts() ?? [];
  if (!page || more.length) throw new Error(`${computer.name} wrote about ${more.length + (page ? 1 : 0)} pages`);
  return page;
}
export const whyAt = (computer: Computer) => doubtOf(pageAt(computer), computer.clock.now())?.why ?? null;

/** The desk starts with other files. */
export const serve = ({ desk }: World, installation: Installation) => { desk.installation = installation; desk.start(); };
export const plant = (world: World, text = PLANTED) => serve(world, changedIn(world.desk.installation, 'src/page/start.js', text));
export const pagePrintOf = (installation: Installation, { network }: World['desk']) => printOf(pageOf(installation, network));
