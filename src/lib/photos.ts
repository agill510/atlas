import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEMO } from './env';
import { type City, US_STATES } from './cities';
import { LANDMARKS } from './landmarks';
import type { Country } from './world';

/**
 * A photo for each country: the lead image of its best-known landmark's English Wikipedia article (free, no key),
 * falling back to its capital. Vector images (flags, maps) are skipped. Found URLs are remembered on the device.
 */
const KEY = 'atlas:photos:v2';
const cache = new Map<string, string | null>();
let loaded: Promise<void> | null = null;
const load = () =>
  (loaded ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) cache.set(k, v);
    })
    .catch(() => {}));
let saveT: ReturnType<typeof setTimeout> | null = null;
const save = () => {
  if (saveT) clearTimeout(saveT);
  saveT = setTimeout(() => {
    const out: Record<string, string> = {};
    cache.forEach((v, k) => v && (out[k] = v));
    AsyncStorage.setItem(KEY, JSON.stringify(out)).catch(() => {});
  }, 800);
};

const CAPITAL_FIX: Record<string, string> = { US: 'Washington, D.C.', MX: 'Mexico City', KR: 'Seoul', IN: 'New Delhi', GT: 'Guatemala City', PA: 'Panama City', KW: 'Kuwait City' };

type Page = { title: string; description?: string; thumbnail?: { source: string }; pageprops?: { disambiguation?: string } };
type Hit = { src: string; desc: string };

/** One Action API call (CORS via origin=*) for up to 50 titles: title asked -> lead image URL or null. */
async function leadImages(titles: string[]): Promise<Map<string, Hit | null>> {
  const out = new Map<string, Hit | null>(titles.map((t) => [t, null]));
  try {
    const u = new URL('https://en.wikipedia.org/w/api.php');
    const q: Record<string, string> = { action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', prop: 'pageimages|pageprops|description', piprop: 'thumbnail', pithumbsize: '1000', pilimit: '50', ppprop: 'disambiguation', titles: titles.join('|') };
    Object.entries(q).forEach(([k, v]) => u.searchParams.set(k, v));
    const r = await fetch(u.toString());
    if (!r.ok) return out;
    const d = await r.json();
    // Follow normalisation and redirects back to the title we asked for.
    const back = new Map<string, string>(titles.map((t) => [t, t]));
    for (const n of d?.query?.normalized ?? []) back.set(n.to, back.get(n.from) ?? n.from);
    for (const n of d?.query?.redirects ?? []) back.set(n.to, back.get(n.from) ?? n.from);
    for (const pg of (d?.query?.pages ?? []) as Page[]) {
      const asked = back.get(pg.title);
      const src = pg.thumbnail?.source;
      if (asked && src && !/\.svg/i.test(src) && !(pg.pageprops && 'disambiguation' in pg.pageprops)) out.set(asked, { src, desc: pg.description ?? '' });
    }
  } catch {
    /* offline or blocked: no photo */
  }
  return out;
}

/** Cards ask one by one; gather the asks for a moment and send them 50 at a time. */
let queue: { title: string; done: (u: Hit | null) => void }[] = [];
let flushT: ReturnType<typeof setTimeout> | null = null;
function leadImage(title: string): Promise<Hit | null> {
  return new Promise((done) => {
    queue.push({ title, done });
    flushT ??= setTimeout(async () => {
      const batch = queue;
      queue = [];
      flushT = null;
      const titles = [...new Set(batch.map((b) => b.title))];
      const found = new Map<string, Hit | null>();
      for (let i = 0; i < titles.length; i += 50) (await leadImages(titles.slice(i, i + 50))).forEach((v, k) => found.set(k, v));
      batch.forEach((b) => b.done(found.get(b.title) ?? null));
    }, 60);
  });
}

export async function countryPhoto(c: Country): Promise<string | null> {
  if (DEMO) return null;
  await load();
  if (cache.has(c.cc)) return cache.get(c.cc) ?? null;
  const url = (await leadImage(LANDMARKS[c.cc] ?? c.n))?.src ?? (c.cap ? (await leadImage(CAPITAL_FIX[c.cc] ?? c.cap))?.src ?? null : null);
  if (url) {
    cache.set(c.cc, url);
    save();
  }
  return url;
}

const PLACE = /city|town|capital|commune|municipal|metropol|port|settlement|seat|prefecture|province|district|county|borough|village|urban|largest/i;

/** A city's photo: its own article's lead image, trying "Name", then "Name, State" (US) or "Name, Country". */
export async function cityPhoto(c: Country, city: City): Promise<string | null> {
  if (DEMO) return null;
  await load();
  const key = `${c.cc}/${city.name}`;
  if (cache.has(key)) return cache.get(key) ?? null;
  const plain = await leadImage(city.name);
  let url = plain && PLACE.test(plain.desc) ? plain.src : null;
  if (!url) url = (await leadImage(`${city.name}, ${city.state ? US_STATES[city.state] ?? c.n : c.n}`))?.src ?? null;
  if (url) {
    cache.set(key, url);
    save();
  }
  return url;
}
