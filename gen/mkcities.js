// Builds src/lib/cities.json: each country's biggest cities (name, population, US state), from GeoNames via all-the-cities.
// Run from a folder where all-the-cities is installed: node <this repo>/gen/mkcities.js
const fs = require('fs');
const path = require('path');
const all = require(require.resolve('all-the-cities', { paths: [process.cwd()] }));
const SKIP = new Set(['Brooklyn', 'Queens', 'Manhattan', 'The Bronx', 'Bronx', 'Staten Island', 'East New York']);
const by = {};
for (const c of all) {
  if (!/^PPL(C|A|A2|A3|A4|)$/.test(c.featureCode) || SKIP.has(c.name)) continue;
  (by[c.country] ??= []).push(c);
}
const out = {};
for (const [cc, list] of Object.entries(by)) {
  const seen = new Set();
  out[cc] = list
    .sort((a, b) => b.population - a.population)
    .filter((c) => !seen.has(c.name) && seen.add(c.name))
    .slice(0, 10)
    .map((c) => (cc === 'US' ? [c.name, c.population, c.adminCode] : [c.name, c.population]));
}
fs.writeFileSync(path.join(__dirname, '../src/lib/cities.json'), JSON.stringify(out));
console.log(Object.keys(out).length, 'countries', fs.statSync(path.join(__dirname, '../src/lib/cities.json')).size, 'bytes');
