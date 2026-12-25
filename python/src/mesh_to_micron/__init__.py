"""Mesh, micron and metal weight calculations for wire mesh, perforated sheet and wedge wire.

Sizes are in millimetres, density in kg/m3, weight in kg, openings of mesh in microns.
"""
from __future__ import annotations

import math
from decimal import ROUND_HALF_UP, Decimal
from typing import Dict, List, NamedTuple, Optional, Tuple

__version__ = "1.0.0"
__all__ = [
    "SIEVES", "DENSITY", "Sieve", "WovenMesh", "HoleGrid", "PerforatedSheet", "WedgeWirePanel",
    "sieve_to_micron", "micron_to_sieve", "woven_mesh", "solid_weight", "hole_grid",
    "perforated_sheet", "wedge_wire_panel", "perforated_dxf",
]

#: US standard sieves, ASTM E11: sieve number -> nominal opening in mm.
SIEVES: Dict[int, float] = {
    4: 4.75, 5: 4, 6: 3.35, 7: 2.8, 8: 2.36, 10: 2, 12: 1.7, 14: 1.4, 16: 1.18, 18: 1,
    20: 0.85, 25: 0.71, 30: 0.6, 35: 0.5, 40: 0.425, 45: 0.355, 50: 0.3, 60: 0.25, 70: 0.212,
    80: 0.18, 100: 0.15, 120: 0.125, 140: 0.106, 170: 0.09, 200: 0.075, 230: 0.063, 270: 0.053,
    325: 0.045, 400: 0.038, 450: 0.032, 500: 0.025, 635: 0.02,
}

#: Typical densities in kg/m3.
DENSITY: Dict[str, float] = {
    "stainless304": 7930, "stainless316L": 7980, "carbon_steel": 7850, "aluminium": 2700,
    "copper": 8940, "brass": 8440, "titanium": 4510,
}

_INCH = 25.4
_PATTERNS = ("triangle", "straight", "square")


class Sieve(NamedTuple):
    number: int
    micron: float


class WovenMesh(NamedTuple):
    opening: float  #: microns
    open_area: float  #: percent
    weight: float  #: kg per m2


class HoleGrid(NamedTuple):
    count: int
    rows: int
    per_row: int = 0
    per_odd_row: int = 0
    row_pitch: float = 0.0
    x0: float = 0.0
    y0: float = 0.0
    shift: float = 0.0


class PerforatedSheet(NamedTuple):
    weight: float  #: kg, holes taken off
    solid: float  #: kg before the holes
    holes: int
    open_area: float  #: percent, where there are holes
    open_area_of_sheet: float  #: percent, plain edge included


class WedgeWirePanel(NamedTuple):
    weight: float  #: kg
    open_area: float  #: percent


def _positive(**sizes: float) -> None:
    for name, value in sizes.items():
        if not (isinstance(value, (int, float)) and math.isfinite(value) and value > 0):
            raise ValueError(f"{name} must be a number above 0")


def sieve_to_micron(number: int) -> Optional[float]:
    """Opening in microns of a standard sieve, or None when the number is not a standard sieve."""
    mm = SIEVES.get(number)
    return None if mm is None else round(mm * 1000, 1)


def micron_to_sieve(micron: float) -> Optional[Sieve]:
    """Standard sieve whose opening is closest to the size, or None outside the range of the table."""
    _positive(micron=micron)
    if micron > 5600 or micron < 18:
        return None
    number = min(SIEVES, key=lambda n: abs(math.log(SIEVES[n] * 1000 / micron)))
    return Sieve(number, round(SIEVES[number] * 1000, 1))


