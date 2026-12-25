# mesh-to-micron

Convert mesh to micron in Python, and work out the weight of woven mesh, perforated sheet and wedge wire with the holes taken off. No dependencies.

```
pip install mesh-to-micron
```

## Use it

```python
from mesh_to_micron import sieve_to_micron, micron_to_sieve, woven_mesh, perforated_sheet

sieve_to_micron(100)          # 150.0, ASTM E11 test sieve
micron_to_sieve(149)          # Sieve(number=100, micron=150.0)

woven_mesh(100, wire=0.10).opening    # about 154 microns
woven_mesh(100, wire=0.125).opening   # about 129 microns

sheet = perforated_sheet(width=1000, length=2000, thickness=2, hole=5, pitch=8, margin=10)
round(sheet.weight, 2), sheet.holes   # (20.85, 34892)
```

From the command line:

```
$ mesh-to-micron 100 --wire 0.10
opening 154 microns, open area 36.8 %, 0.53 kg/m2 in stainless 304

$ mesh-to-micron 149 --reverse
No. 100 (150 microns)
```

## Why the wire matters

Mesh is the number of openings along one inch. The opening also depends on the wire:

```
opening = 25.4 / mesh - wire diameter        (mm)
```

A No. 100 test sieve is 150 microns by standard. Industrial cloth sold as 100 mesh may not be, so use `woven_mesh` with the wire diameter when you know it.

## Functions

| Function | Result |
| --- | --- |
| `sieve_to_micron(number)` | Opening of a US standard sieve |
| `micron_to_sieve(micron)` | Nearest standard sieve |
| `woven_mesh(mesh, wire)` | Opening, open area and weight per m² |
| `perforated_sheet(...)` | Weight, number of holes and open area |
| `perforated_dxf(...)` | DXF drawing with every hole in its place |
| `wedge_wire_panel(...)` | Weight and open area of a flat panel |
| `solid_weight(shape, ...)` | Plate, pipe, tube, round, square and hex bar, angle |

Sizes are in millimetres, mesh openings in microns, weight in kilograms and density in kg/m³. Sizes that cannot work raise a `ValueError`.

## Limits

- Results use nominal sizes. Real sheet, wire and tube have tolerances.
- The sieve table gives nominal openings only. Use the ASTM E11 standard itself for certification.
- Wedge wire is taken as 72 % of a rectangle of its face and height. Change `section` if you know your profile.
- Frames, end rings, flanges and welds are not included.

## Links

- [Online converter](https://filters.alliedmesh.com/mesh-to-micron/), with the opening drawn next to hair, sand and pollen
- [Source code and JavaScript version](https://github.com/alliedmesh/mesh-to-micron-metal-weight-calculator)
- To cite it: https://doi.org/10.5281/zenodo.25619605

MIT License. Made with the help of AI tools and maintained by AlliedMesh, a supplier of wire mesh and filter parts.
