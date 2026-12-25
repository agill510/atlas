import { sortKey } from './dates';
import type { State, Visit } from './types';
import { COUNTRIES, type Continent, type Country } from './world';

export { COUNTRIES, type Continent, type Country };
export const TOTAL = COUNTRIES.length;

export const BY_CC: Record<string, Country & { i: number }> = Object.fromEntries(COUNTRIES.map((c, i) => [c.cc, { ...c, i }]));
export const country = (cc: string | null | undefined) => (cc ? BY_CC[cc] : undefined);

export const CONTINENTS: { k: Continent; name: string }[] = [
  { k: 'AF', name: 'Africa' },
  { k: 'AS', name: 'Asia' },
  { k: 'EU', name: 'Europe' },
  { k: 'NA', name: 'North America' },
  { k: 'SA', name: 'South America' },
  { k: 'OC', name: 'Oceania' },
];
export const CONT_NAME = Object.fromEntries(CONTINENTS.map((c) => [c.k, c.name])) as Record<Continent, string>;
export const CONT_TOTAL = Object.fromEntries(CONTINENTS.map((c) => [c.k, COUNTRIES.filter((x) => x.k === c.k).length])) as Record<Continent, number>;

/** "48.9 N  2.4 E" (Michroma has no degree sign) */
export const coords = ([lat, lon]: [number, number]) => `${Math.abs(lat).toFixed(1)} ${lat >= 0 ? 'N' : 'S'}  ${Math.abs(lon).toFixed(1)} ${lon >= 0 ? 'E' : 'W'}`;

/** Great-circle distance in km between two country centres. */
export function km(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r;
  const dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Search by name, code or capital; prefix matches first. */
export function searchCountries(q: string, list: Country[] = COUNTRIES): Country[] {
  const s = q.trim().toLowerCase();
  if (!s) return list;
  const starts = list.filter((c) => c.n.toLowerCase().startsWith(s) || c.cc.toLowerCase() === s);
  const rest = list.filter((c) => !starts.includes(c) && (c.n.toLowerCase().includes(s) || c.cap.toLowerCase().includes(s)));
  return [...starts, ...rest];
}

/** Local time in a country's capital, e.g. { hm: "14:05", ampm: "pm", h24: "14:05", offset: "UTC+1" }. */
export function localTime(tz: string, now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' }).formatToParts(now);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    const h = Number(get('hour'));
    const m = get('minute');
    const off = get('timeZoneName').replace('GMT', 'UTC');
    return { h24: `${String(h).padStart(2, '0')}:${m}`, h12: `${String(h % 12 || 12).padStart(2, '0')}:${m}`, ampm: h < 12 ? 'am' : 'pm', offset: off === 'UTC' ? 'UTC±0' : off };
  } catch {
    return null;
  }
}

/** Newest first: dated trips by date, then undated ones by when they were logged. */
export const byNewest = (a: Visit, b: Visit) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.at - a.at;
export const yearOf = (v: Visit) => (v.date && /^\d{4}/.test(v.date) ? Number(v.date.slice(0, 4)) : null);

export function visitedSet(s: State) {
  return new Set(s.visits.map((v) => v.cc));
}

/** The most recent country (for the globe marker). */
export function latest(s: State): string | null {
  return [...s.visits].sort(byNewest)[0]?.cc ?? null;
}
