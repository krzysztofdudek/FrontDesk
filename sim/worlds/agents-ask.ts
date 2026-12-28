import type { Question } from '../things/computer.ts';

const NOTHING = { details: null, options: [], agree: null, steps: [], does: null, files: [], links: [], weight: 0, stands: null, stands_short: null, meanwhile: null, without: null, permanent: false, permanent_says: null, by: null, was: null } as const;
/** What an agent hands in for one question of each kind. The sums of the files are made where they lie. */
export const decision = (more: Partial<Question> = {}): Question => ({
  kind: 'decision', short: 'Days for a return', text: 'How long can a customer send things back?', context: 'The form tells a customer how many days are left. The contract with the warehouse allows up to 60.', ...NOTHING,
  options: [{ choice: '30 days', leads: 'A later return goes to a person.', recommended: 'Nine of ten come within 21 days.', preview: [] }, { choice: '14 days', leads: 'The shortest the law allows.', recommended: null, preview: [] }],
  weight: 3, stands: 'The returns form waits for this.', stands_short: 'the returns form', ...more,
});
export const consent = (more: Partial<Question> = {}): Question => ({
  kind: 'consent', short: 'A mail to three carriers', text: 'Can this mail go to three carriers?', context: 'Three carriers can give a price for 2027.', ...NOTHING,
  agree: { text: 'Good morning,\n\nplease send your price per parcel by 15 January.', place: 'By mail, from your address', to: 'Alder Parcel, Brook Express, Tern Post' }, permanent: true, ...more,
});
export const steps = (more: Partial<Question> = {}): Question => ({
  kind: 'steps', short: 'Messages to customers', text: 'Switch on text messages at the provider', context: 'The provider lets only you sign in.', ...NOTHING,
  steps: [{ text: 'Open the settings and sign in.', open: 'https://textprovider.example/settings', copy: null }], ...more,
});
export const file = (name: string, more: Partial<Question['files'][number]> = {}) => ({ name, sha256: '0'.repeat(64), bytes: 1, type: 'image/png', says: null, goes_out: false, ...more });
