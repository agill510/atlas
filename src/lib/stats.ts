import { BY_CC, byNewest, CONT_TOTAL, CONTINENTS, COUNTRIES, km, TOTAL, yearOf, type Continent } from './geo';
import type { State } from './types';

const WORLD_AREA = COUNTRIES.reduce((a, c) => a + c.a, 0);

export function worldStats(s: State) {
  const been = [...new Set(s.visits.map((v) => v.cc))].filter((cc) => BY_CC[cc]);
  const perCont = Object.fromEntries(CONTINENTS.map((c) => [c.k, 0])) as Record<Continent, number>;
  for (const cc of been) perCont[BY_CC[cc].k]++;
  const continents = CONTINENTS.filter((c) => perCont[c.k] > 0).length;
  const area = been.reduce((a, cc) => a + BY_CC[cc].a, 0);

  // First year each country was visited (dated trips only) -> new countries per year.
  const first: Record<string, number> = {};
  for (const v of s.visits) {
    const y = yearOf(v);
    if (y != null && (first[v.cc] == null || y < first[v.cc])) first[v.cc] = y;
  }
  const years = Object.values(first);
  const perYear: { year: number; n: number }[] = [];
  if (years.length) {
    const lo = Math.min(...years);
    const hi = Math.max(...years);
    for (let y = lo; y <= hi; y++) perYear.push({ year: y, n: years.filter((x) => x === y).length });
  }

  const counts: Record<string, number> = {};
  for (const v of s.visits) counts[v.cc] = (counts[v.cc] ?? 0) + 1;
  const most = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  const home = s.home ? BY_CC[s.home] : undefined;
  let far: { cc: string; km: number } | null = null;
  if (home) for (const cc of been) if (cc !== home.cc) {
    const d = km(home.ll, BY_CC[cc].ll);
    if (!far || d > far.km) far = { cc, km: d };
  }
  const bySize = [...been].sort((a, b) => BY_CC[b].a - BY_CC[a].a);
  const recent = [...s.visits].sort(byNewest).map((v) => v.cc).filter((cc, i, a) => a.indexOf(cc) === i);
  const dated = s.visits.filter((v) => yearOf(v) != null).sort(byNewest);

  return {
    count: been.length,
    pct: (been.length / TOTAL) * 100,
    continents,
    perCont,
    contTotal: CONT_TOTAL,
    areaPct: (area / WORLD_AREA) * 100,
    perYear,
    trips: s.visits.length,
    most: most && most[1] > 1 ? { cc: most[0], n: most[1] } : null,
    far,
    biggest: bySize[0] ?? null,
    smallest: bySize[bySize.length - 1] ?? null,
    recent,
    firstYear: years.length ? Math.min(...years) : null,
    lastYear: years.length ? Math.max(...years) : null,
    firstTrip: dated[dated.length - 1] ?? null,
  };
}

/** "014" style zero padded counter. */
export const pad3 = (n: number) => String(Math.max(0, Math.round(n))).padStart(3, '0');
export const pad2 = (n: number) => String(Math.max(0, Math.round(n))).padStart(2, '0');
export const pctLabel = (p: number) => (p > 0 && p < 1 ? p.toFixed(1) : String(Math.round(p)));
export const distNum = (k: number, units: 'mi' | 'km' = 'mi') => Math.round(units === 'mi' ? k * 0.621371 : k).toLocaleString('en-US');

/** Age on a trip from a birth key (YYYY-MM or YYYY) and a trip key (YYYY-MM or YYYY). Null when either year is unknown. */
/** Age on a trip for display: "20", or "~20" when the trip or the birthday has no month and the middle of the year was used. */
export function ageLabel(born: string | null | undefined, when: string | null): string | null {
  const a = ageAt(born, when);
  if (a == null) return null;
  return born!.length >= 7 && when!.length >= 7 ? String(a) : `~${a}`;
}

export function ageAt(born: string | null | undefined, when: string | null): number | null {
  if (!born || !when || !/^\d{4}/.test(born) || !/^\d{4}/.test(when)) return null;
  const by = Number(born.slice(0, 4)), wy = Number(when.slice(0, 4));
  const bm = born.length >= 7 ? Number(born.slice(5, 7)) : 6.5;
  const wm = when.length >= 7 ? Number(when.slice(5, 7)) : 6.5;
  const a = Math.floor((wy * 12 + wm - (by * 12 + bm)) / 12);
  return a >= 0 && a < 120 ? a : null;
}
