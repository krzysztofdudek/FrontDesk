import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { inChromium } from './browser.ts';

const root = join(import.meta.dirname, '../..');
/** The one of the Home Screen of an iPhone, and the two of the manifest. */
export const ICONS = [180, 192, 512].map((size) => ({ size, path: join(root, `src/page/icon-${size}.png`) }));

async function drawnOn(page: Page, size: number): Promise<Uint8Array> {
  const drawing = await readFile(join(root, 'docs/icon.svg'), 'utf8');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${drawing}`);
  return page.screenshot();
}
export const drawIcon = (size: number) => inChromium((page) => drawnOn(page, size));

/** By how much the most different point of a colour differs, of 255. Another version of the browser may round the edge of a line in another way. */
export const farthest = (one: Uint8Array, other: Uint8Array) => inChromium((page) => page.evaluate(async (pictures) => {
  const [a, b] = await Promise.all(pictures.map(async (picture) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
    const pen = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
    pen.drawImage(image, 0, 0);
    return pen.getImageData(0, 0, image.width, image.height).data;
  }));
  return a!.length === b!.length ? a!.reduce((most, value, at) => Math.max(most, Math.abs(value - b![at]!)), 0) : 255;
}, [one, other].map((bytes) => Buffer.from(bytes).toString('base64'))));
