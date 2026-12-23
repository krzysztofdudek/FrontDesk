export { begin } from './acts/begin.ts';
export { compare } from './acts/compare.ts';
export { readAgain, type ReadAgain } from './acts/read-again.ts';
export type { Book } from './acts/write-down.ts';
export { doubtOf, type Compared, type Doubt } from './domain/doubt.ts';
export { comparedIn } from './domain/memory.ts';
export type { PageFiles } from './ports/page-files.ts';
export type { ServedPage } from './ports/served-page.ts';
export { DOUBTS } from './forms/doubts.ts';
