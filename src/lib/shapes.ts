import type { Feature, GeoJsonProperties, Geometry } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

import raw from './shapes.json';

export type Shape = Feature<Geometry, GeoJsonProperties> & { id: string };

let cache: Shape[] | null = null;
/** Country outlines (Natural Earth 50m, simplified). id is the ISO alpha-2 code, '' for land outside the 197. */
export function shapes(): Shape[] {
  if (cache) return cache;
  const t = raw as unknown as Topology<{ countries: GeometryCollection }>;
  const fc = feature(t, t.objects.countries);
  cache = fc.features as Shape[];
  return cache;
}
