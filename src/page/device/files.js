/** Files that come from this device and go to it. */

/** SHA-256 in hex, of a text, of bytes or of a file. */
export async function sumOf(what) {
  const bytes = typeof what === 'string' ? new TextEncoder().encode(what) : what instanceof Blob ? await what.arrayBuffer() : what;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (one) => one.toString(16).padStart(2, '0')).join('');
}
/** The person chooses files, or none. Then nothing ever comes back. */
export function pick() {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  return new Promise((resolve) => { input.onchange = () => resolve([...input.files]); input.click(); });
}
export const copy = (text) => navigator.clipboard.writeText(text);

/** An address that only this page can open, for a picture. */
export const addressOf = (bytes, type) => URL.createObjectURL(new Blob([bytes], { type }));
/** Hands a file to the device, which knows what opens it. */
export function open(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
}
