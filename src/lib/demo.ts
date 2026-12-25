import type { State, Visit } from './types';

/** Sample trips for the demo (the live app starts empty). */
const TRIPS: [string, string | null, string?][] = [
  ['MX', '2014-07', 'Cancún, Tulum'],
  ['CA', '2016-08', 'Vancouver, Whistler'],
  ['GB', '2018-06', 'London'],
  ['FR', '2018-06', 'Paris, Nice'],
  ['IT', '2018-07', 'Rome, Florence'],
  ['IN', '2019-12', 'Delhi, Amritsar, Jaipur'],
  ['AE', '2019-12', 'Dubai'],
  ['MX', '2021-03', 'Mexico City'],
  ['ES', '2022-05', 'Barcelona, Madrid'],
  ['PT', '2022-05', 'Lisbon, Porto'],
  ['JP', '2023-04', 'Tokyo, Kyoto, Osaka'],
  ['KR', '2023-04', 'Seoul'],
  ['TH', '2024-01', 'Bangkok, Chiang Mai'],
  ['SG', '2024-01', null as unknown as string],
  ['IS', '2024-09', 'Reykjavík, Vík'],
  ['IN', '2025-01', 'Mumbai, Goa'],
  ['PE', '2025-06', 'Cusco, Lima'],
  ['NL', '2025-10', 'Amsterdam'],
  ['MA', null, 'Marrakech'],
];

export function demoState(): Partial<State> {
  let at = Date.now();
  const visits: Visit[] = TRIPS.map(([cc, date, cities]) => ({ id: `d${at}`, cc, date, cities: cities ?? undefined, at: at-- }));
  return { onboarded: true, name: 'Anmol', born: '2004-03', home: 'US', visits, want: ['NZ', 'BR', 'EG', 'ZA', 'GR'] };
}
