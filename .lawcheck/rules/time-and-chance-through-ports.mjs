// A deadline of a request, AbortSignal.timeout, is no reading of the clock and stays allowed in an adapter.
import { TIME_AND_CHANCE } from './lib/project.mjs';
import { timeIn } from './lib/time.mjs';

export async function check({ files: [file] }) {
  if (TIME_AND_CHANCE.test(file.path)) return [];
  return (await timeIn(file)).map(({ line, what }) => ({ line, message: `${what}; ask the port clock or chance` }));
}
