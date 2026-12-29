// Writes the three open area tables from the same formulas the calculator uses.
// Calculated from geometry. Not measured values and not a stock list.
import { writeFileSync } from 'node:fs';
import { wovenMesh, micronToSieve, DENSITY } from '../src/index.js';

const save = (name, rows) => { writeFileSync(new URL(name, import.meta.url), rows.map((r) => r.join(',')).join('\n') + '\n'); console.log(name, rows.length - 1); };

const MESH = [2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 24, 30, 35, 40, 50, 60, 70, 80, 100, 120, 150, 180, 200, 250, 300, 325, 400, 500];
const WIRE = [0.02, 0.025, 0.03, 0.035, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.11, 0.12, 0.125, 0.14, 0.15, 0.16, 0.18, 0.2, 0.22, 0.25, 0.28,
  0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.5, 1.6, 1.8, 2, 2.5, 3];
export const woven = MESH.flatMap((mesh) => WIRE.flatMap((wire) => {
  if (wire >= 25.4 / mesh) return [];
  const r = wovenMesh({ mesh, wire });
  if (r.openArea < 25 || r.openArea > 72) return [];
  const s = micronToSieve(r.opening), w316 = wovenMesh({ mesh, wire, density: DENSITY.stainless316L }).weight;
  return [[mesh, (25.4 / mesh).toFixed(3), wire, r.opening < 100 ? r.opening.toFixed(1) : Math.round(r.opening), r.openArea.toFixed(1), r.weight.toFixed(2), w316.toFixed(2), s ? s.number : '']];
}));
save('woven-wire-mesh.csv', [['mesh_per_inch', 'pitch_mm', 'wire_mm', 'opening_micron', 'open_area_percent', 'weight_304_kg_m2', 'weight_316L_kg_m2', 'nearest_astm_e11_sieve_no'], ...woven]);

const HOLE = [0.5, 0.8, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
const RATIO = [1.25, 1.4, 1.5, 1.6, 1.75, 2, 2.5, 3];
const perforated = HOLE.flatMap((hole) => [...new Set(RATIO.map((k) => +(Math.round(hole * k * 4) / 4).toFixed(2)))].filter((p) => p > hole * 1.15).map((pitch) =>
  [hole, pitch, +(pitch - hole).toFixed(2), (Math.PI / (2 * Math.sqrt(3)) * (hole / pitch) ** 2 * 100).toFixed(1), (Math.PI / 4 * (hole / pitch) ** 2 * 100).toFixed(1)]));
save('perforated-round-holes.csv', [['hole_mm', 'pitch_mm', 'bar_mm', 'open_area_60deg_percent', 'open_area_90deg_percent'], ...perforated]);

const SLOT = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const FACE = [0.75, 1, 1.2, 1.5, 1.8, 2, 2.2, 2.5, 3, 3.4, 4, 5];
save('wedge-wire-open-area.csv', [['slot_mm', 'wire_face_mm', 'open_area_percent'], ...SLOT.flatMap((s) => FACE.map((w) => [s, w, (s / (s + w) * 100).toFixed(1)]))]);
