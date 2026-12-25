// Mesh, micron and metal weight calculations for wire mesh, perforated sheet and wedge wire.
// Sizes are in millimetres, density in kg/m3, weight in kg, openings of mesh in microns.

/** US standard sieves, ASTM E11: [sieve number, nominal opening in mm]. */
export const SIEVES = [
  [4, 4.75], [5, 4], [6, 3.35], [7, 2.8], [8, 2.36], [10, 2], [12, 1.7], [14, 1.4], [16, 1.18], [18, 1],
  [20, 0.85], [25, 0.71], [30, 0.6], [35, 0.5], [40, 0.425], [45, 0.355], [50, 0.3], [60, 0.25], [70, 0.212],
  [80, 0.18], [100, 0.15], [120, 0.125], [140, 0.106], [170, 0.09], [200, 0.075], [230, 0.063], [270, 0.053],
  [325, 0.045], [400, 0.038], [450, 0.032], [500, 0.025], [635, 0.02],
];

/** Typical densities in kg/m3. */
export const DENSITY = {
  stainless304: 7930, stainless316L: 7980, carbonSteel: 7850, aluminium: 2700,
  copper: 8940, brass: 8440, titanium: 4510,
};

const INCH = 25.4;

function positive(sizes) {
  for (const [name, value] of Object.entries(sizes)) {
    if (!(Number.isFinite(value) && value > 0)) throw new RangeError(`${name} must be a number above 0`);
  }
}

/* ---------- mesh and micron ---------- */

/** Opening in microns of a standard sieve, or null when the number is not a standard sieve. */
export function sieveToMicron(number) {
  const sieve = SIEVES.find(([n]) => n === number);
  return sieve ? +(sieve[1] * 1000).toFixed(1) : null;
}

/** Standard sieve whose opening is closest to the size, or null outside the range of the table. */
export function micronToSieve(micron) {
  positive({ micron });
  if (micron > 5600 || micron < 18) return null;
  const gap = ([, mm]) => Math.abs(Math.log((mm * 1000) / micron));
  const [number, mm] = SIEVES.reduce((best, s) => (gap(s) < gap(best) ? s : best));
  return { number, micron: +(mm * 1000).toFixed(1) };
}

/**
 * Plain weave, square mesh.
 * @param {{mesh:number, wire:number, density?:number}} o mesh = openings per inch, wire = diameter in mm
 * @returns {{opening:number, openArea:number, weight:number}} microns, percent, kg per m2
 */
export function wovenMesh({ mesh, wire, density = DENSITY.stainless304 }) {
  positive({ mesh, wire, density });
  const pitch = INCH / mesh;
  if (wire >= pitch) throw new RangeError('The wire is thicker than the space for it');
  // Each wire rises and falls by one diameter per pitch, so it is a little longer than the cloth.
  const crimp = Math.hypot(pitch, wire) / pitch;
  const metal = (2 / pitch) * (Math.PI / 4) * wire ** 2 * crimp; // mm3 per mm2
  return {
    opening: (pitch - wire) * 1000,
    openArea: (1 - wire / pitch) ** 2 * 100,
    weight: (metal * density) / 1000,
  };
}

/* ---------- metal weight ---------- */

/** Weight in kg of solid metal: plate, pipe, tube, bar, square, hex or angle. */
export function solidWeight(shape, size, density = DENSITY.carbonSteel) {
  const area = {
    plate: ({ width, thickness }) => width * thickness,
    pipe: ({ outside, wall }) => Math.PI * wall * (outside - wall),
    tube: ({ a, b, wall }) => a * b - (a - 2 * wall) * (b - 2 * wall),
    bar: ({ diameter }) => (Math.PI / 4) * diameter ** 2,
    square: ({ side }) => side ** 2,
    hex: ({ flats }) => (Math.sqrt(3) / 2) * flats ** 2,
    angle: ({ a, b, thickness }) => thickness * (a + b - thickness),
  }[shape];
  if (!area) throw new RangeError(`Unknown shape: ${shape}`);
  positive({ ...size, density });
  const { a, b, wall, outside, thickness, length } = size;
  if (
    (shape === 'pipe' && wall > outside / 2) ||
    (shape === 'tube' && wall > Math.min(a, b) / 2) ||
    (shape === 'angle' && thickness >= Math.min(a, b))
  ) throw new RangeError('The wall is too thick for this size');
  const kg = (area(size) * length * density) / 1e9;
  if (!Number.isFinite(kg)) throw new RangeError(`A size is missing for ${shape}`);
  return kg;
}

/**
 * Places whole holes on a sheet, from the middle outwards, inside a plain edge.
 * pattern: 'triangle' (60 degrees), 'straight' (round holes in rows) or 'square' (square holes in rows).
 */
