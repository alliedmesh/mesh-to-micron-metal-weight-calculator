# Mesh to micron and metal weight calculator

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25619605.svg)](https://doi.org/10.5281/zenodo.25619605)

Small JavaScript functions for people who work with wire mesh, sieves and perforated metal. They convert mesh to microns, and they weigh perforated sheet, woven mesh and wedge wire with the holes taken off. No dependencies.

![Two 100 mesh screens with different wire, drawn in proportion](docs/same-mesh.svg)

**[Try the demo](https://alliedmesh.github.io/mesh-to-micron-metal-weight-calculator/)**

## What it does

| Function | Result |
| --- | --- |
| `sieveToMicron(100)` | Opening of a US standard sieve (ASTM E11): 150 µm |
| `micronToSieve(149)` | Nearest standard sieve: No. 100 |
| `wovenMesh({ mesh, wire })` | Opening, open area and weight per m² |
| `perforatedSheet({ … })` | Weight, number of holes and open area |
| `perforatedDxf({ … })` | DXF drawing with every hole in its place |
| `wedgeWirePanel({ … })` | Weight and open area of a flat panel |
| `solidWeight(shape, size)` | Plate, pipe, tube, round, square and hex bar, angle |

Sizes are in millimetres, mesh openings in microns, weight in kilograms and density in kg/m³.

## Use it

Copy `src/index.js` into your project. It runs in Node 18 or later and in any current browser.

```js
import { wovenMesh, perforatedSheet } from './src/index.js';

wovenMesh({ mesh: 100, wire: 0.10 });
// opening 154 µm, open area 36.8 %, weight 0.53 kg/m² in stainless 304

perforatedSheet({ width: 1000, length: 2000, thickness: 2, hole: 5, pitch: 8, margin: 10 });
// weight 20.85 kg instead of 31.72 kg solid, 34,892 holes
```

Sizes that cannot work, such as wire thicker than its pitch, throw a `RangeError`.

Run the tests with `npm test`.

There is also a Python version with the same functions, in [`python/`](python/).

## Mesh is not an opening

Mesh is the number of openings along one inch. The opening also depends on the wire:

```
opening = 25.4 / mesh − wire diameter        (mm)
```

All four of these are 100 mesh:

| Wire (mm) | Opening (µm) | Open area | Weight, 304 (kg/m²) |
| --- | --- | --- | --- |
| 0.080 | 174 | 46.9 % | 0.33 |
| 0.100 | 154 | 36.8 % | 0.53 |
| 0.110 | 144 | 32.1 % | 0.65 |
| 0.125 | 129 | 25.8 % | 0.85 |

A No. 100 test sieve is 150 µm by standard. Industrial cloth sold as 100 mesh may not be, so give the wire diameter when you order.

## Formulas

| Quantity | Formula |
| --- | --- |
| Open area, woven mesh | (1 − wire / pitch)² |
| Open area, round holes, triangle pattern | 0.9069 × (hole / pitch)² |
| Open area, round holes, straight pattern | 0.7854 × (hole / pitch)² |
| Open area, wedge wire | slot / (slot + wire face) |
| Solid sheet | width × length × thickness × density |

`perforatedSheet` does not multiply by the open area. It counts the whole holes that fit inside the plain edge and takes each one off.

## Data

- [`data/astm-e11-sieves.csv`](data/astm-e11-sieves.csv): sieve number and opening in mm, microns and inches
- [`data/woven-mesh-examples.csv`](data/woven-mesh-examples.csv): opening, open area and weight for common mesh numbers with example wires
- [`data/woven-wire-mesh.csv`](data/woven-wire-mesh.csv): 259 mesh and wire combinations with opening, open area, weight in 304 and 316L, and the nearest US sieve
- [`data/perforated-round-holes.csv`](data/perforated-round-holes.csv): open area of 142 round hole patterns, 60° and 90°
- [`data/wedge-wire-open-area.csv`](data/wedge-wire-open-area.csv): open area of 264 slot and wire face combinations

**[Read the tables online](https://alliedmesh.github.io/mesh-to-micron-metal-weight-calculator/tables/)**

All values are calculated from nominal sizes. They are not measured and not a stock list. Rebuild them with `npm run data`.

`npm run data` writes both files again from the code.

## Limits

- Results use nominal sizes. Rolled sheet, wire and tube have tolerances, so a scale can show a few percent more or less.
- The sieve table gives nominal openings only. Use the ASTM E11 standard itself for tolerances and certification.
- Wedge wire is taken as 72 % of a rectangle of its face and height. Change `section` if you know your profile.
- Frames, end rings, flanges and welds are not included.

## Full versions online

- [Mesh to micron converter](https://filters.alliedmesh.com/mesh-to-micron/): shows the opening next to hair, sand and pollen at the same scale
- [Metal weight calculator](https://filters.alliedmesh.com/metal-weight-calculator/): adds inch units, tubes, prices and drawings

Found a wrong number? Please open an issue with the sizes you used.

## Cite

AlliedMesh (2026). *Mesh to micron and metal weight calculator for wire mesh, perforated sheet and wedge wire*. Zenodo. https://doi.org/10.5281/zenodo.25619605

## License

[MIT](LICENSE). Maintained by [AlliedMesh](https://alliedmesh.com/), Shijiazhuang, China.
