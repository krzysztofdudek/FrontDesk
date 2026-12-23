export type Written = 'written' | 'no room' | 'could not ask';
/** Lines in the order they came. A line that was half written when the power failed is none, for it was never called done; the first writing sets it aside. */
export type Journal = {
  /** The line is on the disk before this answers. */
  add(line: string): Promise<Written>;
  /** Changes nothing. "nothing there" is a journal that was never begun, or that somebody took away. */
  lines(): Promise<readonly string[] | 'nothing there' | 'could not ask'>;
  /** Only these lines stay. Until the end of this the ones before are there as they were. */
  keep(lines: readonly string[]): Promise<Written>;
};
