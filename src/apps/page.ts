import { pageOf, type PageFiles, type Served } from '../print/offers.ts';
import { fault } from '../shared/domain/fault.ts';

/** The files of the page, read once at the start. Nothing is served that does not stand in the list which every computer compares. */
export async function pageFrom(pageFiles: PageFiles, network: string): Promise<{ at(address: string): Served | null }> {
  const installed = await pageFiles.read();
  if (installed === 'could not ask') throw fault('the files of the page cannot be read');
  const page = pageOf(installed, network);
  return { at: (address) => page.get(address) ?? null };
}
