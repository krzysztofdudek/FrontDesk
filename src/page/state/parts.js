/** With so many the request still fits into what the desk reads of a stranger, and that is what a device has become whose key was taken away: it has to hear it. Of a longer talk the oldest parts come each time. */
const NAMED_MOST = 380;
/** The parts of the talk that this page has, for the desk to leave out. */
export const partsNamed = (parts) => [...parts.keys()].slice(-NAMED_MOST);

/** The whole talk, out of the parts that came and those that lie here already. Null when one is missing: then the page asks for everything. */
export function joined({ look, log = null }, parts) {
  if (log === null) return { look, parts: new Map() };
  const all = new Map(log.map(({ sum, all: came = parts.get(sum) }) => [sum, came]));
  return [...all.values()].every(Array.isArray) ? { look: { ...look, log: log.flatMap(({ sum }) => all.get(sum)) }, parts: all } : null;
}
