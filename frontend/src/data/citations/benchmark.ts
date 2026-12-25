/**
 * The Benchmark page's references: the citations only this page uses (the sources of the fines-counted sites), and the
 * sources each of its sections lists. A source several pages use sits in ../citations.ts. This file belongs to the page's
 * own unit of work.
 */

import type { Citation } from '@fasl-work/caos-app-shell';

export const BENCHMARK_CITATIONS: Citation[] = [
  {
    id: 'segarra2018',
    label: 'Segarra et al. 2018',
    citation:
      'Segarra, P., Sanchidrián, J. A., Navarro, J. and Castedo, R. (2018). The fragmentation energy-fan model in quarry ' +
      'blasts. Rock Mechanics and Rock Engineering 51:2175-2190. Open access, CC BY 4.0. The six El Aljibe blasts of 2018.',
    doi: '10.1007/s00603-018-1470-9',
  },
];

/** Section key to the ids its reference list shows, in that order. */
export const BENCHMARK_REFS: Record<string, string[]> = {
  'b-caveat': ['field2007', 'efron1979'],
  'b-verdict': ['roberts2017'],
  'b-methods': ['gelman2006', 'friedman2001', 'gneiting2007', 'ouchterlony2017', 'sanchidrian2022'],
  'b-arms': ['efron1979'],
  'b-persite': ['hudaverdi2010'],
  'b-comparison': ['kuznetsov1973'],
  'b-external': ['ouchterlony2017', 'segarra2018', 'sanchidrian2022', 'sanchidrian2017'],
  'b-published': ['kulatilake2012', 'hudaverdi2010'],
  'b-network': ['kulatilake2012'],
  'b-published-sieved': ['sanchidrian2023', 'sanchidrian2017', 'ouchterlony2017', 'segarra2018', 'sanchidrian2022'],
  'b-robustness': ['sui2025', 'roberts2017'],
  'b-live': ['kulatilake2012', 'sui2025'],
  'b-sites': ['hudaverdi2010', 'kulatilake2012', 'sui2025'],
  'b-arms-provenance': ['kuznetsov1973', 'hudaverdi2010', 'kulatilake2012', 'amoako2022', 'sui2025'],
};
