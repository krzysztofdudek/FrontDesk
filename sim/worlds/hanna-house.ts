import { openHouse, type HouseOf } from '../house.ts';
import type { Written } from '../things/engine-room.ts';
import type { Item } from '../things/given.ts';
import { ASKS, NOW, PROJECTS, ZONE, type Name, type Project } from './hanna-asks.ts';

export const PAGE = 'https://attic.hanna.example:8443';
/** Where the page stands, and the name to which its keys belong. */
export type At = { page: string; site: string; /** The hour at which it opens, that of Wednesday morning when nothing is said. */ now?: string; /** What Engine Room says of her computers. */ engineRoom?: Written | null; /** No agent looks after all her projects. */ noLead?: boolean };
export const HERE: At = { page: PAGE, site: 'hanna.example' };
/** Hanna's own work, and that of Halden, each with a row of numbers of its own. */
/** The coordinator of her own work, on Attic. */
export const COORDINATOR = { on: 'Attic', title: 'Depots • Lead' };
const AREAS = [{ name: 'Home', first: 141, coordinator: COORDINATOR }, { name: 'Halden', first: 90001, coordinator: null }];

/** Hanna's house on Wednesday morning, with the real desk in it. Halden is an area of it with a computer of its own, and it has asked nothing when no name says so. */
export const house = (names: readonly Name[] = ['returns', 'merge', 'mail', 'label', 'money', 'recipes'], more: readonly Item[] = [], { page, site, now = NOW, engineRoom = null, noLead = false }: At = HERE, rights: HouseOf['rights'] = undefined) => {
  const asks = [...names.map((name) => ASKS[name]()), ...more];
  const project = (key: Project, computer: string, area = 'Home') => ({ key, name: PROJECTS[key], computer, area, asks: asks.filter((one) => one.project === PROJECTS[key]) });
  return openHouse({
    page, site, engineRoom, apart: noLead ? AREAS.map((area) => ({ ...area, coordinator: null })) : AREAS, rights,
    people: [{ name: 'Hanna Wilk', runsThePage: true, projects: [], areas: ['Home', 'Halden'] }, { name: 'Omar Lind', runsThePage: false, projects: [PROJECTS.returns], areas: ['Home'] }],
    projects: [project('returns', 'Attic'), project('rates', 'Studio'), project('recipes', 'Attic'), project('halden', 'Mill', 'Halden')],
  }, { start: now, zone: ZONE });
};
