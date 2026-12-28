import { agents } from '../../words/sentences/agents.js';
import { sent } from '../../words/sentences/sent.js';
import { el, press } from './parts.js';

/** The two lists that stand beside each other where the page shows agents. */
export const tabs = (now) => el('nav', 'tabs', [['home', agents.title], ['sent', sent.title]].map(([place, name]) => press('go', place, '', [name], place === now ? { pressed: true } : {})));
