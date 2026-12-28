import { openHouse, type HouseOf } from '../house.ts';
import { NOW, ZONE } from './hanna-asks.ts';
import { PAGE } from './hanna-house.ts';

export const [LEAD, OTHER, COORDINATOR] = [{ id: 'thread-returns', title: 'Returns portal • Lead' }, { id: 'thread-other', title: 'Another matter' }, { id: 'thread-home', title: 'Depots • Lead' }];
/** One desk for two areas: Studio and Attic belong to Home, whose coordinator works on Attic, and Mill belongs to Halden. `name`: that of the desk. */
export async function twoAreas(rights?: HouseOf['rights'], start = NOW, hers = ['Home', 'Halden'], confirms: HouseOf['confirms'] = [], name = 'attic') {
  const at = await openHouse({
    page: PAGE, site: 'hanna.example', name, rights, confirms, people: [
      { name: 'Hanna Wilk', runsThePage: true, projects: [], areas: hers }, { name: 'Omar Lind', runsThePage: false, projects: ['Returns portal'], areas: ['Home'] },
      { name: 'Lena Falk', runsThePage: false, projects: ['Returns portal'], areas: ['Halden'] }, { name: 'Nils Berg', runsThePage: false, projects: ['Returns portal'], areas: [] },
    ],
    apart: [{ name: 'Home', first: 1001, coordinator: { on: 'Attic', title: COORDINATOR.title } }, { name: 'Halden', first: 90001, coordinator: null }],
    projects: [{ key: 'returns', name: 'Returns portal', computer: 'Studio', asks: [] }, { key: 'recipes', name: 'Rezepte', computer: 'Attic', asks: [] }, { key: 'intake', name: 'Intake', computer: 'Mill', area: 'Halden', asks: [] }],
  }, { start, zone: ZONE });
  return { at, studio: at.own.computer('Studio'), attic: at.own.computer('Attic'), mill: at.own.computer('Mill') };
}
