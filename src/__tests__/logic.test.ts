import { describe, expect, it } from '@jest/globals';

import { citiesOf } from '../lib/cities';
import { demoState } from '../lib/demo';
import { importCsv, parseWhen, tripsCsv } from '../lib/exportCsv';
import { BY_CC, COUNTRIES, CONT_TOTAL, coords, km, localTime, searchCountries, TOTAL } from '../lib/geo';
import { shapes } from '../lib/shapes';
import { ageAt, ageLabel, worldStats } from '../lib/stats';
import type { State } from '../lib/types';

const empty: State = { onboarded: true, name: 'A', home: 'US', visits: [], want: [] };
const v = (cc: string, date: string | null, at = 0) => ({ id: cc + date + at, cc, date, at });

describe('world data', () => {
  it('has 197 countries split over six continents', () => {
    expect(TOTAL).toBe(197);
    expect(Object.values(CONT_TOTAL).reduce((a, b) => a + b, 0)).toBe(197);
  });
  it('has an outline for every country but Tuvalu (too small for the 50m map; drawn as a dot)', () => {
    const ids = new Set(shapes().map((f) => f.id));
    expect(COUNTRIES.filter((c) => !ids.has(c.cc)).map((c) => c.cc)).toEqual(['TV']);
  });
  it('has a working time zone for every country', () => {
    expect(COUNTRIES.filter((c) => !localTime(c.tz)).map((c) => c.cc)).toEqual([]);
  });
  it('searches by name, code and capital', () => {
    expect(searchCountries('jap')[0].cc).toBe('JP');
    expect(searchCountries('fr')[0].cc).toBe('FR');
    expect(searchCountries('kathmandu')[0].cc).toBe('NP');
  });
  it('measures distances and formats coordinates', () => {
    expect(Math.round(km(BY_CC.GB.ll, BY_CC.FR.ll) / 100)).toBeGreaterThan(3);
    expect(coords([-33.9, 151.2])).toBe('33.9 S  151.2 E');
  });
});

describe('stats', () => {
  const s = worldStats({ ...empty, visits: [v('FR', '2018-06'), v('FR', '2023-01'), v('JP', '2023-04'), v('MX', null), v('BR', '2019')] });
  it('counts distinct countries, continents and share of the world', () => {
    expect([s.count, s.continents, s.trips]).toEqual([4, 4, 5]);
    expect(Math.round(s.pct * 10) / 10).toBe(2);
  });
  it('counts new countries per year by first visit', () => {
    expect(s.perYear).toEqual([{ year: 2018, n: 1 }, { year: 2019, n: 1 }, { year: 2020, n: 0 }, { year: 2021, n: 0 }, { year: 2022, n: 0 }, { year: 2023, n: 1 }]);
  });
  it('finds the most visited and the farthest from home', () => {
    expect(s.most).toEqual({ cc: 'FR', n: 2 });
    expect(s.far?.cc).toBe('JP');
  });
});

describe('csv', () => {
  it('round-trips trips and the want list', () => {
    const st = { ...empty, ...demoState() } as State;
    const csv = tripsCsv(st);
    const r = importCsv(empty, csv);
    expect(r.state.visits.length).toBe(st.visits.length);
    expect(r.state.want).toEqual(st.want);
    expect(importCsv(r.state, csv).added).toBe(0);
  });
  it('reads dates in the app wording', () => {
    expect([parseWhen('June 2024'), parseWhen('Sometime in 2019'), parseWhen('Date unknown'), parseWhen('2024-06-10')]).toEqual(['2024-06', '2019', null, '2024-06']);
  });
  it('matches countries by name when the code is missing', () => {
    expect(importCsv(empty, 'Country,When\nJapan,2020\nNowhere,2020\n').state.visits[0].cc).toBe('JP');
  });
});

describe('age on a trip', () => {
  it('uses months when both are known, and halves the year otherwise', () => {
    expect(ageAt('2004-03', '2024-02')).toBe(19);
    expect(ageAt('2004-03', '2024-03')).toBe(20);
    expect(ageAt('2004', '2024')).toBe(20);
    expect(ageAt(null, '2024')).toBeNull();
    expect(ageAt('2004-03', null)).toBeNull();
    expect(ageLabel('2004-03', '2024-05')).toBe('20');
    expect(ageLabel('2004-03', '2024')).toBe('~20');
    expect(ageLabel('2004', '2024-05')).toBe('~19');
    expect(ageLabel('2004-03', '--05')).toBeNull();
  });
});

describe('cities', () => {
  it('lists the biggest cities first for every country', () => {
    for (const c of COUNTRIES) expect(citiesOf(c.cc).length).toBeGreaterThan(0);
    const fr = citiesOf('FR');
    expect(fr[0].name).toBe('Paris');
    expect(fr[0].pop).toBeGreaterThan(fr[1].pop);
    expect(citiesOf('US')[0].state).toBe('NY');
  });
});