export function holeGrid({ width, length, hole, pitch, margin = 0, pattern = 'triangle' }) {
  positive({ width, length, hole, pitch });
  if (!(margin >= 0)) throw new RangeError('margin must be 0 or more');
  if (!['triangle', 'straight', 'square'].includes(pattern)) throw new RangeError(`Unknown pattern: ${pattern}`);
  if (pitch <= hole) throw new RangeError('The pitch must be larger than the hole');
  const tri = pattern === 'triangle';
  const roomX = width - 2 * margin - hole;
  const roomY = length - 2 * margin - hole;
  if (roomX < 0 || roomY < 0) return { count: 0, rows: 0 };
  const rowPitch = tri ? (pitch * Math.sqrt(3)) / 2 : pitch;
  const perRow = Math.floor(roomX / pitch + 1e-9) + 1;
  const rows = Math.floor(roomY / rowPitch + 1e-9) + 1;
  // In a triangle pattern every second row is moved by half a pitch and may hold one hole less.
  const fits = (perRow - 1) * pitch + pitch / 2 <= roomX + 1e-9;
  const perOddRow = tri && !fits ? perRow - 1 : perRow;
  const span = (perRow - 1) * pitch + (tri && fits && rows > 1 ? pitch / 2 : 0);
  return {
    count: Math.ceil(rows / 2) * perRow + Math.floor(rows / 2) * perOddRow,
    rows, perRow, perOddRow, rowPitch,
    x0: (width - span) / 2,
    y0: (length - (rows - 1) * rowPitch) / 2,
    shift: tri ? pitch / 2 : 0,
  };
}

/** Weight of a flat perforated sheet with every hole taken off. */
export function perforatedSheet({ width, length, thickness, hole, pitch, margin = 0, pattern = 'triangle', density = DENSITY.stainless304 }) {
  positive({ thickness, density });
  const grid = holeGrid({ width, length, hole, pitch, margin, pattern });
  const holeArea = pattern === 'square' ? hole ** 2 : (Math.PI / 4) * hole ** 2;
  const cell = pitch * (pattern === 'triangle' ? (pitch * Math.sqrt(3)) / 2 : pitch);
  const solid = (width * length * thickness * density) / 1e9;
  const weight = solid - (grid.count * holeArea * thickness * density) / 1e9;
  return {
    weight, solid,
    holes: grid.count,
    openArea: (holeArea / cell) * 100, // where there are holes
    openAreaOfSheet: ((grid.count * holeArea) / (width * length)) * 100, // plain edge included
  };
}

/**
 * Flat wedge wire panel. The wire narrows toward the back, so its section is taken as
 * `section` (72 percent by default) of face width x height. Frames are not included.
 */
export function wedgeWirePanel({ width, length, slot, face, height, barThickness, barHeight, barSpacing, section = 0.72, density = DENSITY.stainless304 }) {
  positive({ width, length, slot, face, height, barThickness, barHeight, barSpacing, section, density });
  if (barSpacing <= barThickness) throw new RangeError('The support spacing must be larger than the support itself');
  const wire = (section * face * height) / (slot + face);
  const bars = (barThickness * barHeight) / barSpacing;
  return {
    weight: (width * length * (wire + bars) * density) / 1e9,
    openArea: (slot / (slot + face)) * 100,
  };
}

/* ---------- drawing ---------- */

/** DXF (R12, millimetres) of a flat perforated sheet with every hole in its place. */
export function perforatedDxf({ width, length, hole, pitch, margin = 0, pattern = 'triangle' }) {
  const g = holeGrid({ width, length, hole, pitch, margin, pattern });
  const out = [];
  const add = (...x) => out.push(...x);
  const n = (v) => v.toFixed(3);
  const line = (x, y, X, Y) => add(0, 'LINE', 8, 'OUTLINE', 10, n(x), 20, n(y), 11, n(X), 21, n(Y));
  add(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, 2);
  add(0, 'LAYER', 2, 'OUTLINE', 70, 0, 62, 7, 6, 'CONTINUOUS', 0, 'LAYER', 2, 'HOLES', 70, 0, 62, 5, 6, 'CONTINUOUS');
  add(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  line(0, 0, width, 0); line(width, 0, width, length); line(width, length, 0, length); line(0, length, 0, 0);
  const r = hole / 2;
  for (let j = 0; j < g.rows; j++) {
    for (let i = 0; i < (j % 2 ? g.perOddRow : g.perRow); i++) {
      const x = g.x0 + i * pitch + (j % 2 ? g.shift : 0);
      const y = g.y0 + j * g.rowPitch;
      if (pattern === 'square') {
        add(0, 'POLYLINE', 8, 'HOLES', 66, 1, 70, 1);
        for (const [p, q] of [[-r, -r], [r, -r], [r, r], [-r, r]]) add(0, 'VERTEX', 8, 'HOLES', 10, n(x + p), 20, n(y + q));
        add(0, 'SEQEND');
      } else add(0, 'CIRCLE', 8, 'HOLES', 10, n(x), 20, n(y), 40, n(r));
    }
  }
  add(0, 'ENDSEC', 0, 'EOF');
  return out.join('\r\n') + '\r\n';
}
