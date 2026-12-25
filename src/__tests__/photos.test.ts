import { expect, jest, test } from '@jest/globals';
import { countryPhoto } from '../lib/photos';
import { BY_CC } from '../lib/geo';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) }));
jest.mock('../lib/env', () => ({ DEMO: false }));

test('batches landmark lookups and follows redirects', async () => {
  const calls: string[] = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (u: string) => {
    calls.push(u);
    const titles = new URL(u).searchParams.get('titles')!.split('|');
    return {
      ok: true,
      json: async () => ({
        query: {
          normalized: [{ from: 'Grand-Place', to: 'Grand-Place' }],
          redirects: titles.includes('Eiffel Tower') ? [{ from: 'Eiffel Tower', to: 'Eiffel Tower (Paris)' }] : [],
          pages: [
            { title: 'Eiffel Tower (Paris)', thumbnail: { source: 'https://upload.wikimedia.org/a/1000px-Eiffel.jpg' } },
            { title: 'Machu Picchu', pageprops: { disambiguation: '' }, thumbnail: { source: 'https://x/m.jpg' } },
            { title: 'Lima', thumbnail: { source: 'https://upload.wikimedia.org/lima.jpg' } },
          ],
        },
      }),
    };
  });
  const [fr, pe] = await Promise.all([countryPhoto(BY_CC.FR), countryPhoto(BY_CC.PE)]);
  expect(fr).toBe('https://upload.wikimedia.org/a/1000px-Eiffel.jpg');
  expect(pe).toBe('https://upload.wikimedia.org/lima.jpg'); // disambiguation skipped, capital used
  expect(calls[0]).toContain('origin=*');
  expect(new URL(calls[0]).searchParams.get('titles')!.split('|').length).toBe(2);
});
