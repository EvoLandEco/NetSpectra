// Puts the map into hybrid_simulator.html, so that the page needs no other file.
//
//   npm install --no-save topojson-server
//   node tools/make-map.mjs
//
// For another country, change the settings below. Both GeoJSON files need coordinates in metres and the
// properties "statcode" and "statnaam": the code of a region and its name. The second file holds one point
// per region, where its name and its movements go when the region is not opened up.
import { readFileSync, writeFileSync } from 'node:fs';
import { topology } from 'topojson-server';

const REGIONS = 'assets/files/nl_corop.geojson';
const POINTS = 'assets/files/nl_corop_labelpoint.geojson';
const SOURCE = 'COROP regions of 2024, Statistics Netherlands';
const PAGE = 'hybrid_simulator.html';
const STEP = 5; // metres: borders are rounded to this
const TOLERANCE = 10; // metres: points this close to the simplified border are left out

const root = new URL('../', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root), 'utf8'));

// Borders that two regions share become one line, so they stay together when they are simplified.
const round = c => (typeof c[0] === 'number' ? c.map(v => Math.round(v / STEP) * STEP) : c.map(round));
const { arcs, objects } = topology({
  map: {
    type: 'FeatureCollection',
    features: read(REGIONS).features.map(({ properties, geometry }) => ({
      type: 'Feature',
      properties,
      geometry: { type: geometry.type, coordinates: round(geometry.coordinates) },
    })),
  },
});

// Douglas and Peucker's method. A closed line is cut in two at the point farthest from its start.
function simplify(line) {
  const last = line.length - 1;
  const keep = new Set([0, last]);
  const split = (from, to) => {
    const [ax, ay] = line[from];
    const [bx, by] = line[to];
    const length = Math.hypot(bx - ax, by - ay);
    let farthest = TOLERANCE;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const [x, y] = line[i];
      const off = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
      if (off > farthest) [farthest, at] = [off, i];
    }
    if (at < 0) return;
    keep.add(at);
    split(from, at);
    split(at, to);
  };
  const [x0, y0] = line[0];
  const away = ([x, y]) => Math.hypot(x - x0, y - y0);
  if (away(line[last]) === 0 && line.length > 4) {
    const middle = line.reduce((best, point, i) => (away(point) > away(line[best]) ? i : best), 0);
    keep.add(middle);
    split(0, middle);
    split(middle, last);
  } else split(0, last);
  return line.filter((_, i) => keep.has(i));
}

// Each border is a row of steps from one point to the next, five bits of a step per letter.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function letters(value) {
  let rest = value < 0 ? -value * 2 + 1 : value * 2;
  let text = '';
  do {
    text += LETTERS[(rest & 31) | (rest > 31 ? 32 : 0)];
    rest >>>= 5;
  } while (rest);
  return text;
}
const borders = arcs.map(arc => {
  let [x, y] = [0, 0];
  let text = '';
  const line = simplify(arc).map(point => point.map(v => Math.round(v / STEP)));
  line.forEach(([px, py], i) => {
    if (i && px === x && py === y && i < line.length - 1) return;
    text += letters(px - x) + letters(py - y);
    [x, y] = [px, py];
  });
  return text;
});

const quote = text => (text.includes("'") ? JSON.stringify(text) : `'${text}'`);
const point = new Map(read(POINTS).features.map(f => [f.properties.statcode, f.geometry.coordinates.map(Math.round)]));
const regions = objects.map.geometries
  .map(({ type, arcs, properties: { statcode: code, statnaam: name } }) => ({ code, name, rings: (type === 'Polygon' ? [arcs] : arcs).flat() }))
  .sort((a, b) => (a.code < b.code ? -1 : 1))
  .map(r => `  { code: ${quote(r.code)}, name: ${quote(r.name)}, at: [${point.get(r.code).join(', ')}], rings: ${JSON.stringify(r.rings).replaceAll(',', ', ')} },`);

const START = '/* ---------- The map ----------';
const END = '/* ---------- The model ----------';
const block = `${START}
   ${regions.length} regions, with coordinates in metres. Source: ${SOURCE}.
   A border between two regions is kept once: each line of BORDERS is one border, in steps of ${STEP} m. A region
   lists its borders; ~i is border i, backwards. */
const REGIONS = [
${regions.join('\n')}
];
const BORDERS = \`${borders.join('\n')}\`;
{
  const letters = '${LETTERS}';
  const lines = BORDERS.split('\\n').map(text => {
    const steps = [];
    let value = 0;
    let bits = 0;
    for (const letter of text) {
      const v = letters.indexOf(letter);
      value |= (v & 31) << bits;
      bits += 5;
      if (v & 32) continue;
      steps.push(value & 1 ? -(value >> 1) : value >> 1);
      value = bits = 0;
    }
    const line = [];
    for (let i = 0, x = 0, y = 0; i < steps.length; i += 2) line.push([(x += steps[i]) * ${STEP}, (y += steps[i + 1]) * ${STEP}]);
    return line;
  });
  const border = i => (i < 0 ? lines[~i].slice().reverse() : lines[i]);
  for (const r of REGIONS) r.rings = r.rings.map(ring => ring.flatMap((i, k) => border(i).slice(k ? 1 : 0)));
}

`;

const page = readFileSync(new URL(PAGE, root), 'utf8');
const [from, to] = [page.indexOf(START), page.indexOf(END)];
if (from < 0 || to < from) throw new Error(`${PAGE} has no part between "${START}" and "${END}".`);
writeFileSync(new URL(PAGE, root), page.slice(0, from) + block + page.slice(to));
console.log(`${regions.length} regions with ${borders.length} borders, ${Math.round(block.length / 1024)} KB, written to ${PAGE}.`);