def woven_mesh(mesh: float, wire: float, density: float = DENSITY["stainless304"]) -> WovenMesh:
    """Plain weave, square mesh. ``mesh`` is openings per inch, ``wire`` the wire diameter in mm."""
    _positive(mesh=mesh, wire=wire, density=density)
    pitch = _INCH / mesh
    if wire >= pitch:
        raise ValueError("The wire is thicker than the space for it")
    # Each wire rises and falls by one diameter per pitch, so it is a little longer than the cloth.
    crimp = math.hypot(pitch, wire) / pitch
    metal = (2 / pitch) * (math.pi / 4) * wire**2 * crimp  # mm3 per mm2
    return WovenMesh((pitch - wire) * 1000, (1 - wire / pitch) ** 2 * 100, metal * density / 1000)


_SHAPES = {
    "plate": (("width", "thickness"), lambda s: s["width"] * s["thickness"]),
    "pipe": (("outside", "wall"), lambda s: math.pi * s["wall"] * (s["outside"] - s["wall"])),
    "tube": (("a", "b", "wall"), lambda s: s["a"] * s["b"] - (s["a"] - 2 * s["wall"]) * (s["b"] - 2 * s["wall"])),
    "bar": (("diameter",), lambda s: math.pi / 4 * s["diameter"] ** 2),
    "square": (("side",), lambda s: s["side"] ** 2),
    "hex": (("flats",), lambda s: math.sqrt(3) / 2 * s["flats"] ** 2),
    "angle": (("a", "b", "thickness"), lambda s: s["thickness"] * (s["a"] + s["b"] - s["thickness"])),
}


def solid_weight(shape: str, *, length: float, density: float = DENSITY["carbon_steel"], **size: float) -> float:
    """Weight in kg of solid metal.

    Shapes and their sizes: plate (width, thickness), pipe (outside, wall), tube (a, b, wall),
    bar (diameter), square (side), hex (flats), angle (a, b, thickness). All need ``length``.
    """
    if shape not in _SHAPES:
        raise ValueError(f"Unknown shape: {shape}")
    names, area = _SHAPES[shape]
    if set(size) != set(names):
        raise ValueError(f"{shape} needs {', '.join(names)} and length")
    _positive(length=length, density=density, **size)
    if (
        (shape == "pipe" and size["wall"] > size["outside"] / 2)
        or (shape == "tube" and size["wall"] > min(size["a"], size["b"]) / 2)
        or (shape == "angle" and size["thickness"] >= min(size["a"], size["b"]))
    ):
        raise ValueError("The wall is too thick for this size")
    return area(size) * length * density / 1e9


def hole_grid(width: float, length: float, hole: float, pitch: float, margin: float = 0,
              pattern: str = "triangle") -> HoleGrid:
    """Place whole holes on a sheet, from the middle outwards, inside a plain edge.

    ``pattern`` is "triangle" (60 degrees), "straight" (round holes in rows) or
    "square" (square holes in rows).
    """
    _positive(width=width, length=length, hole=hole, pitch=pitch)
    if not margin >= 0:
        raise ValueError("margin must be 0 or more")
    if pattern not in _PATTERNS:
        raise ValueError(f"Unknown pattern: {pattern}")
    if pitch <= hole:
        raise ValueError("The pitch must be larger than the hole")
    tri = pattern == "triangle"
    room_x = width - 2 * margin - hole
    room_y = length - 2 * margin - hole
    if room_x < 0 or room_y < 0:
        return HoleGrid(0, 0)
    row_pitch = pitch * math.sqrt(3) / 2 if tri else pitch
    per_row = math.floor(room_x / pitch + 1e-9) + 1
    rows = math.floor(room_y / row_pitch + 1e-9) + 1
    # In a triangle pattern every second row is moved by half a pitch and may hold one hole less.
    fits = (per_row - 1) * pitch + pitch / 2 <= room_x + 1e-9
    per_odd_row = per_row - 1 if tri and not fits else per_row
    span = (per_row - 1) * pitch + (pitch / 2 if tri and fits and rows > 1 else 0)
    return HoleGrid(
        count=(rows + 1) // 2 * per_row + rows // 2 * per_odd_row,
        rows=rows, per_row=per_row, per_odd_row=per_odd_row, row_pitch=row_pitch,
        x0=(width - span) / 2, y0=(length - (rows - 1) * row_pitch) / 2, shift=pitch / 2 if tri else 0.0,
    )


