/** The memory of this browser. Where there is none, as in a private window, everything lasts as long as the page does. */
const [NAME, PLACE] = ['front-desk', 'kept'];
const instead = new Map();

const ended = (request) => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
let opening = null;
function opened() {
  const request = indexedDB.open(NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(PLACE);
  return ended(request);
}
/** Whether something is on the disk is said only when the whole step is. */
async function inPlace(mode, does) {
  opening ??= opened();
  const step = (await opening).transaction(PLACE, mode);
  const whole = new Promise((resolve, reject) => { step.oncomplete = resolve; step.onabort = () => reject(step.error); });
  const came = await ended(does(step.objectStore(PLACE)));
  await whole;
  return came;
}

export async function get(name) {
  try { return await inPlace('readonly', (place) => place.get(name)) ?? instead.get(name); } catch { return instead.get(name); }
}
export async function put(name, value) {
  try { await inPlace('readwrite', (place) => place.put(value, name)); instead.delete(name); } catch { instead.set(name, value); }
}
export async function drop(name) {
  instead.delete(name);
  try { await inPlace('readwrite', (place) => place.delete(name)); } catch { /** What is not there needs no taking away. */ }
}
