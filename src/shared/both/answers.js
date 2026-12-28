/** What can be picked at a text to agree to and at steps. It is the same at each of them, so no question carries it. */
const [CONSENT, STEPS] = [[{ code: 'approve' }, { code: 'drop' }], [{ code: 'done' }]];
/** An answer to one of these can be taken back once its question says so, and may come from everybody who answers there. A kind that this program does not know counts as the strictest. */
const isLight = (kind) => kind === 'decision' || kind === 'steps';
/** Whether each answer to it takes a finger. Only an exact `false` says that it can be undone. */
export const needsFinger = ({ kind, shown }) => !(isLight(kind) && shown.permanent === false);
/** Whether this person may answer it. A question that names nobody is for everybody who answers there; a text to agree to that names nobody, or does not say so, can be signed by nobody. */
export const isFor = ({ kind, for: whose }, person) => typeof person === 'string' && (whose === person || (whose === null && isLight(kind)));
/** Nobody can sign it. */
export const isForNobody = ({ kind, for: whose }) => whose === null && !isLight(kind);
/** Whether they have put it off themselves. */
export const isPutOff = ({ now: { later = null } }) => later !== null && later.person === null;
/** Whether it waits for this person now: it names them, or nobody. By this the page counts and the number on the icon. */
export const waitsFor = (question, person) => (question.for === person || question.for === null) && !isPutOff(question);
/** What a notification says it is about when it is the page itself. */
export const THE_PAGE = 'the page';
/** The answers of a question in their order, counted from 1 in what is signed. */
export const answersOf = ({ kind, shown }) => kind === 'consent' ? CONSENT : kind === 'steps' ? STEPS : shown.options;
/** The word for an answer that is the same at each of its kind, or null. */
export const codeOf = (question, pick) => pick === null ? null : answersOf(question)[pick - 1]?.code ?? null;