def perforated_sheet(width: float, length: float, thickness: float, hole: float, pitch: float, margin: float = 0,
                     pattern: str = "triangle", density: float = DENSITY["stainless304"]) -> PerforatedSheet:
    """Weight of a flat perforated sheet with every hole taken off."""
    _positive(thickness=thickness, density=density)
    grid = hole_grid(width, length, hole, pitch, margin, pattern)
    hole_area = hole**2 if pattern == "square" else math.pi / 4 * hole**2
    cell = pitch * (pitch * math.sqrt(3) / 2 if pattern == "triangle" else pitch)
    solid = width * length * thickness * density / 1e9
    return PerforatedSheet(
        weight=solid - grid.count * hole_area * thickness * density / 1e9,
        solid=solid, holes=grid.count, open_area=hole_area / cell * 100,
        open_area_of_sheet=grid.count * hole_area / (width * length) * 100,
    )


def wedge_wire_panel(width: float, length: float, slot: float, face: float, height: float, bar_thickness: float,
                     bar_height: float, bar_spacing: float, section: float = 0.72,
                     density: float = DENSITY["stainless304"]) -> WedgeWirePanel:
    """Flat wedge wire panel, without frame.

    The wire narrows toward the back, so its section is taken as ``section`` (72 percent by
    default) of face width x height.
    """
    _positive(width=width, length=length, slot=slot, face=face, height=height, bar_thickness=bar_thickness,
              bar_height=bar_height, bar_spacing=bar_spacing, section=section, density=density)
    if bar_spacing <= bar_thickness:
        raise ValueError("The support spacing must be larger than the support itself")
    wire = section * face * height / (slot + face)
    bars = bar_thickness * bar_height / bar_spacing
    return WedgeWirePanel(width * length * (wire + bars) * density / 1e9, slot / (slot + face) * 100)


def _n(value: float) -> str:
    return str(Decimal(value).quantize(Decimal("0.001"), ROUND_HALF_UP))


def perforated_dxf(width: float, length: float, hole: float, pitch: float, margin: float = 0,
                   pattern: str = "triangle") -> str:
    """DXF (R12, millimetres) of a flat perforated sheet with every hole in its place.

    Write it with ``open(path, "w", newline="")`` so the line ends stay as they are.
    """
    g = hole_grid(width, length, hole, pitch, margin, pattern)
    out: List[object] = [
        0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 0, "ENDSEC",
        0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 70, 2,
        0, "LAYER", 2, "OUTLINE", 70, 0, 62, 7, 6, "CONTINUOUS",
        0, "LAYER", 2, "HOLES", 70, 0, 62, 5, 6, "CONTINUOUS",
        0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES",
    ]
    corners: List[Tuple[float, float]] = [(0, 0), (width, 0), (width, length), (0, length), (0, 0)]
    for (x, y), (x2, y2) in zip(corners, corners[1:]):
        out += [0, "LINE", 8, "OUTLINE", 10, _n(x), 20, _n(y), 11, _n(x2), 21, _n(y2)]
    r = hole / 2
    for j in range(g.rows):
        odd = j % 2
        for i in range(g.per_odd_row if odd else g.per_row):
            x = g.x0 + i * pitch + (g.shift if odd else 0)
            y = g.y0 + j * g.row_pitch
            if pattern == "square":
                out += [0, "POLYLINE", 8, "HOLES", 66, 1, 70, 1]
                for p, q in ((-r, -r), (r, -r), (r, r), (-r, r)):
                    out += [0, "VERTEX", 8, "HOLES", 10, _n(x + p), 20, _n(y + q)]
                out += [0, "SEQEND"]
            else:
                out += [0, "CIRCLE", 8, "HOLES", 10, _n(x), 20, _n(y), 40, _n(r)]
    out += [0, "ENDSEC", 0, "EOF"]
    return "\r\n".join(map(str, out)) + "\r\n"
