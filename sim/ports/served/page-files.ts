import type { Installation } from '../../../src/served/domain/page.ts';
import type { PageFiles } from '../../../src/served/ports/page-files.ts';

/** `installed` is asked at each reading, so it can change meanwhile. Without it the files cannot be read. */
export const invented = (installed: () => Installation | null): PageFiles => ({
  read: async () => installed() ?? 'could not ask',
});
