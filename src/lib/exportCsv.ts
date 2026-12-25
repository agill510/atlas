import { MONTHS, niceDay, sortKey, uid } from './dates';
import { BY_CC, COUNTRIES } from './geo';
import type { State } from './types';

const cell = (v: string | number | undefined | null) => {
  const t = v == null ? '' : String(v);
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** Every trip (newest first), then the Want to go list, as a spreadsheet-friendly CSV. */
export function tripsCsv(s: State): string {
  const head = ['List', 'Country', 'Code', 'Continent', 'When', 'Cities', 'Note'];
  const trips = [...s.visits]
    .sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.at - a.at)
    .map((v) => ['Been', BY_CC[v.cc]?.n ?? v.cc, v.cc, BY_CC[v.cc]?.k, niceDay(v.date), v.cities, v.note]);
  const want = s.want.map((cc) => ['Want to go', BY_CC[cc]?.n ?? cc, cc, BY_CC[cc]?.k, '', '', '']);
  return '﻿' + [head, ...trips, ...want].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Split CSV text into rows of cells (handles quotes, doubled quotes, CRLF and a BOM). */
function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const monthIdx = (name: string) => MONTHS.findIndex((m) => m.toLowerCase().startsWith(name.slice(0, 3).toLowerCase()));
const p2 = (n: number) => String(n).padStart(2, '0');

/** Turn the export's wording back into the app's date keys. Also takes YYYY-MM and YYYY as typed. */
export function parseWhen(raw: string): string | null {
  const s = raw.trim();
  if (!s || (/unknown$/i.test(s) && !/,\s*year unknown/i.test(s))) return null;
  if (/^\d{4}-\d{2}$/.test(s) || /^\d{4}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(0, 7);
  let m = s.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[2]}-${p2(monthIdx(m[1]) + 1)}`;
  m = s.match(/^Sometime in (\d{4})$/i);
  if (m) return m[1];
  m = s.match(/^([A-Za-z]+),\s*year unknown$/i);
  if (m && monthIdx(m[1]) >= 0) return `--${p2(monthIdx(m[1]) + 1)}`;
  return null;
}

const findCc = (code: string, name: string) => {
  const c = code.trim().toUpperCase();
  if (BY_CC[c]) return c;
  const n = name.trim().toLowerCase();
  return COUNTRIES.find((x) => x.n.toLowerCase() === n)?.cc ?? null;
};

/** Add the trips in an exported CSV (nothing is removed; exact duplicates are skipped). */
export function importCsv(s: State, text: string): { state: State; added: number; skipped: number } {
  const rows = parseRows(text);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const [cList, cName, cCode, cWhen, cCities, cNote] = ['list', 'country', 'code', 'when', 'cities', 'note'].map(col);
  const next: State = { ...s, visits: [...s.visits], want: [...s.want] };
  let added = 0;
  let skipped = 0;
  let at = Date.now();
  for (const r of rows) {
    const cc = findCc(r[cCode] ?? '', r[cName] ?? '');
    if (!cc) { skipped++; continue; }
    if ((r[cList] ?? '').trim().toLowerCase() === 'want to go') {
      if (!next.want.includes(cc)) { next.want.push(cc); added++; }
      continue;
    }
    const date = parseWhen(r[cWhen] ?? '');
    const cities = (r[cCities] ?? '').trim() || undefined;
    if (next.visits.some((v) => v.cc === cc && v.date === date && (v.cities ?? '') === (cities ?? ''))) continue;
    next.visits.push({ id: uid(), cc, date, cities, note: (r[cNote] ?? '').trim() || undefined, at: at-- });
    added++;
  }
  return { state: next, added, skipped };
}
