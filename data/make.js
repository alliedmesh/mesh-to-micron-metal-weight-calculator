// Writes the CSV files from the same numbers the calculator uses.
import { writeFileSync } from 'node:fs';
import { SIEVES, wovenMesh, DENSITY } from '../src/index.js';

const save = (name, rows) => writeFileSync(new URL(name, import.meta.url), rows.map((r) => r.join(',')).join('\n') + '\n');

save('astm-e11-sieves.csv', [['sieve_no', 'opening_mm', 'opening_micron', 'opening_inch'],
  ...SIEVES.map(([n, mm]) => [n, mm, +(mm * 1000).toFixed(1), (mm / 25.4).toFixed(4)])]);

// Example wire diameters, chosen to show how the wire changes the opening. Not a stock list.
const CLOTH = [[10, [0.4, 0.5, 0.6]], [20, [0.25, 0.3, 0.4]], [30, [0.2, 0.25, 0.3]], [40, [0.18, 0.2, 0.25]], [60, [0.12, 0.15, 0.18]],
  [80, [0.1, 0.12, 0.14]], [100, [0.08, 0.1, 0.11, 0.125]], [150, [0.06, 0.07]], [200, [0.04, 0.05]], [325, [0.03, 0.035]]];
save('woven-mesh-examples.csv', [['mesh_per_inch', 'wire_mm', 'opening_micron', 'open_area_percent', 'weight_304_kg_m2'],
  ...CLOTH.flatMap(([mesh, wires]) => wires.map((wire) => {
    const r = wovenMesh({ mesh, wire, density: DENSITY.stainless304 });
    return [mesh, wire, Math.round(r.opening), r.openArea.toFixed(1), r.weight.toFixed(2)];
  }))]);
