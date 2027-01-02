import { put } from './step.js';

/** What this device keeps when the page is closed. */
export function toKeep(state) {
  const ofDesk = new Set((state.given?.log ?? []).map(({ id }) => id));
  return {
    stopping: Object.fromEntries(Object.entries(state.stopping).filter(([id]) => ofDesk.has(id))), drafts: ['find', 'limit-day', 'limit-month'].reduce((drafts, field) => put(drafts, field), state.drafts), saw: state.saw, sending: state.sending,
    hadLead: state.given?.you.coordinator ?? state.hadLead, ...state.hadAgents ? { hadAgents: true } : {}, offered: state.offered, stayed: state.stayed,
  };
}
