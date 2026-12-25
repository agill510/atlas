// Builds src/lib/shapes.json: Natural Earth 50m countries (via world-atlas), simplified, each geometry's id set to its ISO alpha-2 code ('' for land outside the 197).
const path = require('path');
const NM = process.argv[2];
const req = (m) => require(path.join(NM, m));
const all = req('world-countries');
const simp = req('topojson-simplify');
const topo = JSON.parse(JSON.stringify(req('world-atlas/countries-50m.json')));
const keep = new Set(all.filter((c) => c.unMember || ['XK', 'TW', 'PS', 'VA'].includes(c.cca2)).map((c) => c.cca2));
const byNum = Object.fromEntries(all.map((c) => [c.ccn3, c.cca2]));
const byName = { Somaliland: 'SO', Kosovo: 'XK', 'N. Cyprus': 'CY' };
for (const g of topo.objects.countries.geometries) {
  const cc = g.id ? byNum[g.id] : byName[g.properties.name];
  g.id = cc && keep.has(cc) ? cc : '';
  delete g.properties;
}
delete topo.objects.land;
let t = simp.presimplify(topo);
t = simp.simplify(t, simp.quantile(t, Number(process.argv[4] || 0.25)));
t = simp.filter(t, simp.filterWeight(t, simp.quantile(t, 0.02)));
t = req('topojson-client').quantize(t, 1e4);
require('fs').writeFileSync(process.argv[3], JSON.stringify(t));
console.log(Math.round(JSON.stringify(t).length / 1024) + 'KB', new Set(t.objects.countries.geometries.map((g) => g.id)).size - 1, 'countries with shapes');
